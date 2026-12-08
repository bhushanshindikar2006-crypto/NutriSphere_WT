import { useState, useEffect, useCallback, useContext } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ShieldAlert, FileText, Activity, CheckCircle2, Upload } from "lucide-react";
import api from "../../services/api";
import { AuthContext } from "../../context/AuthContext";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import ErrorState from "../../components/common/ErrorState";
import ConditionsTab from "../../components/patient/healthRecords/ConditionsTab";
import MedicalHistoryTab from "../../components/patient/healthRecords/MedicalHistoryTab";
import LabReportsTab from "../../components/patient/healthRecords/LabReportsTab";
import UnifiedHealthAssessmentPanel from "../../components/clinical/UnifiedHealthAssessmentPanel";

const TABS = ["analysis", "conditions", "history", "reports"];

export default function HealthRecords() {
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "conditions";
  const activeTab = TABS.includes(initialTab) ? initialTab : "conditions";

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [profile, setProfile] = useState(null);
  const [reports, setReports] = useState([]);
  const [longitudinal, setLongitudinal] = useState(null);
  const [medicalHistory, setMedicalHistory] = useState([]);
  const [conditionsList, setConditionsList] = useState([]);
  const [myConditions, setMyConditions] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCondition, setSelectedCondition] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [profRes, repRes, condRes, myCondRes, histRes, longRes] = await Promise.allSettled([
        api.get("/patients/profile"),
        api.get("/medical/laboratory/my"),
        api.get("/medical/conditions"),
        api.get("/medical/conditions/my"),
        api.get("/medical/history/my"),
        api.get("/medical/laboratory/my/longitudinal")
      ]);

      if (profRes.status === "fulfilled") setProfile(profRes.value.data?.data || profRes.value.data || null);
      if (repRes.status === "fulfilled") {
        const reps = repRes.value.data?.data || repRes.value.data || [];
        setReports(Array.isArray(reps) ? reps : []);
      }
      if (condRes.status === "fulfilled") {
        const conds = condRes.value.data?.data || condRes.value.data || [];
        setConditionsList(Array.isArray(conds) ? conds : []);
      }
      if (myCondRes.status === "fulfilled") {
        const mc = myCondRes.value.data?.data || myCondRes.value.data || [];
        setMyConditions(Array.isArray(mc) ? mc : []);
      }
      if (histRes.status === "fulfilled") {
        const hist = histRes.value.data?.data || histRes.value.data || [];
        setMedicalHistory(Array.isArray(hist) ? hist : []);
      }
      if (longRes.status === "fulfilled") {
        setLongitudinal(longRes.value.data?.data || longRes.value.data || null);
      }

      if (
        profRes.status === "rejected" &&
        repRes.status === "rejected" &&
        condRes.status === "rejected"
      ) {
        setLoadError("Unable to retrieve your clinical health records. Please check your connection and try again.");
      }
    } catch (err) {
      console.error("Failed to load health records", err);
      setLoadError("Unable to retrieve your clinical health records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div style={{ maxWidth: "1180px", margin: "0 auto", paddingBottom: "3rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem" }}>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--text-main)", letterSpacing: "-0.02em", margin: 0 }}>
              {t("patient.healthRecordsTitle")}
            </h1>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, background: "rgba(2,132,199,0.1)", color: "var(--primary)", padding: "0.2rem 0.65rem", borderRadius: "9999px" }}>
              Clinical Telemetry
            </span>
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", margin: 0 }}>
            {t("patient.healthRecordsSubtitle")}
          </p>
        </div>

        {activeTab === "reports" && (
          <button type="button" onClick={() => setShowUploadModal(true)} className="btn btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
            <Upload size={16} /> {t("patient.uploadReport")}
          </button>
        )}
      </div>

      {uploadSuccess && (
        <div style={{ background: "#ecfdf5", border: "1px solid #10b981", padding: "0.85rem 1.25rem", borderRadius: "10px", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.6rem", color: "#065f46" }}>
          <CheckCircle2 size={18} />
          <span style={{ fontWeight: 600 }}>{uploadSuccess}</span>
        </div>
      )}

      <div style={{ display: "flex", gap: "0.75rem", borderBottom: "1px solid var(--border-color)", marginBottom: "1.5rem", overflowX: "auto" }}>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: "analysis" })}
          style={{
            background: "transparent", border: "none", padding: "0.75rem 1.15rem", cursor: "pointer", fontWeight: 700, fontSize: "0.92rem",
            color: activeTab === "analysis" ? "var(--primary)" : "var(--text-muted)",
            borderBottom: activeTab === "analysis" ? "2px solid var(--primary)" : "2px solid transparent",
            display: "flex", alignItems: "center", gap: "0.45rem"
          }}
        >
          <Activity size={16} /> Health Analysis
        </button>

        <button
          type="button"
          onClick={() => setSearchParams({ tab: "conditions" })}
          style={{
            background: "transparent", border: "none", padding: "0.75rem 1.15rem", cursor: "pointer", fontWeight: 700, fontSize: "0.92rem",
            color: activeTab === "conditions" ? "var(--primary)" : "var(--text-muted)",
            borderBottom: activeTab === "conditions" ? "2px solid var(--primary)" : "2px solid transparent",
            display: "flex", alignItems: "center", gap: "0.45rem"
          }}
        >
          <ShieldAlert size={16} /> Medical Conditions ({conditionsList.length})
        </button>

        <button
          type="button"
          onClick={() => setSearchParams({ tab: "history" })}
          style={{
            background: "transparent", border: "none", padding: "0.75rem 1.15rem", cursor: "pointer", fontWeight: 700, fontSize: "0.92rem",
            color: activeTab === "history" ? "var(--primary)" : "var(--text-muted)",
            borderBottom: activeTab === "history" ? "2px solid var(--primary)" : "2px solid transparent",
            display: "flex", alignItems: "center", gap: "0.45rem"
          }}
        >
          <Activity size={16} /> Medical History
        </button>

        <button
          type="button"
          onClick={() => setSearchParams({ tab: "reports" })}
          style={{
            background: "transparent", border: "none", padding: "0.75rem 1.15rem", cursor: "pointer", fontWeight: 700, fontSize: "0.92rem",
            color: activeTab === "reports" ? "var(--primary)" : "var(--text-muted)",
            borderBottom: activeTab === "reports" ? "2px solid var(--primary)" : "2px solid transparent",
            display: "flex", alignItems: "center", gap: "0.45rem"
          }}
        >
          <FileText size={16} /> Lab Reports ({reports.length})
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton count={4} />
      ) : loadError ? (
        <ErrorState title="Unable to Load Health Records" message={loadError} onRetry={fetchData} />
      ) : (
        <>
          {activeTab === "analysis" && <UnifiedHealthAssessmentPanel />}
          {activeTab === "conditions" && (
            <ConditionsTab
              profile={profile}
              conditionsList={conditionsList}
              myConditions={myConditions}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              selectedCondition={selectedCondition}
              setSelectedCondition={setSelectedCondition}
            />
          )}
          {activeTab === "history" && <MedicalHistoryTab profile={profile} medicalHistory={medicalHistory} />}
          {activeTab === "reports" && (
            <LabReportsTab
              patientUserId={user?.id || profile?.userId || profile?.user?.id || ""}
              reports={reports}
              longitudinal={longitudinal}
              showUploadModal={showUploadModal}
              setShowUploadModal={setShowUploadModal}
              onRefresh={fetchData}
              setUploadSuccess={setUploadSuccess}
            />
          )}
        </>
      )}
    </div>
  );
}
