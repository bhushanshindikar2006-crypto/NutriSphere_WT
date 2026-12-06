import { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import {
  User,
  Settings as SettingsIcon,
  Bell,
  Edit3,
  AlertCircle,
  LogOut,
} from "lucide-react";
import { getPreferences, updatePreferences } from "../../services/userService";
import { useTranslation } from "react-i18next";
import PasswordChangeCard from "../../components/settings/PasswordChangeCard";
import PrivacyAndSecurityPanel from "../../components/settings/PrivacyAndSecurityPanel";

export default function Settings() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  // Notification Preferences state (persisted via /api/users/preferences)
  const [notifications, setNotifications] = useState({
    mealReminders: true,
    waterReminders: true,
    doctorNotes: true,
    orderUpdates: true,
  });
  const [savedNotifs, setSavedNotifs] = useState(false);
  const [prefError, setPrefError] = useState("");

  // Unit Preferences
  const [unitSystem, setUnitSystem] = useState("metric");

  useEffect(() => {
    getPreferences()
      .then((prefs) => {
        if (!prefs) return;
        setNotifications((prev) => ({
          mealReminders: prefs.mealReminders ?? prev.mealReminders,
          waterReminders: prefs.waterReminders ?? prev.waterReminders,
          doctorNotes: prefs.doctorNotes ?? prev.doctorNotes,
          orderUpdates: prefs.orderUpdates ?? prev.orderUpdates,
        }));
        if (prefs.unitSystem === "metric" || prefs.unitSystem === "imperial") {
          setUnitSystem(prefs.unitSystem);
        }
      })
      .catch(() => {});
  }, []);

  const getProfilePath = () => {
    switch (user?.role) {
      case "DOCTOR":
        return "/doctor/profile";
      case "DIETITIAN":
        return "/dietitian/profile";
      case "HOTEL":
        return "/hotel/profile";
      case "ADMIN":
        return "/admin";
      case "PATIENT":
      default:
        return "/patient/profile";
    }
  };

  const getEditProfilePath = () => {
    switch (user?.role) {
      case "DOCTOR":
        return "/doctor/profile/edit";
      case "DIETITIAN":
        return "/dietitian/profile/edit";
      case "HOTEL":
        return "/hotel/profile";
      case "ADMIN":
        return "/admin/config";
      case "PATIENT":
      default:
        return "/patient/profile/edit";
    }
  };

  const persistPreferences = async (patch) => {
    setPrefError("");
    try {
      await updatePreferences(patch);
      setSavedNotifs(true);
      setTimeout(() => setSavedNotifs(false), 2500);
    } catch (err) {
      setPrefError(err.response?.data?.message || "Failed to save preference.");
    }
  };

  const handleNotificationToggle = (key) => {
    const nextVal = !notifications[key];
    setNotifications((prev) => ({ ...prev, [key]: nextVal }));
    persistPreferences({ [key]: nextVal });
  };

  const handleUnitChange = (unit) => {
    setUnitSystem(unit);
    persistPreferences({ unitSystem: unit });
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", display: "grid", gap: "2rem" }}>
      {/* Page Header */}
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{
            background: "rgba(2, 132, 199, 0.12)",
            padding: "0.6rem",
            borderRadius: "12px",
            color: "#0284c7"
          }}>
            <SettingsIcon size={24} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: "1.65rem", fontWeight: 800, color: "var(--ns-text)" }}>
              Account & Clinical Settings
            </h2>
            <p className="text-muted" style={{ margin: "0.3rem 0 0 0", fontSize: "0.9rem" }}>
              Manage your personal credentials, profile information, and clinical preferences.
            </p>
          </div>
        </div>
      </div>

      {/* Profile Overview Card */}
      <div className="glass-panel" style={{
        background: "var(--ns-surface)",
        border: "1px solid var(--ns-border)",
        borderRadius: "16px",
        padding: "1.75rem",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.25rem"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
            <div style={{
              width: "60px",
              height: "60px",
              borderRadius: "50%",
              background: "linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.5rem",
              fontWeight: 700,
              boxShadow: "0 4px 12px rgba(2, 132, 199, 0.25)"
            }}>
              {user?.firstName ? user.firstName.charAt(0) : "U"}
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <h3 style={{ margin: 0, fontSize: "1.25rem", color: "var(--ns-text)" }}>
                  {user?.firstName} {user?.lastName}
                </h3>
                <span style={{
                  background: "#f0f9ff",
                  color: "#0284c7",
                  border: "1px solid rgba(2, 132, 199, 0.2)",
                  padding: "0.2rem 0.6rem",
                  borderRadius: "9999px",
                  fontSize: "0.72rem",
                  fontWeight: 700
                }}>
                  {user?.role}
                </span>
              </div>
              <div style={{ color: "var(--ns-text-muted)", fontSize: "0.85rem", marginTop: "0.2rem" }}>
                {user?.email}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              onClick={() => navigate(getProfilePath())}
              style={{
                background: "var(--ns-surface-alt)",
                border: "1px solid var(--ns-border)",
                padding: "0.6rem 1.1rem",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "0.875rem",
                color: "var(--ns-text-secondary)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem"
              }}
            >
              <User size={16} />
              View Full Profile
            </button>
            <button
              onClick={() => navigate(getEditProfilePath())}
              style={{
                background: "linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)",
                border: "none",
                padding: "0.6rem 1.15rem",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "0.875rem",
                color: "#ffffff",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                boxShadow: "0 2px 8px rgba(2, 132, 199, 0.25)"
              }}
            >
              <Edit3 size={16} />
              Edit Profile & Assessment
            </button>
          </div>
        </div>
      </div>

      {/* Change Password Card */}
      <PasswordChangeCard />

      {/* Notifications Preferences */}
      <div className="glass-panel" style={{
        background: "var(--ns-surface)",
        border: "1px solid var(--ns-border)",
        borderRadius: "16px",
        padding: "1.75rem",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <Bell size={18} color="#0284c7" />
            <h3 style={{ margin: 0, fontSize: "1.15rem", color: "var(--ns-text)" }}>
              Notification Preferences
            </h3>
          </div>
          {savedNotifs && (
            <span style={{ fontSize: "0.75rem", color: "#10b981", fontWeight: 600 }}>
              Preferences saved!
            </span>
          )}
        </div>
        <p className="text-muted" style={{ margin: "0 0 1.25rem 0", fontSize: "0.85rem" }}>
          Configure alerts and clinical reminders sent to your dashboard and email.
        </p>

        {prefError && (
          <div role="alert" className="ns-alert ns-alert-danger" style={{ marginBottom: "1rem" }}>
            <AlertCircle size={16} /> <span>{prefError}</span>
          </div>
        )}

        <div style={{ display: "grid", gap: "1rem" }}>
          {[
            { key: "mealReminders", label: "Daily Meal Logging Reminders", desc: "Timely alerts to record breakfast, lunch, and dinner" },
            { key: "waterReminders", label: "Hydration Milestone Alerts", desc: "Reminders to achieve your personalized daily hydration goal" },
            { key: "doctorNotes", label: "Doctor & Dietitian Notes", desc: "Notifications when your clinical care team adds plan updates or notes" },
            { key: "orderUpdates", label: "Kitchen Order & Fulfillment Alerts", desc: "Status notifications for therapeutic kitchen orders" }
          ].map((item) => (
            <div
              key={item.key}
              onClick={() => handleNotificationToggle(item.key)}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0.85rem 1rem",
                borderRadius: "10px",
                border: "1px solid var(--ns-border-subtle)",
                background: "var(--ns-surface-alt)",
                cursor: "pointer",
                transition: "background 0.2s"
              }}
            >
              <div>
                <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--ns-text)" }}>{item.label}</div>
                <div style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>{item.desc}</div>
              </div>
              <div style={{
                width: "44px",
                height: "24px",
                borderRadius: "9999px",
                background: notifications[item.key] ? "#0284c7" : "#cbd5e1",
                position: "relative",
                transition: "background 0.2s"
              }}>
                <div style={{
                  width: "18px",
                  height: "18px",
                  borderRadius: "50%",
                  background: "var(--ns-surface)",
                  position: "absolute",
                  top: "3px",
                  left: notifications[item.key] ? "23px" : "3px",
                  transition: "left 0.2s",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.2)"
                }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Measurement Units */}
      <div className="glass-panel" style={{
        background: "var(--ns-surface)",
        border: "1px solid var(--ns-border)",
        borderRadius: "16px",
        padding: "1.75rem",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
      }}>
        <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1.15rem", color: "var(--ns-text)" }}>
          Clinical Units & Standards
        </h3>
        <p className="text-muted" style={{ margin: "0 0 1.25rem 0", fontSize: "0.85rem" }}>
          Choose your preferred unit system for weight, height, and caloric measurements.
        </p>

        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => handleUnitChange("metric")}
            style={{
              flex: 1,
              padding: "0.85rem 1rem",
              borderRadius: "10px",
              border: unitSystem === "metric" ? "2px solid #0284c7" : "1px solid var(--ns-border)",
              background: unitSystem === "metric" ? "var(--ns-surface-alt)" : "var(--ns-surface)",
              color: unitSystem === "metric" ? "#0284c7" : "var(--ns-text-secondary)",
              fontWeight: 700,
              cursor: "pointer",
              textAlign: "left"
            }}
          >
            <div>Metric (kg, cm, Liters)</div>
            <div style={{ fontSize: "0.75rem", fontWeight: 400, color: "var(--ns-text-muted)", marginTop: "0.2rem" }}>
              Standard WHO &amp; Indian clinical guidelines
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleUnitChange("imperial")}
            style={{
              flex: 1,
              padding: "0.85rem 1rem",
              borderRadius: "10px",
              border: unitSystem === "imperial" ? "2px solid #0284c7" : "1px solid var(--ns-border)",
              background: unitSystem === "imperial" ? "var(--ns-surface-alt)" : "var(--ns-surface)",
              color: unitSystem === "imperial" ? "#0284c7" : "var(--ns-text-secondary)",
              fontWeight: 700,
              cursor: "pointer",
              textAlign: "left"
            }}
          >
            <div>Imperial (lbs, inches, fl oz)</div>
            <div style={{ fontSize: "0.75rem", fontWeight: 400, color: "var(--ns-text-muted)", marginTop: "0.2rem" }}>
              US customary clinical units
            </div>
          </button>
        </div>
      </div>

      {/* Language Selector & Privacy / Security */}
      <div className="ns-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--ns-text)" }}>{t("language.label")}</h3>
          <p className="text-muted" style={{ margin: "0.2rem 0 0 0", fontSize: "0.82rem" }}>English, Hindi (हिन्दी), Marathi (मराठी)</p>
        </div>
        <select
          className="input-field"
          style={{ width: "auto" }}
          aria-label="Language Preference"
          value={i18n.language}
          onChange={(e) => {
            i18n.changeLanguage(e.target.value);
            localStorage.setItem("nutrisphere_lang", e.target.value);
          }}
        >
          <option value="en">English</option>
          <option value="hi">हिन्दी (Hindi)</option>
          <option value="mr">मराठी (Marathi)</option>
        </select>
      </div>

      <PrivacyAndSecurityPanel
        role={user?.role}
        onAccountDeleted={() => {
          logout();
          navigate("/login");
        }}
      />

      {/* Logout Action Card */}
      <div style={{
        background: "var(--ns-surface)",
        border: "1px solid var(--ns-danger-border, #fecaca)",
        borderRadius: "16px",
        padding: "1.5rem 1.75rem",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "1rem"
      }}>
        <div>
          <div style={{ fontWeight: 700, color: "#991b1b", fontSize: "1rem" }}>Sign Out of Session</div>
          <div style={{ color: "#7f1d1d", fontSize: "0.82rem", marginTop: "0.15rem" }}>
            Safely disconnect your session and clear local access tokens on this device.
          </div>
        </div>
        <button
          onClick={() => {
            logout();
            navigate("/login");
          }}
          style={{
            background: "#ef4444",
            color: "#ffffff",
            border: "none",
            padding: "0.6rem 1.25rem",
            borderRadius: "10px",
            fontWeight: 600,
            fontSize: "0.875rem",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            boxShadow: "0 2px 8px rgba(239, 68, 68, 0.25)"
          }}
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </div>
  );
}
