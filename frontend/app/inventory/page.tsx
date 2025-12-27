"use client";

import React, { useEffect, useState } from "react";

type Product = {
  id: string;
  sku: string;
  name: string;
  stockQty: number;
  unit: string;
};

const API = process.env.NEXT_PUBLIC_API_BASE || "";

export default function InventoryPage() {
  const [threshold, setThreshold] = useState<number>(10);
  const [items, setItems] = useState<Product[]>([]);
  const [msg, setMsg] = useState<string>("");

  async function load(t: number) {
    setMsg("");
    const r = await fetch(`${API}/inventory/low-stock?threshold=${t}`);
    const j = await r.json();
    setItems(j.items);
  }

  useEffect(() => { load(threshold); }, []);

  async function sendEmail() {
    setMsg("");
    const r = await fetch(`${API}/email/low-stock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ threshold }),
    });
    const j = await r.json();
    if (j.ok) setMsg(`Sent email. Low items: ${j.count ?? 0}`);
    else setMsg(`Error: ${j.error ?? "unknown"}`);
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <h1 style={{ margin: 0 }}>Inventory</h1>

      <div style={{ background: "white", border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <label>
            Threshold:{" "}
            <input
              type="number"
              value={threshold}
              min={0}
              onChange={e => setThreshold(Number(e.target.value))}
              style={{ ...inputStyle, width: 120 }}
            />
          </label>
          <button onClick={() => load(threshold)} style={btnSmall}>Refresh</button>
          <button onClick={sendEmail} style={btnStyle}>Send Low-Stock Email</button>
        </div>
        {msg && <div style={{ marginTop: 10, color: msg.startsWith("Error") ? "crimson" : "green" }}>{msg}</div>}
      </div>

      <div style={{ background: "white", border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
        <h3 style={{ marginTop: 0 }}>Low stock list (≤ {threshold})</h3>
        <table width="100%" cellPadding={8} style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f6f6f6" }}>
              <th align="left">SKU</th>
              <th align="left">Name</th>
              <th align="right">Stock</th>
            </tr>
          </thead>
          <tbody>
            {items.map(p => (
              <tr key={p.id} style={{ borderTop: "1px solid #eee" }}>
                <td>{p.sku}</td>
                <td>{p.name}</td>
                <td align="right">{p.stockQty} {p.unit}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={3} style={{ opacity: 0.7 }}>No low-stock items.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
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

const btnSmall: React.CSSProperties = {
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid #ddd",
  background: "white",
  cursor: "pointer",
};
