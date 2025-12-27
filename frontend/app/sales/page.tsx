"use client";

import React, { useEffect, useMemo, useState } from "react";

type Product = { id: string; sku: string; name: string; sellPrice: number; stockQty: number; unit: string; };
type Line = { productId: string; qty: number; unitPrice: number; };

const API = process.env.NEXT_PUBLIC_API_BASE || "";

export default function SalesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [note, setNote] = useState<string>("");
  const [msg, setMsg] = useState<string>("");

  useEffect(() => {
    fetch(`${API}/products`).then(r => r.json()).then(setProducts);
  }, []);

  const total = useMemo(() => lines.reduce((s, l) => s + l.qty * l.unitPrice, 0), [lines]);

  function addLine(productId: string) {
    const p = products.find(x => x.id === productId);
    if (!p) return;
    setLines(ls => [...ls, { productId, qty: 1, unitPrice: p.sellPrice }]);
  }

  function updateLine(i: number, patch: Partial<Line>) {
    setLines(ls => ls.map((l, idx) => idx === i ? { ...l, ...patch } : l));
  }

  function removeLine(i: number) {
    setLines(ls => ls.filter((_, idx) => idx !== i));
  }

  async function submit() {
    setMsg("");
    if (lines.length === 0) {
      setMsg("Add at least one item.");
      return;
    }
    const resp = await fetch(`${API}/sales`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note, items: lines.map(l => ({ productId: l.productId, qty: Number(l.qty), unitPrice: Number(l.unitPrice) })) }),
    });

    if (!resp.ok) {
      const t = await resp.text();
      setMsg("Error: " + t);
      return;
    }

    setLines([]);
    setNote("");
    setMsg("Created sale successfully!");
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <h1 style={{ margin: 0 }}>Create Sale</h1>

      <div style={{ background: "white", border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ fontSize: 12, opacity: 0.7 }}>Note</span>
          <input value={note} onChange={e => setNote(e.target.value)} style={inputStyle} />
        </label>

        <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {products.map(p => (
              <button key={p.id} onClick={() => addLine(p.id)} style={btnSmall}>
                + {p.name} ({p.stockQty} {p.unit})
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ background: "white", border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
        <h3 style={{ marginTop: 0 }}>Items</h3>
        <table width="100%" cellPadding={8} style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f6f6f6" }}>
              <th align="left">Product</th>
              <th align="right">Qty</th>
              <th align="right">Unit Price</th>
              <th align="right">Line Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => {
              const p = products.find(x => x.id === l.productId);
              const lineTotal = l.qty * l.unitPrice;
              return (
                <tr key={i} style={{ borderTop: "1px solid #eee" }}>
                  <td>{p?.name ?? l.productId}</td>
                  <td align="right"><input type="number" value={l.qty} min={1} onChange={e => updateLine(i, { qty: Number(e.target.value) })} style={numStyle} /></td>
                  <td align="right"><input type="number" value={l.unitPrice} min={1} onChange={e => updateLine(i, { unitPrice: Number(e.target.value) })} style={numStyle} /></td>
                  <td align="right">{lineTotal.toFixed(2)}</td>
                  <td align="right"><button onClick={() => removeLine(i)} style={btnSmallDanger}>Remove</button></td>
                </tr>
              );
            })}
            {lines.length === 0 && <tr><td colSpan={5} style={{ opacity: 0.7 }}>No items.</td></tr>}
          </tbody>
        </table>

        <div style={{ marginTop: 10, display: "flex", justifyContent: "space-between" }}>
          <b>Total:</b>
          <b>{total.toFixed(2)}</b>
        </div>

        {msg && <div style={{ marginTop: 10, color: msg.startsWith("Error") ? "crimson" : "green" }}>{msg}</div>}

        <div style={{ marginTop: 12 }}>
          <button onClick={submit} style={btnStyle}>Create Sale</button>
        </div>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "10px 10px",
  borderRadius: 10,
  border: "1px solid #ddd",
};

const numStyle: React.CSSProperties = {
  width: 90,
  padding: "6px 8px",
  borderRadius: 8,
  border: "1px solid #ddd",
  textAlign: "right",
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
