import { useState } from "react";
import api from "../api";

type Message = {
  id: number;
  from: "user" | "ai";
  text: string;
};

export default function AiAssistantPage() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const send = async () => {
    if (!question.trim()) return;

    const userMsg: Message = {
      id: Date.now(),
      from: "user",
      text: question.trim()
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setLoading(true);
    setAuthError(null);

    try {
      const res = await api.post<{ answer: string }>("/ai/stock-analyst", {
        question: userMsg.text
      });
      const aiMsg: Message = {
        id: Date.now() + 1,
        from: "ai",
        text: res.data.answer
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      console.error(err);
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        setAuthError("You are not authorized. Please login first.");
      }
      const aiMsg: Message = {
        id: Date.now() + 1,
        from: "ai",
        text:
          "Sorry, I could not process this request. Please check backend AI configuration or your login status."
      };
      setMessages((prev) => [...prev, aiMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "720px" }}>
      <h2 style={{ fontSize: "1rem", marginBottom: "8px" }}>
        AI Stock Analyst & Assistant
      </h2>
      <p style={{ fontSize: "0.75rem", color: "#64748b", marginBottom: "8px" }}>
        Ask inventory and sales questions. The AI uses live commerce
        back-office data from StockOnHand2Cash.
      </p>

      {authError && (
        <p style={{ fontSize: "0.8rem", color: "#b91c1c" }}>{authError}</p>
      )}

      <div
        style={{
          background: "white",
          borderRadius: "8px",
          padding: "12px",
          boxShadow: "0 1px 3px rgba(15,23,42,0.08)",
          marginBottom: "12px",
          height: "260px",
          overflowY: "auto"
        }}
      >
        {messages.length === 0 && (
          <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
            Example:{" "}
            <em>
              &quot;Which products are low on stock and should be re-ordered
              first?&quot;
            </em>
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              marginBottom: "6px",
              textAlign: m.from === "user" ? "right" : "left"
            }}
          >
            <span
              style={{
                display: "inline-block",
                padding: "6px 10px",
                borderRadius: "999px",
                background:
                  m.from === "user" ? "#4f46e5" : "rgba(148,163,184,0.15)",
                color: m.from === "user" ? "white" : "#0f172a",
                fontSize: "0.75rem"
              }}
            >
              {m.text}
            </span>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: "6px" }}>
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Type your question..."
          style={{
            flex: 1,
            padding: "8px",
            borderRadius: "999px",
            border: "1px solid #cbd5f5",
            fontSize: "0.8rem"
          }}
        />
        <button
          onClick={send}
          disabled={loading}
          style={{
            borderRadius: "999px",
            border: "none",
            padding: "8px 16px",
            background: "#4f46e5",
            color: "white",
            fontSize: "0.8rem",
            cursor: "pointer",
            opacity: loading ? 0.7 : 1
          }}
        >
          {loading ? "Sending..." : "Send"}
        </button>
      </div>
    </div>
  );
}
