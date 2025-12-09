import { useEffect, useState } from "react";
import api from "../api";

type Order = {
  id: number;
  name: string;
  financial_status: string | null;
  fulfillment_status: string | null;
  total_price: number | string;
  currency: string;
  ordered_at: string | null;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<any>("/shopify/dashboard");
        setOrders(res.data.recent_transactions || []);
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
      <h2 style={{ fontSize: "1rem", marginBottom: "8px" }}>Recent Orders</h2>
      <div
        style={{
          background: "white",
          borderRadius: "8px",
          padding: "12px",
          boxShadow: "0 1px 3px rgba(15,23,42,0.08)"
        }}
      >
        {orders.length === 0 ? (
          <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
            No recent orders.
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
                  <th style={{ textAlign: "left", padding: "6px" }}>Order</th>
                  <th style={{ textAlign: "left", padding: "6px" }}>Total</th>
                  <th style={{ textAlign: "left", padding: "6px" }}>
                    Financial
                  </th>
                  <th style={{ textAlign: "left", padding: "6px" }}>
                    Fulfillment
                  </th>
                  <th style={{ textAlign: "left", padding: "6px" }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} style={{ borderTop: "1px solid #e5e7eb" }}>
                    <td style={{ padding: "6px" }}>{o.name}</td>
                    <td style={{ padding: "6px" }}>
                      {o.total_price} {o.currency}
                    </td>
                    <td style={{ padding: "6px" }}>
                      {o.financial_status ?? "-"}
                    </td>
                    <td style={{ padding: "6px" }}>
                      {o.fulfillment_status ?? "-"}
                    </td>
                    <td style={{ padding: "6px" }}>
                      {o.ordered_at
                        ? new Date(o.ordered_at).toLocaleString()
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
