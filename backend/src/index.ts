import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import dayjs from "dayjs";
import PDFDocument from "pdfkit";
import nodemailer from "nodemailer";
import axios from "axios";

dotenv.config();

const prisma = new PrismaClient();
const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

const PORT = Number(process.env.PORT || 3001);

app.get("/health", (_req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

// -------------------- Products --------------------
const productSchema = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  unit: z.string().optional(),
  costPrice: z.number().nonnegative().optional(),
  sellPrice: z.number().nonnegative().optional(),
  stockQty: z.number().int().optional(),
});

app.get("/products", async (_req, res) => {
  const items = await prisma.product.findMany({ orderBy: { createdAt: "desc" } });
  res.json(items);
});

app.post("/products", async (req, res) => {
  const data = productSchema.parse(req.body);
  const created = await prisma.product.create({
    data: {
      sku: data.sku,
      name: data.name,
      unit: data.unit ?? "pcs",
      costPrice: data.costPrice ?? 0,
      sellPrice: data.sellPrice ?? 0,
      stockQty: data.stockQty ?? 0,
    },
  });
  res.json(created);
});

app.patch("/products/:id", async (req, res) => {
  const data = productSchema.partial().parse(req.body);
  const updated = await prisma.product.update({
    where: { id: req.params.id },
    data,
  });
  res.json(updated);
});

app.delete("/products/:id", async (req, res) => {
  await prisma.product.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// -------------------- Sales --------------------
const saleCreateSchema = z.object({
  note: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    qty: z.number().int().positive(),
    unitPrice: z.number().positive().optional(),
  })).min(1),
});

function genSaleCode() {
  const d = dayjs().format("YYYYMMDD");
  const r = Math.floor(Math.random() * 9000) + 1000;
  return `S-${d}-${r}`;
}

app.post("/sales", async (req, res) => {
  const body = saleCreateSchema.parse(req.body);

  const products = await prisma.product.findMany({
    where: { id: { in: body.items.map(i => i.productId) } },
  });

  const byId = new Map(products.map(p => [p.id, p]));
  const items = body.items.map(i => {
    const p = byId.get(i.productId);
    if (!p) throw new Error("Product not found: " + i.productId);
    const unitPrice = i.unitPrice ?? p.sellPrice;
    return {
      productId: p.id,
      qty: i.qty,
      unitPrice,
      lineTotal: unitPrice * i.qty,
    };
  });

  const total = items.reduce((s, it) => s + it.lineTotal, 0);

  const created = await prisma.$transaction(async (tx) => {
    // reduce stock
    for (const it of items) {
      await tx.product.update({
        where: { id: it.productId },
        data: { stockQty: { decrement: it.qty } },
      });
    }

    const sale = await tx.sale.create({
      data: {
        code: genSaleCode(),
        note: body.note,
        total,
        items: { create: items },
      },
      include: { items: true },
    });

    return sale;
  });

  res.json(created);
});

app.get("/sales", async (req, res) => {
  const from = req.query.from ? dayjs(String(req.query.from)).startOf("day") : dayjs().subtract(30, "day").startOf("day");
  const to = req.query.to ? dayjs(String(req.query.to)).endOf("day") : dayjs().endOf("day");

  const sales = await prisma.sale.findMany({
    where: { createdAt: { gte: from.toDate(), lte: to.toDate() } },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });
  res.json(sales);
});

// -------------------- Inventory --------------------
app.get("/inventory/low-stock", async (req, res) => {
  const threshold = Number(req.query.threshold ?? 10);
  const items = await prisma.product.findMany({
    where: { stockQty: { lte: threshold } },
    orderBy: [{ stockQty: "asc" }, { name: "asc" }],
  });
  res.json({ threshold, items });
});

