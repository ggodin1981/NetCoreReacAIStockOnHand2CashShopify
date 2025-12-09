import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("ChangeMe123!");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<{ token: string }>("/auth/login", {
        username,
        password
      });
      localStorage.setItem("sohc_token", res.data.token);
      navigate("/");
    } catch (err) {
      console.error(err);
      setError("Invalid username or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: "360px",
        margin: "80px auto",
        background: "white",
        borderRadius: "12px",
        padding: "20px",
        boxShadow: "0 10px 30px rgba(15,23,42,0.15)"
      }}
    >
      <h1 style={{ fontSize: "1.2rem", marginBottom: "4px", textAlign: "center" }}>
        StockOnHand2Cash
      </h1>
      <p
        style={{
          fontSize: "0.8rem",
          color: "#64748b",
          marginBottom: "16px",
          textAlign: "center"
        }}
      >
        Commerce Back-Office Login
      </p>

      <form onSubmit={onSubmit}>
        <label style={{ display: "block", fontSize: "0.75rem", marginBottom: "4px" }}>
          Username
        </label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={{
            width: "100%",
            padding: "8px",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
            marginBottom: "10px",
            fontSize: "0.8rem"
          }}
        />

        <label style={{ display: "block", fontSize: "0.75rem", marginBottom: "4px" }}>
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{
            width: "100%",
            padding: "8px",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
            marginBottom: "10px",
            fontSize: "0.8rem"
          }}
        />

        {error && (
          <p style={{ fontSize: "0.75rem", color: "#b91c1c", marginBottom: "8px" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "10px",
            borderRadius: "999px",
            border: "none",
            background: "#4f46e5",
            color: "white",
            fontSize: "0.85rem",
            cursor: "pointer",
            opacity: loading ? 0.7 : 1
          }}
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>

        <p
          style={{
            fontSize: "0.7rem",
            color: "#94a3b8",
            marginTop: "8px",
            textAlign: "center"
          }}
        >
          Demo admin user is configured in <code>appsettings.json</code>.
        </p>
      </form>
    </div>
  );
}
