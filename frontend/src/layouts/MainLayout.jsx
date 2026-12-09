import { useContext, useState, useRef, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../context/AuthContext";
import { CartContext } from "../context/CartContext";
import { NotificationContext } from "../context/NotificationContext";
import { useTheme } from "../context/ThemeContext";
import { Outlet, useNavigate, Link, useLocation } from "react-router-dom";
import {
  LogOut, User as UserIcon, Settings as SettingsIcon, LayoutDashboard,
  Apple, Users, ClipboardList, Stethoscope, Utensils, ShoppingBag,
  ShieldAlert, Target, Activity, UserCheck, Sun, Moon, Menu, X, Bell
} from "lucide-react";
import Breadcrumbs from "../components/common/Breadcrumbs";

const SEGMENT_LABELS = {
  patient: "Patient",
  doctor: "Doctor",
  dietitian: "Dietitian",
  hotel: "Kitchen",
  admin: "Admin",
  dashboard: "Dashboard",
  "diet-plan": "Nutrition Plan",
  "nutrition-targets": "Nutrition Targets",
  "health-records": "Health Records",
  progress: "Progress",
  "healthcare-team": "Healthcare Team",
  consultations: "Consultations",
  directory: "Care Directory",
  profile: "Profile",
  settings: "Settings",
  notifications: "Notifications",
  plans: "Diet Plans",
  "create-plan": "Create Plan",
  "diet-plans": "Plan Review",
  adaptive: "Adaptive Engine",
  "adaptive-engine": "Adaptive Engine",
  calculator: "Requirement Calculator",
  assessment: "Assessments",
  "new-assessment": "New Assessment",
  "reality-score": "Reality Score",
  barriers: "Barriers",
  "digital-twin": "Digital Twin",
  "planned-vs-actual": "Planned vs Actual",
  measurements: "Measurements",
  "food-database": "Food Database",
  "food-logs": "Food Logs",
  adherence: "Adherence",
  patients: "Patients",
  "assign-dietitian": "Assign Dietitian",
  reports: "Reports",
  conditions: "Conditions",
  "medical-history": "Medical History",
  orders: "Orders",
  menu: "Culinary Menu",
  cart: "Cart",
  checkout: "Checkout",
  "manage-categories": "Categories",
  verifications: "Verifications",
  users: "Users Directory",
  "water-logging": "Hydration",
  "home-food": "Home Food Mode",
  "food-alternatives": "Food Alternatives",
  "care-team": "Care Team",
};

export default function MainLayout() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useContext(AuthContext);
  const { cartItems } = useContext(CartContext) || { cartItems: [] };
  const cartCount = (cartItems || []).reduce((acc, item) => acc + (item.quantity || 1), 0);
  const { unreadCount = 0 } = useContext(NotificationContext) || {};
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const dropdownRef = useRef(null);

  const isHotelUser = user?.role === "HOTEL";
  const isPatientUser = user?.role === "PATIENT";
  const isPatientInHotel = isPatientUser && location.pathname.includes("/hotel");

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setSidebarOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getProfilePath = () => {
    switch (user?.role) {
      case "DOCTOR": return "/doctor/profile";
      case "DIETITIAN": return "/dietitian/profile";
      case "HOTEL": return "/hotel/profile";
      default: return "/patient/profile";
    }
  };

  const getNotificationsPath = () => {
    switch (user?.role) {
      case "DOCTOR": return "/doctor/notifications";
      case "DIETITIAN": return "/dietitian/notifications";
      case "HOTEL": return "/hotel/notifications";
      case "ADMIN": return "/admin/notifications";
      default: return "/patient/notifications";
    }
  };

  const getSettingsPath = () => (user?.role === "PATIENT" ? "/patient/settings" : "/settings");

  const navLinks = useMemo(() => {
    if (!user) return [];
    switch (user.role) {
      case "PATIENT":
        return [
          { name: t("nav.dashboard"), path: "/patient", icon: <LayoutDashboard size={18} /> },
          { name: t("nav.dietPlan"), path: "/patient/diet-plan", icon: <ClipboardList size={18} /> },
          { name: t("nav.nutritionTargets"), path: "/patient/nutrition-targets", icon: <Target size={18} /> },
          { name: t("nav.healthRecords"), path: "/patient/health-records", icon: <ShieldAlert size={18} /> },
          { name: t("nav.progress"), path: "/patient/progress", icon: <Activity size={18} /> },
          { name: t("nav.healthcareTeam"), path: "/patient/healthcare-team", icon: <Users size={18} /> },
          { name: t("nav.consultations"), path: "/patient/consultations", icon: <Stethoscope size={18} /> },
          { name: t("nav.directory"), path: "/patient/directory", icon: <UserCheck size={18} /> },
        ];
      case "DIETITIAN":
        return [
          { name: "Dashboard", path: "/dietitian", icon: <LayoutDashboard size={18} /> },
          { name: "Patients", path: "/dietitian/patients", icon: <Users size={18} /> },
          { name: "Diet Plans", path: "/dietitian/plans", icon: <ClipboardList size={18} /> },
          { name: "Plan Approvals", path: "/dietitian/plans?tab=pending", icon: <ClipboardList size={18} /> },
          { name: "Adaptive Engine", path: "/dietitian/adaptive", icon: <Apple size={18} /> },
          { name: "Messages & Care Team", path: "/dietitian/care-team", icon: <Users size={18} /> },
          { name: "Food Database", path: "/dietitian/food-database", icon: <Utensils size={18} /> },
        ];
      case "DOCTOR":
        return [
          { name: "Dashboard", path: "/doctor", icon: <LayoutDashboard size={18} /> },
          { name: "My Patients", path: "/doctor/patients", icon: <Users size={18} /> },
          { name: "Messages & Care Team", path: "/doctor/care-team", icon: <Stethoscope size={18} /> },
          { name: "Assign Dietitian", path: "/doctor/assign-dietitian", icon: <Users size={18} /> },
          { name: "Consultations", path: "/doctor/consultations", icon: <Stethoscope size={18} /> },
        ];
      case "HOTEL":
        return [
          { name: "Kitchen Dashboard", path: "/hotel/dashboard", icon: <LayoutDashboard size={18} /> },
          { name: "Orders Queue", path: "/hotel/orders", icon: <ShoppingBag size={18} /> },
          { name: "Culinary Menu", path: "/hotel/menu", icon: <Utensils size={18} /> },
          { name: "Category Management", path: "/hotel/manage-categories", icon: <ClipboardList size={18} /> },
        ];
      case "ADMIN":
        return [
          { name: "Overview", path: "/admin", icon: <LayoutDashboard size={18} /> },
          { name: "License Verifications", path: "/admin/verifications", icon: <Stethoscope size={18} /> },
          { name: "Users Directory", path: "/admin/users", icon: <Users size={18} /> },
          { name: "Audit Logs", path: "/admin/audit-logs", icon: <ShieldAlert size={18} /> },
          { name: "Food Database", path: "/admin/food-database", icon: <Utensils size={18} /> },
          { name: "System Health", path: "/admin/system-health", icon: <Activity size={18} /> },
          { name: "Platform Config", path: "/admin/config", icon: <SettingsIcon size={18} /> },
        ];
      default:
        return [];
    }
  }, [user, t]);

  const breadcrumbs = useMemo(() => {
    const parts = location.pathname.split("/").filter(Boolean);
    if (parts.length === 0) return [];
    return parts.map((seg, idx) => {
      const path = "/" + parts.slice(0, idx + 1).join("/");
      const label = SEGMENT_LABELS[seg] || (/^\d+$/.test(seg) ? `#${seg}` : seg.replace(/-/g, " "));
      return idx < parts.length - 1 ? { label, path } : { label };
    });
  }, [location.pathname]);

  return (
    <div className="ns-shell" data-role={user?.role || "PATIENT"}>
      <a href="#main-content" className="ns-skip-link">Skip to main content</a>

      <header className="ns-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <button
            type="button"
            className="ns-mobile-toggle"
            onClick={() => setSidebarOpen((s) => !s)}
            aria-label={sidebarOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <Link to="/" className="ns-header-brand">
            <span style={{
              width: "34px", height: "34px", background: "var(--role-accent)", color: "#fff",
              borderRadius: "10px", display: "inline-flex", alignItems: "center", justifyContent: "center",
              fontWeight: 800, fontSize: "1.2rem"
            }}>+</span>
            <span>NutriSphere</span>
          </Link>

          <span className="ns-chip ns-chip-info">{user?.role}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          {isPatientUser && (
            <select
              aria-label="Select patient language"
              value={i18n.language}
              onChange={(e) => {
                i18n.changeLanguage(e.target.value);
                localStorage.setItem("nutrisphere_lang", e.target.value);
              }}
              className="input-field"
              style={{ width: "auto", padding: "0.28rem 0.55rem", fontSize: "0.8rem" }}
            >
              <option value="en">EN</option>
              <option value="hi">हिन्दी</option>
              <option value="mr">मराठी</option>
            </select>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="ns-icon-btn"
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>

          <button
            type="button"
            onClick={() => navigate(getNotificationsPath())}
            className="ns-icon-btn"
            style={{ position: "relative" }}
            aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
            title="Notifications"
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: "-4px",
                  right: "-4px",
                  minWidth: "16px",
                  height: "16px",
                  padding: "0 4px",
                  borderRadius: "9999px",
                  background: "var(--ns-danger, #ef4444)",
                  color: "#fff",
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          <div ref={dropdownRef} style={{ position: "relative" }}>
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              aria-label="User Profile Menu"
              aria-expanded={dropdownOpen}
              className="ns-icon-btn"
              style={{ fontWeight: 800, color: "var(--role-accent)" }}
            >
              {(user?.email || user?.firstName || "U").charAt(0).toUpperCase()}
            </button>

            {dropdownOpen && (
              <div className="ns-select-dropdown" style={{ width: "240px", left: "auto", right: 0, top: "calc(100% + 8px)" }}>
                <div style={{ padding: "0.75rem 1rem", borderBottom: "1px solid var(--ns-border-subtle)" }}>
                  <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                    {user?.firstName ? `${user.firstName} ${user?.lastName || ""}` : "My Account"}
                  </div>
                  <div className="text-muted" style={{ fontSize: "0.78rem", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {user?.email}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => { setDropdownOpen(false); navigate(getProfilePath()); }}
                  className="ns-select-option"
                  style={{ width: "100%", border: "none", background: "transparent", justifyContent: "flex-start", gap: "0.65rem" }}
                >
                  <UserIcon size={16} /> <span>My Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setDropdownOpen(false); navigate(getSettingsPath()); }}
                  className="ns-select-option"
                  style={{ width: "100%", border: "none", background: "transparent", justifyContent: "flex-start", gap: "0.65rem" }}
                >
                  <SettingsIcon size={16} /> <span>Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setDropdownOpen(false); handleLogout(); }}
                  className="ns-select-option"
                  style={{ width: "100%", border: "none", background: "transparent", justifyContent: "flex-start", gap: "0.65rem", color: "var(--ns-danger)" }}
                >
                  <LogOut size={16} /> <span>Log Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className={`ns-sidebar-backdrop ${sidebarOpen ? "is-open" : ""}`} onClick={() => setSidebarOpen(false)} />

      <div className="ns-body-layout">
        <aside className={`ns-sidebar ${sidebarOpen ? "is-open" : ""}`} aria-label="Workspace Navigation">
          <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
            <div style={{ padding: "0 0.75rem 0.65rem", fontSize: "0.72rem", fontWeight: 700, color: "var(--ns-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {isHotelUser ? "Hotel Kitchen Portal" : `${user?.role || ""} Workspace`}
            </div>
            <ul className="ns-nav-list">
              {navLinks.map((link) => {
                const isActive = link.path.includes("?")
                  ? location.pathname + location.search === link.path
                  : location.pathname === link.path;
                return (
                  <li key={link.path}>
                    <Link to={link.path} className={`ns-nav-link ${isActive ? "is-active" : ""}`}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.7rem" }}>
                        {link.icon}
                        <span>{link.name}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {isPatientUser && (
            <div style={{ flexShrink: 0, marginTop: "0.75rem", paddingTop: "0.85rem", borderTop: "1px dashed var(--ns-border)" }}>
              <Link
                to="/patient/hotel/menu"
                className={`ns-nav-link ${isPatientInHotel ? "is-active" : ""}`}
                style={{ background: "var(--ns-warning-bg)", color: "var(--ns-warning)", border: "1px solid var(--ns-warning-border)" }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.6rem" }}>
                  <Utensils size={16} /> <span>Hotel & Dining</span>
                </span>
                {cartCount > 0 && <span className="ns-chip ns-chip-warning">{cartCount}</span>}
              </Link>
            </div>
          )}
        </aside>

        <main id="main-content" className="ns-main">
          <div className="ns-main-inner">
            <Breadcrumbs items={breadcrumbs} />
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
