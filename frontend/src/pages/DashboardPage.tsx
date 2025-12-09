import { useEffect, useState } from "react";
import api from "../api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from "recharts";

type DashboardData = {
  total_products: number;
  total_orders: number;
  total_revenue: number;
  today_sales_total: number;
  today_orders_count: number;
  best_sellers: { title: string; total_quantity_sold: number }[];
  low_stock_alerts: { title: string; total_inventory: number }[];
  near_expiry_alerts: { title: string; expiry_date: string; total_inventory: number }[];
  on_sale_items: { title: string; discount_percent: number; total_inventory: number }[];
  recent_transactions: {
    id: number;
    name: string;
    total_price: number;
    currency: string;
    ordered_at: string | null;
  }[];
  author: string;
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setAuthError(null);
      try {
        const res = await api.get<DashboardData>("/shopify/dashboard");
        setData(res.data);
      } catch (err: any) {
        console.error(err);
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          setAuthError("You are not authorized. Please login first.");
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (authError) {
    return <p style={{ fontSize: "0.8rem", color: "#b91c1c" }}>{authError}</p>;
  }

  if (loading && !data) {
    return <p style={{ fontSize: "0.8rem" }}>Loading dashboard...</p>;
  }

  if (!data) {
    return <p style={{ fontSize: "0.8rem" }}>No dashboard data available yet. Try syncing Shopify.</p>;
  }

  return (
    <div style={{ display: "grid", gap: "16px" }}>
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: "12px"
        }}
      >
        <KpiCard label="Total Products" value={data.total_products} />
        <KpiCard label="Total Orders" value={data.total_orders} />
        <KpiCard
          label="Total Revenue"
          value={data.total_revenue}
          prefix="$"
        />
        <KpiCard
          label="Today's Sales"
          value={data.today_sales_total}
          prefix="$"
        />
        <KpiCard
          label="Today's Orders"
          value={data.today_orders_count}
        />
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1.5fr)",
          gap: "16px"
        }}
      >
        <div
          style={{
            background: "white",
            borderRadius: "8px",
            padding: "16px",
            boxShadow: "0 1px 3px rgba(15,23,42,0.08)",
            minHeight: "260px"
          }}
        >
          <h2 style={{ fontSize: "0.9rem", marginBottom: "8px" }}>
            Best Selling Items
          </h2>
          {data.best_sellers.length === 0 ? (
            <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
              No best seller data available.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.best_sellers}>
                <XAxis dataKey="title" hide />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total_quantity_sold" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div
          style={{
            background: "white",
            borderRadius: "8px",
            padding: "16px",
            boxShadow: "0 1px 3px rgba(15,23,42,0.08)"
          }}
        >
          <h2 style={{ fontSize: "0.9rem", marginBottom: "8px" }}>
            AI Daily Summary
          </h2>
          <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
            Use the AI Assistant page for detailed analysis. You can also call
            <code> /api/ai/stock-analyst/daily-summary</code> and render the
            result here if desired.
          </p>
        </div>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "16px"
        }}
      >
        <AlertCard
          title="Low Stock Alerts"
          items={data.low_stock_alerts.map((x) => ({
            label: x.title,
            value: `Stock: ${x.total_inventory}`
          }))}
        />
        <AlertCard
          title="Near Expiry (30 days)"
          items={data.near_expiry_alerts.map((x) => ({
            label: x.title,
            value: `Exp: ${new Date(x.expiry_date).toLocaleDateString()} • Qty: ${
              x.total_inventory
            }`
          }))}
        />
        <AlertCard
          title="On Sale"
          items={data.on_sale_items.map((x) => ({
            label: x.title,
            value: `Discount: ${x.discount_percent.toFixed(1)}% • Stock: ${
              x.total_inventory
            }`
          }))}
        />
      </section>

      <section
        style={{
          background: "white",
          borderRadius: "8px",
          padding: "16px",
          boxShadow: "0 1px 3px rgba(15,23,42,0.08)"
        }}
      >
        <h2 style={{ fontSize: "0.9rem", marginBottom: "8px" }}>
          Recent Transactions
        </h2>
        <div style={{ overflowX: "auto" }}>
          {data.recent_transactions.length === 0 ? (
            <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
              No recent orders yet.
            </p>
          ) : (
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
                  <th style={{ textAlign: "left", padding: "6px" }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_transactions.map((o) => (
                  <tr key={o.id} style={{ borderTop: "1px solid #e5e7eb" }}>
                    <td style={{ padding: "6px" }}>{o.name}</td>
                    <td style={{ padding: "6px" }}>
                      ${o.total_price.toFixed(2)} {o.currency}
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
          )}
        </div>
      </section>

      <p style={{ fontSize: "0.7rem", color: "#64748b", marginTop: "8px" }}>
        {data.author}
      </p>
    </div>
  );
}

function KpiCard({
  label,
  value,
  prefix
}: {
  label: string;
  value: number;
  prefix?: string;
}) {
  return (
    <div
      style={{
        background: "white",
        borderRadius: "8px",
        padding: "12px",
        boxShadow: "0 1px 3px rgba(15,23,42,0.08)"
      }}
    >
      <p style={{ fontSize: "0.7rem", color: "#64748b" }}>{label}</p>
      <p style={{ fontSize: "1rem", fontWeight: 600 }}>
        {prefix}
        {prefix ? value.toFixed(2) : value}
      </p>
    </div>
  );
}

function AlertCard({
  title,
  items
}: {
  title: string;
  items: { label: string; value: string }[];
}) {
  return (
    <div
      style={{
        background: "white",
        borderRadius: "8px",
        padding: "12px",
        boxShadow: "0 1px 3px rgba(15,23,42,0.08)",
        minHeight: "160px"
      }}
    >
      <h3 style={{ fontSize: "0.85rem", marginBottom: "8px" }}>{title}</h3>
      {items.length === 0 ? (
        <p style={{ fontSize: "0.75rem", color: "#64748b" }}>No items.</p>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {items.map((x, idx) => (
            <li
              key={idx}
              style={{
                fontSize: "0.75rem",
                padding: "4px 0",
                borderBottom: idx < items.length - 1 ? "1px solid #e5e7eb" : ""
              }}
            >
              <strong>{x.label}</strong>
              <br />
              <span style={{ color: "#64748b" }}>{x.value}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
