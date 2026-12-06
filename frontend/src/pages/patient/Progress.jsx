import { useSearchParams } from "react-router-dom";
import { TrendingUp, ClipboardList, Scale, AlertCircle } from "lucide-react";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import ErrorState from "../../components/common/ErrorState";
import usePatientProgress from "../../hooks/usePatientProgress";
import ProgressHeaderAndKpis from "../../components/patient/progress/ProgressHeaderAndKpis";
import ProgressNutritionAndAdherence from "../../components/patient/progress/ProgressNutritionAndAdherence";
import ProgressBodyAndAnalysis from "../../components/patient/progress/ProgressBodyAndAnalysis";
import ProgressInsightsAndCalendar from "../../components/patient/progress/ProgressInsightsAndCalendar";
import ProgressModals from "../../components/patient/progress/ProgressModals";
import DailyReportTab from "../../components/patient/progress/DailyReportTab";
import PlannedVsActualTab from "../../components/patient/progress/PlannedVsActualTab";

const PROGRESS_TABS = [
  { id: "overview", label: "Overview & Trends", icon: TrendingUp },
  { id: "daily", label: "Daily Intake Report", icon: ClipboardList },
  { id: "planned-vs-actual", label: "Planned vs Actual", icon: Scale }
];

export default function Progress() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "overview";
  const activeTab = PROGRESS_TABS.some((t) => t.id === initialTab) ? initialTab : "overview";

  const progress = usePatientProgress();

  if (activeTab === "overview" && progress.loading && !progress.analytics) {
    return (
      <div style={{ maxWidth: "1240px", margin: "0 auto", padding: "1.5rem 0", display: "grid", gap: "1.5rem" }}>
        <div>
          <div style={{ height: "32px", width: "240px", background: "#e2e8f0", borderRadius: "8px", marginBottom: "0.5rem" }} />
          <div style={{ height: "18px", width: "380px", background: "var(--ns-bg-subtle)", borderRadius: "6px" }} />
        </div>
        <LoadingSkeleton count={6} />
      </div>
    );
  }

  if (activeTab === "overview" && progress.error && !progress.analytics) {
    return (
      <div style={{ maxWidth: "1240px", margin: "1.5rem auto" }}>
        <ErrorState title="Unable to Load Progress Telemetry" message={progress.error} onRetry={() => progress.loadAnalytics()} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "1240px", margin: "0 auto", display: "grid", gap: "1.5rem", paddingBottom: "4rem" }}>
      {progress.actionError && (
        <div role="alert" style={{ background: "#fef2f2", border: "1.5px solid #fecaca", color: "#991b1b", padding: "0.85rem 1.15rem", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.6rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
            <AlertCircle size={18} color="#dc2626" />
            <span style={{ fontSize: "0.86rem", fontWeight: 600 }}>{progress.actionError}</span>
          </div>
          <button type="button" onClick={() => progress.setActionError("")} style={{ background: "none", border: "none", color: "#991b1b", cursor: "pointer", fontWeight: 700 }}>Dismiss</button>
        </div>
      )}
      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.75rem" }}>
        {PROGRESS_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSearchParams({ tab: t.id })}
              style={{
                display: "inline-flex", alignItems: "center", gap: "0.45rem",
                padding: "0.6rem 1rem", borderRadius: "10px", fontWeight: 700, fontSize: "0.86rem", cursor: "pointer",
                border: active ? "1.5px solid #0284c7" : "1px solid var(--ns-border)",
                background: active ? "#e0f2fe" : "#fff",
                color: active ? "#0369a1" : "#475569"
              }}
            >
              <Icon size={16} /> {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === "overview" && (
        <>
          <ProgressHeaderAndKpis {...progress} />
          <ProgressNutritionAndAdherence {...progress} />
          <ProgressBodyAndAnalysis {...progress} />
          <ProgressInsightsAndCalendar {...progress} />
          <ProgressModals {...progress} />
        </>
      )}

      {activeTab === "daily" && <DailyReportTab />}
      {activeTab === "planned-vs-actual" && <PlannedVsActualTab />}
    </div>
  );
}
