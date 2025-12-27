"use client";

import React, { useEffect, useState } from "react";

type Product = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  costPrice: number;
  sellPrice: number;
  stockQty: number;
};

const API = process.env.NEXT_PUBLIC_API_BASE || "";

export default function ProductsPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [form, setForm] = useState<Partial<Product>>({ sku: "", name: "", unit: "pcs", costPrice: 0, sellPrice: 0, stockQty: 0 });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string>("");

  async function load() {
    const r = await fetch(`${API}/products`);
    setItems(await r.json());
  }

  useEffect(() => { load(); }, []);

  async function submit() {
    setMsg("");
    if (!form.sku || !form.name) {
      setMsg("SKU and Name are required.");
      return;
    }

    const method = editingId ? "PATCH" : "POST";
    const url = editingId ? `${API}/products/${editingId}` : `${API}/products`;
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku: form.sku,
        name: form.name,
        unit: form.unit,
        costPrice: Number(form.costPrice ?? 0),
        sellPrice: Number(form.sellPrice ?? 0),
        stockQty: Number(form.stockQty ?? 0),
      }),
    });

    setForm({ sku: "", name: "", unit: "pcs", costPrice: 0, sellPrice: 0, stockQty: 0 });
    setEditingId(null);
    await load();
  }

  async function edit(p: Product) {
    setEditingId(p.id);
    setForm({ ...p });
  }

  async function del(id: string) {
    if (!confirm("Delete this product?")) return;
    await fetch(`${API}/products/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <h1 style={{ margin: 0 }}>Products</h1>

      <div style={{ background: "white", border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
        <h3 style={{ marginTop: 0 }}>{editingId ? "Edit Product" : "Add Product"}</h3>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
          <Input label="SKU" value={form.sku ?? ""} onChange={v => setForm(f => ({ ...f, sku: v }))} />
          <Input label="Name" value={form.name ?? ""} onChange={v => setForm(f => ({ ...f, name: v }))} />
          <Input label="Unit" value={form.unit ?? "pcs"} onChange={v => setForm(f => ({ ...f, unit: v }))} />
          <Input label="Cost Price" value={String(form.costPrice ?? 0)} onChange={v => setForm(f => ({ ...f, costPrice: Number(v) }))} />
          <Input label="Sell Price" value={String(form.sellPrice ?? 0)} onChange={v => setForm(f => ({ ...f, sellPrice: Number(v) }))} />
          <Input label="Stock Qty" value={String(form.stockQty ?? 0)} onChange={v => setForm(f => ({ ...f, stockQty: Number(v) }))} />
        </div>

        {msg && <div style={{ color: "crimson", marginTop: 8 }}>{msg}</div>}

        <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
          <button onClick={submit} style={btnStyle}>{editingId ? "Save" : "Create"}</button>
          {editingId && (
            <button onClick={() => { setEditingId(null); setForm({ sku: "", name: "", unit: "pcs", costPrice: 0, sellPrice: 0, stockQty: 0 }); }} style={btnStyleSecondary}>
              Cancel
            </button>
          )}
        </div>
      </div>

      <div style={{ background: "white", border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
        <h3 style={{ marginTop: 0 }}>List</h3>
        <table width="100%" cellPadding={8} style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f6f6f6" }}>
              <th align="left">SKU</th>
              <th align="left">Name</th>
              <th align="right">Stock</th>
              <th align="right">Sell</th>
              <th align="right"></th>
            </tr>
          </thead>
          <tbody>
            {items.map(p => (
              <tr key={p.id} style={{ borderTop: "1px solid #eee" }}>
                <td>{p.sku}</td>
                <td>{p.name}</td>
                <td align="right">{p.stockQty} {p.unit}</td>
                <td align="right">{p.sellPrice}</td>
                <td align="right">
                  <button onClick={() => edit(p)} style={btnSmall}>Edit</button>{" "}
                  <button onClick={() => del(p.id)} style={btnSmallDanger}>Delete</button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={5} style={{ opacity: 0.7 }}>No products yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Input({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label style={{ display: "grid", gap: 4 }}>
      <span style={{ fontSize: 12, opacity: 0.7 }}>{label}</span>
      <input value={value} onChange={e => onChange(e.target.value)} style={inputStyle} />
    </label>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "10px 10px",
  borderRadius: 10,
  border: "1px solid #ddd",
};

const btnStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #111",
  background: "#111",
  color: "white",
  cursor: "pointer",
};

const btnStyleSecondary: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #ddd",
  background: "white",
  cursor: "pointer",
};

const btnSmall: React.CSSProperties = {
  padding: "6px 8px",
  borderRadius: 8,
  border: "1px solid #ddd",
  background: "white",
  cursor: "pointer",
};

const btnSmallDanger: React.CSSProperties = {
  padding: "6px 8px",
  borderRadius: 8,
  border: "1px solid #f3b0b0",
  background: "#ffe8e8",
  cursor: "pointer",
};
