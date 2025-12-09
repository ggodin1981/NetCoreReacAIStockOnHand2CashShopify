import { useEffect, useState } from "react";
import api from "../api";

type Product = {
  id: number;
  title: string;
  status: string;
  total_inventory: number;
  expiry_date?: string;
  is_on_sale?: boolean;
  discount_percent?: number;
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<any>("/shopify/dashboard");
        const low = res.data.low_stock_alerts || [];
        const sale = res.data.on_sale_items || [];
        const combined: Product[] = [...low, ...sale];
        const map = new Map<number, Product>();
        combined.forEach((p) => map.set(p.id, p));
        setProducts(Array.from(map.values()));
      } catch (err: any) {
        console.error(err);
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          setAuthError("You are not authorized. Please login first.");
        }
      }
    };
    load();
  }, []);

  if (authError) {
    return <p style={{ fontSize: "0.8rem", color: "#b91c1c" }}>{authError}</p>;
  }

  return (
    <div>
      <h2 style={{ fontSize: "1rem", marginBottom: "8px" }}>Products</h2>
      <p style={{ fontSize: "0.75rem", color: "#64748b", marginBottom: "8px" }}>
        Sample combined view of low stock and on-sale items. In a full
        implementation, you can expose a dedicated <code>/api/products</code>{" "}
        endpoint.
      </p>
      <div
        style={{
          background: "white",
          borderRadius: "8px",
          padding: "12px",
          boxShadow: "0 1px 3px rgba(15,23,42,0.08)"
        }}
      >
        {products.length === 0 ? (
          <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
            No products to display yet.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.75rem"
              }}
            >
              <thead>
                <tr style={{ background: "#e2e8f0" }}>
                  <th style={{ textAlign: "left", padding: "6px" }}>Title</th>
                  <th style={{ textAlign: "left", padding: "6px" }}>Status</th>
                  <th style={{ textAlign: "left", padding: "6px" }}>
                    Inventory
                  </th>
                  <th style={{ textAlign: "left", padding: "6px" }}>Expiry</th>
                  <th style={{ textAlign: "left", padding: "6px" }}>
                    On&nbsp;Sale
                  </th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} style={{ borderTop: "1px solid #e5e7eb" }}>
                    <td style={{ padding: "6px" }}>{p.title}</td>
                    <td style={{ padding: "6px" }}>{p.status}</td>
                    <td style={{ padding: "6px" }}>{p.total_inventory}</td>
                    <td style={{ padding: "6px" }}>
                      {p.expiry_date
                        ? new Date(p.expiry_date).toLocaleDateString()
                        : "-"}
                    </td>
                    <td style={{ padding: "6px" }}>
                      {p.is_on_sale
                        ? `${(p.discount_percent ?? 0).toFixed(1)}%`
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
