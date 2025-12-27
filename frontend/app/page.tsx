"use client";

import React, { useEffect, useMemo, useState } from "react";
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

type DailyReport = {
  date: string;
  totalRevenue: number;
  orders: number;
  topProducts: { productId: string; name: string; qty: number }[];
  series14: { date: string; revenue: number }[];
};

const API = process.env.NEXT_PUBLIC_API_BASE || "";

export default function Dashboard() {
  const [data, setData] = useState<DailyReport | null>(null);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    fetch(`${API}/reports/daily`)
      .then(r => r.json())
      .then(setData)
      .catch(e => setError(String(e)));
  }, []);

  const total = useMemo(() => data?.totalRevenue ?? 0, [data]);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <h1 style={{ margin: 0 }}>Dashboard</h1>

      {error && <div style={{ color: "crimson" }}>{error}</div>}
      {!data && !error && <div>Loading...</div>}

      {data && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
            <Card title="Date" value={data.date} />
            <Card title="Revenue (today)" value={total.toFixed(2)} />
            <Card title="Orders" value={String(data.orders)} />
          </div>

          <div style={{ background: "white", border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
            <h3 style={{ marginTop: 0 }}>Revenue Trend (14 days)</h3>
            <div style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.series14}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="revenue" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ background: "white", border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
            <h3 style={{ marginTop: 0 }}>Top Products (today)</h3>
            <table width="100%" cellPadding={8} style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#f6f6f6" }}>
                  <th align="left">Name</th>
                  <th align="right">Qty</th>
                </tr>
              </thead>
              <tbody>
                {data.topProducts.map(p => (
                  <tr key={p.productId} style={{ borderTop: "1px solid #eee" }}>
                    <td>{p.name}</td>
                    <td align="right">{p.qty}</td>
                  </tr>
                ))}
                {data.topProducts.length === 0 && (
                  <tr><td colSpan={2} style={{ opacity: 0.7 }}>No sales today.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function Card({ title, value }: { title: string; value: string }) {
  return (
    <div style={{ background: "white", border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
      <div style={{ fontSize: 12, opacity: 0.7 }}>{title}</div>
      <div style={{ fontSize: 22, fontWeight: 700 }}>{value}</div>
    </div>
  );
}
