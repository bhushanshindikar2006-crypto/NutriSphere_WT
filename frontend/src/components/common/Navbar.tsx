import { useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HeartPulse, LogOut, User as UserIcon, Sun, Moon } from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import NotificationBell from "../notifications/NotificationBell";

export default function Navbar() {
  const { user, logout } = useContext<any>(AuthContext);
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="ns-header">
      <Link to="/" className="ns-header-brand">
        <HeartPulse size={24} />
        <span>NutriSphere</span>
      </Link>

      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <button
          type="button"
          onClick={toggleTheme}
          className="ns-icon-btn"
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
        >
          {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
        </button>
        <NotificationBell />
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.875rem" }}>
          <UserIcon size={18} color="var(--ns-text-muted)" />
          <span style={{ fontWeight: 600 }}>{user?.firstName || "User"}</span>
        </div>
        <button type="button" onClick={handleLogout} className="ns-icon-btn" title="Sign Out" aria-label="Sign Out">
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