// -------------------- Reports --------------------
async function buildDailyReport(date: dayjs.Dayjs) {
  const from = date.startOf("day");
  const to = date.endOf("day");

  const sales = await prisma.sale.findMany({
    where: { createdAt: { gte: from.toDate(), lte: to.toDate() } },
    include: { items: true },
  });

  const totalRevenue = sales.reduce((s, x) => s + x.total, 0);
  const orders = sales.length;

  // Top products by quantity
  const productAgg = new Map<string, number>();
  for (const s of sales) for (const it of s.items) {
    productAgg.set(it.productId, (productAgg.get(it.productId) ?? 0) + it.qty);
  }

  const productIds = Array.from(productAgg.keys());
  const products = productIds.length
    ? await prisma.product.findMany({ where: { id: { in: productIds } } })
    : [];
  const productById = new Map(products.map(p => [p.id, p]));

  const topProducts = Array.from(productAgg.entries())
    .map(([productId, qty]) => ({ productId, qty, name: productById.get(productId)?.name ?? "Unknown" }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  const series14 = await getRevenueSeries(14);

  return {
    date: from.format("YYYY-MM-DD"),
    totalRevenue,
    orders,
    topProducts,
    series14,
  };
}

async function getRevenueSeries(days: number) {
  const end = dayjs().endOf("day");
  const start = end.subtract(days - 1, "day").startOf("day");

  const sales = await prisma.sale.findMany({
    where: { createdAt: { gte: start.toDate(), lte: end.toDate() } },
    select: { createdAt: true, total: true },
  });

  const map = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = start.add(i, "day").format("YYYY-MM-DD");
    map.set(d, 0);
  }
  for (const s of sales) {
    const d = dayjs(s.createdAt).format("YYYY-MM-DD");
    map.set(d, (map.get(d) ?? 0) + s.total);
  }

  return Array.from(map.entries()).map(([date, revenue]) => ({ date, revenue }));
}

app.get("/reports/daily", async (req, res) => {
  const date = req.query.date ? dayjs(String(req.query.date)) : dayjs();
  const payload = await buildDailyReport(date);

  // Save snapshot (upsert)
  await prisma.reportSnapshot.upsert({
    where: { date: dayjs(payload.date).startOf("day").toDate() },
    update: { payload },
    create: { date: dayjs(payload.date).startOf("day").toDate(), payload },
  });

  res.json(payload);
});

app.get("/reports/weekly.pdf", async (_req, res) => {
  const series7 = await getRevenueSeries(7);
  const total = series7.reduce((s, x) => s + x.revenue, 0);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "inline; filename=weekly-report.pdf");

  const doc = new PDFDocument({ margin: 40 });
  doc.pipe(res);

  doc.fontSize(20).text("Weekly Revenue Report", { align: "center" });
  doc.moveDown();
  doc.fontSize(12).text(`Generated: ${dayjs().format("YYYY-MM-DD HH:mm")}`);
  doc.moveDown();
  doc.fontSize(14).text(`Total (7 days): ${total.toFixed(2)}`);
  doc.moveDown();

  doc.fontSize(12).text("Revenue by day:");
  doc.moveDown(0.5);
  for (const p of series7) {
    doc.text(`${p.date}: ${p.revenue.toFixed(2)}`);
  }

  doc.end();
});

