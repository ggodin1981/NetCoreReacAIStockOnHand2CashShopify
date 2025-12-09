export default function SettingsPage() {
  return (
    <div>
      <h2 style={{ fontSize: "1rem", marginBottom: "8px" }}>Settings</h2>
      <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
        Placeholder for managing Shopify and AI configuration (API keys, stock
        thresholds, expiry windows, etc.). In production you would protect this
        with authentication (already enforced via JWT on the backend APIs).
      </p>
    </div>
  );
}
