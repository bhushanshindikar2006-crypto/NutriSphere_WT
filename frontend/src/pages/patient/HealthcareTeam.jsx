import {
  MessageSquare, Calendar, FileText, RefreshCw, ShieldCheck, AlertCircle, Award
} from "lucide-react";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import useHealthcareTeam from "../../hooks/useHealthcareTeam";
import TeamOverviewTab from "../../components/patient/careTeam/TeamOverviewTab";
import TeamMessagesTab from "../../components/patient/careTeam/TeamMessagesTab";
import TeamAppointmentsTab from "../../components/patient/careTeam/TeamAppointmentsTab";
import TeamConsultationsInstructionsTab from "../../components/patient/careTeam/TeamConsultationsInstructionsTab";
import TeamModals from "../../components/patient/careTeam/TeamModals";

export default function HealthcareTeam() {
  const team = useHealthcareTeam();
  const { loading, overview, activeTab, error, refreshing, handleTabChange, loadOverview } = team;
  if (loading && !overview) {
    return (
      <div style={{ maxWidth: "1180px", margin: "0 auto", padding: "1.5rem 0", display: "grid", gap: "1.5rem" }}>
        <div>
          <div style={{ height: "32px", width: "260px", background: "#e2e8f0", borderRadius: "8px", marginBottom: "0.5rem" }} />
          <div style={{ height: "18px", width: "420px", background: "var(--ns-bg-subtle)", borderRadius: "6px" }} />
        </div>
        <LoadingSkeleton count={4} />
      </div>
    );
  }
  return (
    <div style={{ maxWidth: "1180px", margin: "0 auto", display: "grid", gap: "1.75rem", paddingBottom: "4rem" }}>
      {/* 1. PAGE HEADER */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "1.25rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <h1 style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--text-main)", letterSpacing: "-0.025em", margin: 0 }}>
              My Healthcare Team
            </h1>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, background: "rgba(2, 132, 199, 0.1)", color: "var(--primary, #0284c7)", padding: "0.25rem 0.65rem", borderRadius: "9999px" }}>
              Clinical Coordination
            </span>
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginTop: "0.35rem", marginBottom: 0 }}>
            Connect with your assigned doctor and dietitian, manage consultations and stay updated with your care.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadOverview(true)}
          className="btn btn-outline"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.45rem 0.75rem", fontSize: "0.82rem" }}
          disabled={refreshing}
        >
          <RefreshCw size={14} className={refreshing ? "spin-icon" : ""} />
          <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {error && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: "0.75rem 1rem", borderRadius: "8px", color: "#b91c1c", fontSize: "0.88rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* NAVIGATION TABS */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--border-color)", gap: "0.5rem", overflowX: "auto" }}>
        {[
          { id: "overview", label: "My Doctor & Dietitian", icon: <ShieldCheck size={16} /> },
          {
            id: "messages",
            label: "Private Messages",
            icon: <MessageSquare size={16} />,
            badge: (overview?.unreadMessagesDoctorCount || 0) + (overview?.unreadMessagesDietitianCount || 0)
          },
          {
            id: "appointments",
            label: "Upcoming Appointments",
            icon: <Calendar size={16} />,
            badge: overview?.upcomingAppointmentsCount || 0
          },
          { id: "consultations", label: "Consultation History", icon: <FileText size={16} /> },
          {
            id: "instructions",
            label: "Clinical Instructions",
            icon: <Award size={16} />,
            badge: overview?.activeInstructionsCount || 0
          }
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.75rem 1.15rem",
                border: "none",
                background: "transparent",
                borderBottom: active ? "2.5px solid var(--primary, #0284c7)" : "2.5px solid transparent",
                color: active ? "var(--primary, #0284c7)" : "var(--text-muted)",
                fontWeight: active ? 700 : 500,
                fontSize: "0.88rem",
                cursor: "pointer",
                transition: "all 0.15s ease",
                whiteSpace: "nowrap"
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {Boolean(tab.badge) && tab.badge > 0 && (
                <span
                  style={{
                    background: "var(--primary, #0284c7)",
                    color: "#ffffff",
                    borderRadius: "9999px",
                    padding: "0.1rem 0.45rem",
                    fontSize: "0.7rem",
                    fontWeight: 800
                  }}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <TeamOverviewTab {...team} />
      <TeamMessagesTab {...team} />
      <TeamAppointmentsTab {...team} />
      <TeamConsultationsInstructionsTab {...team} />
      <TeamModals {...team} />
    </div>
  );
}