// -------------------- AI (optional) --------------------
async function aiChat(prompt: string) {
  const key = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  if (!key) {
    return "AI is not configured (OPENAI_API_KEY empty). This is a demo summary: revenue looks stable, review top products and restock low items.";
  }

  const resp = await axios.post(
    "https://api.openai.com/v1/chat/completions",
    {
      model,
      messages: [
        { role: "system", content: "You are a helpful retail analytics assistant. Answer in Vietnamese with bullet points." },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
    },
    { headers: { Authorization: `Bearer ${key}` } }
  );

  const msg = resp.data?.choices?.[0]?.message?.content;
  return (typeof msg === "string" && msg.trim()) ? msg.trim() : "AI returned empty response.";
}

app.post("/ai/summary", async (req, res) => {
  const data = req.body;
  const prompt = `Hãy tóm tắt báo cáo doanh thu sau, đưa ra 3 insight và 3 hành động đề xuất. Dữ liệu JSON: ${JSON.stringify(data)}`;
  const out = await aiChat(prompt);
  res.json({ summary: out });
});

app.post("/ai/reorder", async (req, res) => {
  const data = req.body;
  const prompt = `Bạn là trợ lý quản lý kho. Với danh sách sản phẩm sắp hết hàng, hãy đề xuất số lượng nhập lại và lý do. Trả lời dạng bảng markdown + bullet action. JSON: ${JSON.stringify(data)}`;
  const out = await aiChat(prompt);
  res.json({ suggestion: out });
});

// -------------------- Email sending (backend) --------------------
function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function quickChartUrl(labels: string[], values: number[]) {
  const chart = {
    type: "line",
    data: {
      labels,
      datasets: [{ label: "Revenue", data: values }],
    },
    options: {
      plugins: { legend: { display: true } },
      scales: { y: { beginAtZero: true } },
    },
  };
  const encoded = encodeURIComponent(JSON.stringify(chart));
  return `https://quickchart.io/chart?width=800&height=300&format=png&c=${encoded}`;
}

app.post("/email/daily-report", async (req, res) => {
  const date = req.body?.date ? dayjs(String(req.body.date)) : dayjs();

  // Prefer payload passed from n8n; fallback to compute from DB
  const payload = req.body?.report ?? await buildDailyReport(date);

  const labels = (payload as any).series14?.map((x: any) => x.date) ?? [];
  const values = (payload as any).series14?.map((x: any) => x.revenue) ?? [];
  const chartUrl = req.body?.chartUrl ?? quickChartUrl(labels, values);

  const ai = (typeof req.body?.ai === "string" && req.body.ai.trim())
    ? req.body.ai.trim()
    : await aiChat(`Tóm tắt ngắn gọn báo cáo doanh thu ngày ${(payload as any).date}. Dữ liệu: ${JSON.stringify(payload)}`);

  const to = process.env.REPORT_TO_EMAIL || process.env.SMTP_USER;
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  const transporter = getTransporter();
  if (!transporter) return res.status(500).json({ ok: false, error: "SMTP not configured" });

  const html = `
  <h2>Daily Revenue Digest - ${(payload as any).date}</h2>
  <p><b>Total revenue:</b> ${(payload as any).totalRevenue?.toFixed?.(2) ?? (payload as any).totalRevenue}</p>
  <p><b>Orders:</b> ${(payload as any).orders}</p>
  <h3>Revenue trend (14 days)</h3>
  <img src="${chartUrl}" alt="Revenue chart" />
  <h3>AI Summary</h3>
  <pre style="white-space:pre-wrap;">${ai}</pre>
  <p>Open dashboard: <a href="${process.env.APP_PUBLIC_URL}">${process.env.APP_PUBLIC_URL}</a></p>
  `;

  await transporter.sendMail({
    from,
    to,
    subject: `Daily Revenue Digest (${(payload as any).date})`,
    html,
  });

  res.json({ ok: true });
});

app.post("/email/low-stock", async (req, res) => {
  const threshold = Number(req.body?.threshold ?? 10);
  const low = await prisma.product.findMany({
    where: { stockQty: { lte: threshold } },
    orderBy: [{ stockQty: "asc" }, { name: "asc" }],
  });

  if (low.length === 0) return res.json({ ok: true, message: "No low-stock items." });

  const ai = (typeof req.body?.ai === "string" && req.body.ai.trim())
    ? req.body.ai.trim()
    : await aiChat(`Danh sách sắp hết hàng (ngưỡng ${threshold}). Hãy đề xuất nhập lại và ưu tiên. Dữ liệu: ${JSON.stringify(low)}`);

  const rows = low.map(p => `<tr><td>${p.sku}</td><td>${p.name}</td><td>${p.stockQty}</td></tr>`).join("");

  const to = process.env.REPORT_TO_EMAIL || process.env.SMTP_USER;
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  const transporter = getTransporter();
  if (!transporter) return res.status(500).json({ ok: false, error: "SMTP not configured" });

  const html = `
  <h2>Low Stock Alert (threshold ≤ ${threshold})</h2>
  <table border="1" cellpadding="6" cellspacing="0">
    <thead><tr><th>SKU</th><th>Name</th><th>Stock</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <h3>AI Reorder Suggestions</h3>
  <pre style="white-space:pre-wrap;">${ai}</pre>
  <p>Open inventory: <a href="${process.env.APP_PUBLIC_URL}/inventory">${process.env.APP_PUBLIC_URL}/inventory</a></p>
  `;

  await transporter.sendMail({
    from,
    to,
    subject: `Low Stock Alert (≤ ${threshold})`,
    html,
  });

  res.json({ ok: true, count: low.length });
});

app.listen(PORT, () => {
  console.log(`Backend listening on :${PORT}`);
});
