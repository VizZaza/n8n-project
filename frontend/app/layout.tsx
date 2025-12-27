import React from "react";

export const metadata = {
  title: "Retail AI Dashboard",
  description: "Revenue reporting & inventory management",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body style={{ fontFamily: "system-ui, Arial", margin: 0, background: "#fafafa" }}>
        <div style={{ display: "flex", minHeight: "100vh" }}>
          <aside style={{ width: 260, padding: 16, background: "white", borderRight: "1px solid #eee" }}>
            <h2 style={{ marginTop: 0 }}>Retail AI</h2>
            <nav style={{ display: "grid", gap: 8 }}>
              <a href="/" style={{ textDecoration: "none" }}>Dashboard</a>
              <a href="/products" style={{ textDecoration: "none" }}>Products</a>
              <a href="/sales" style={{ textDecoration: "none" }}>Create Sale</a>
              <a href="/inventory" style={{ textDecoration: "none" }}>Inventory</a>
            </nav>
            <div style={{ marginTop: 18, fontSize: 12, opacity: 0.7 }}>
              API: {process.env.NEXT_PUBLIC_API_BASE}
            </div>
          </aside>

          <main style={{ flex: 1, padding: 18 }}>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
