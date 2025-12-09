/**
 * StockOnHand2Cash – AI Commerce Dashboard with JWT Auth
 * Author: Software Developer – Gregorio Godin Jr
 */

import { Link, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import DashboardPage from "./pages/DashboardPage";
import ProductsPage from "./pages/ProductsPage";
import OrdersPage from "./pages/OrdersPage";
import AiAssistantPage from "./pages/AiAssistantPage";
import SettingsPage from "./pages/SettingsPage";
import LoginPage from "./pages/LoginPage";

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = localStorage.getItem("sohc_token");
  const isLoggedIn = !!token;

  const handleLogout = () => {
    localStorage.removeItem("sohc_token");
    navigate("/login");
  };

  const hideChrome = location.pathname === "/login";

  return (
    <div className="min-h-screen flex flex-col">
      {!hideChrome && (
        <header
          style={{
            backgroundColor: "#020617",
            color: "white",
            padding: "12px 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}
        >
          <h1 style={{ fontWeight: 600, fontSize: "1rem" }}>
            StockOnHand2Cash – Cosmetics Sync Hub
          </h1>
          <nav style={{ display: "flex", gap: "12px", fontSize: "0.8rem", alignItems: "center" }}>
            <Link to="/">Dashboard</Link>
            <Link to="/products">Products</Link>
            <Link to="/orders">Orders</Link>
            <Link to="/assistant">AI Assistant</Link>
            <Link to="/settings">Settings</Link>
            {isLoggedIn ? (
              <button
                onClick={handleLogout}
                style={{
                  marginLeft: "16px",
                  borderRadius: "999px",
                  border: "none",
                  padding: "6px 12px",
                  background: "#ef4444",
                  color: "white",
                  fontSize: "0.75rem",
                  cursor: "pointer"
                }}
              >
                Logout
              </button>
            ) : (
              <Link to="/login" style={{ marginLeft: "16px" }}>
                Login
              </Link>
            )}
          </nav>
        </header>
      )}

      <main style={{ flex: 1, padding: hideChrome ? "24px 0" : "24px" }}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<DashboardPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/assistant" element={<AiAssistantPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>

      {!hideChrome && (
        <footer
          style={{
            backgroundColor: "#020617",
            color: "white",
            textAlign: "center",
            fontSize: "0.7rem",
            padding: "6px"
          }}
        >
          Software Developer: Gregorio Godin Jr — StockOnHand2Cash © {new Date().getFullYear()}
        </footer>
      )}
    </div>
  );
}

export default App;
