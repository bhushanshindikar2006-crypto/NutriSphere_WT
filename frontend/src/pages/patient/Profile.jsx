import {
  Edit3, X, HeartPulse, Dna, Activity, TrendingUp, CheckCircle2, Plus, Upload
} from "lucide-react";
import usePatientProfile from "../../hooks/usePatientProfile";
import ProfileOverviewTab from "../../components/patient/profile/ProfileOverviewTab";
import ProfileMedicalHistoryTab from "../../components/patient/profile/ProfileMedicalHistoryTab";
import ProfileBloodReportsTab from "../../components/patient/profile/ProfileBloodReportsTab";
import ProfileLongitudinalTab from "../../components/patient/profile/ProfileLongitudinalTab";
import HistoryRecordModal from "../../components/patient/profile/HistoryRecordModal";
import UploadBloodReportModal from "../../components/patient/profile/UploadBloodReportModal";

export default function Profile() {
  const p = usePatientProfile();
  const { user, profileData, medicalHistory, bloodReports, longitudinalData, activeTab, handleTabChange, isEditing, toggleEdit, loading, initialLetter, historySuccessMsg, setShowUploadModal, handleOpenCreateHistory } = p;
  if (loading) return <div className="loading-screen">Loading Patient Profile & Health Records...</div>;
  const tabIcons = {
    overview: <HeartPulse size={18} />,
    "medical-history": <Dna size={18} />,
    "blood-reports": <Activity size={18} />,
    longitudinal: <TrendingUp size={18} />
  };
  const tabsConfig = [
    { id: "overview", label: "Profile & Biometrics", icon: tabIcons.overview },
    { id: "medical-history", label: "Medical & Family History", icon: tabIcons["medical-history"], badge: medicalHistory.length > 0 ? medicalHistory.length : null },
    { id: "blood-reports", label: "Blood Reports & AI", icon: tabIcons["blood-reports"], badge: bloodReports.length > 0 ? bloodReports.length : null },
    { id: "longitudinal", label: "Longitudinal Lab Trends", icon: tabIcons.longitudinal, badge: longitudinalData?.comparisons?.length ? `${longitudinalData.comparisons.length} Trends` : null }
  ];
  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", display: "grid", gap: "1.75rem" }}>
      {/* Top Profile Header Banner */}
      <div className="glass-panel" style={{
        background: "var(--ns-surface)",
        border: "1px solid var(--ns-border)",
        borderRadius: "16px",
        padding: "1.75rem 2rem",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.5rem"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
            <div style={{
              width: "68px",
              height: "68px",
              borderRadius: "50%",
              background: "linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.85rem",
              fontWeight: 800,
              boxShadow: "0 4px 14px rgba(2, 132, 199, 0.3)"
            }}>
              {initialLetter}
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                <h2 style={{ margin: 0, fontSize: "1.45rem", fontWeight: 800, color: "var(--ns-text)" }}>
                  {profileData?.firstName || user?.firstName || "Patient"} {profileData?.lastName || user?.lastName || ""}
                </h2>
                <span style={{
                  background: "#f0f9ff",
                  color: "#0284c7",
                  border: "1px solid rgba(2, 132, 199, 0.2)",
                  padding: "0.2rem 0.65rem",
                  borderRadius: "9999px",
                  fontSize: "0.75rem",
                  fontWeight: 700
                }}>
                  {user?.role || "PATIENT"}
                </span>
                {profileData?.bloodGroup && (
                  <span style={{
                    background: "#fef2f2",
                    color: "#dc2626",
                    border: "1px solid rgba(220, 38, 38, 0.2)",
                    padding: "0.2rem 0.65rem",
                    borderRadius: "9999px",
                    fontSize: "0.75rem",
                    fontWeight: 700
                  }}>
                    Blood Group: {profileData.bloodGroup}
                  </span>
                )}
              </div>
              <div style={{ color: "var(--ns-text-muted)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
                <span>{user?.email || profileData?.email}</span>
                {profileData?.phoneNumber && (
                  <span> • {profileData.phoneNumber}</span>
                )}
                {profileData?.id && (
                  <span> • Patient ID #{profileData.id}</span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              onClick={() => setShowUploadModal(true)}
              style={{
                background: "#f0f9ff",
                border: "1px solid rgba(2, 132, 199, 0.3)",
                color: "#0284c7",
                padding: "0.65rem 1.15rem",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "0.875rem",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem"
              }}
            >
              <Upload size={16} />
              Upload Blood Report
            </button>

            <button
              onClick={handleOpenCreateHistory}
              style={{
                background: "var(--ns-surface-alt)",
                border: "1px solid var(--ns-border)",
                color: "var(--ns-text-secondary)",
                padding: "0.65rem 1.15rem",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "0.875rem",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem"
              }}
            >
              <Plus size={16} />
              Add Medical Record
            </button>

            {isEditing ? (
              <button
                onClick={() => toggleEdit(false)}
                className="btn btn-outline"
                style={{
                  padding: "0.65rem 1.25rem",
                  borderRadius: "10px",
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}
              >
                <X size={16} />
                Cancel Editing
              </button>
            ) : (
              <button
                onClick={() => toggleEdit(true)}
                style={{
                  background: "linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)",
                  border: "none",
                  color: "#ffffff",
                  padding: "0.65rem 1.25rem",
                  borderRadius: "10px",
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  boxShadow: "0 2px 8px rgba(2, 132, 199, 0.25)"
                }}
              >
                <Edit3 size={16} />
                Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Global Success Banner */}
        {historySuccessMsg && (
          <div style={{
            marginTop: "1.25rem",
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "0.75rem 1rem",
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            fontSize: "0.875rem"
          }}>
            <CheckCircle2 size={18} color="#059669" />
            <span>{historySuccessMsg}</span>
          </div>
        )}
      </div>

      {/* Tab Navigation Bar */}
      <div style={{
        display: "flex",
        gap: "0.5rem",
        background: "var(--ns-surface)",
        padding: "0.5rem",
        borderRadius: "14px",
        border: "1px solid var(--ns-border)",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        overflowX: "auto"
      }}>
        {tabsConfig.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => handleTabChange(t.id)}
              style={{
                padding: "0.65rem 1.25rem",
                borderRadius: "10px",
                border: "none",
                background: isActive ? "#0284c7" : "transparent",
                color: isActive ? "#ffffff" : "#64748b",
                fontWeight: isActive ? 700 : 600,
                fontSize: "0.9rem",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "0.55rem",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease",
                boxShadow: isActive ? "0 2px 8px rgba(2, 132, 199, 0.25)" : "none"
              }}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge && (
                <span style={{
                  background: isActive ? "rgba(255, 255, 255, 0.25)" : "#f1f5f9",
                  color: isActive ? "#ffffff" : "#475569",
                  fontSize: "0.72rem",
                  padding: "0.15rem 0.5rem",
                  borderRadius: "9999px",
                  fontWeight: 800
                }}>
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <ProfileOverviewTab {...p} />
      <ProfileMedicalHistoryTab {...p} />
      <ProfileBloodReportsTab {...p} />
      <ProfileLongitudinalTab {...p} />
      <HistoryRecordModal {...p} />
      <UploadBloodReportModal {...p} />
    </div>
  );
}
