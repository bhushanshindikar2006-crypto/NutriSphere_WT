import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Sparkles, CheckCircle2, AlertTriangle, ShieldCheck, ShoppingCart, FileDown, Printer, RefreshCw, Activity } from "lucide-react";
import api from "../../services/api";
import usePatientDietPlan from "../../hooks/usePatientDietPlan";
import PlanStatusAndReviewSection from "../../components/patient/dietPlan/PlanStatusAndReviewSection";
import PlanCalendarAndSummarySection from "../../components/patient/dietPlan/PlanCalendarAndSummarySection";
import PlanDailyMealsSection from "../../components/patient/dietPlan/PlanDailyMealsSection";
import DietPlanActionModals from "../../components/patient/dietPlan/DietPlanActionModals";
import DietPlanClinicalModals from "../../components/patient/dietPlan/DietPlanClinicalModals";
import GroceryListModal from "../../components/patient/dietPlan/GroceryListModal";
import PlanValidationReportCard from "../../components/nutrition/PlanValidationReportCard";
import UnifiedHealthAssessmentPanel from "../../components/clinical/UnifiedHealthAssessmentPanel";

export default function DietPlan() {
  const { t } = useTranslation();
  const dp = usePatientDietPlan();
  const [groceryOpen, setGroceryOpen] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [showAssessment, setShowAssessment] = useState(false);
  const {
    selectedDate, todayStr, setGenStartDate, setGenModalOpen, generatingAi,
    isDietitian, isAdmin, activePlan, setApprovalModalOpen,
    successBanner, pageError, setPageError, handleResumeGeneration, resumingGeneration
  } = dp;
  const canAccessApprovedOutputs = Boolean(
    activePlan?.id && (activePlan.status === "APPROVED" || isDietitian || isAdmin)
  );

  const handleExportPdf = async () => {
    if (!canAccessApprovedOutputs) return;
    setExportingPdf(true);
    try {
      const res = await api.get(`/nutrition/diet-plans/${activePlan.id}/export-pdf`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nutrisphere-diet-plan-${activePlan.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setPageError?.(err.response?.data?.message || "PDF export requires an approved plan.");
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", paddingBottom: "3rem" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.25rem" }}>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--text-main)", letterSpacing: "-0.02em", margin: 0 }}>
              {t("patient.nutritionPlanTitle")}
            </h1>
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", margin: 0 }}>
            {t("patient.nutritionPlanSubtitle")}
          </p>
        </div>

        {/* Primary Action Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          {activePlan?.id && (
            <>
              <button
                type="button"
                className="btn btn-outline"
                disabled={!canAccessApprovedOutputs}
                title={!canAccessApprovedOutputs ? "Grocery list unlocks after dietitian approval" : ""}
                onClick={() => canAccessApprovedOutputs && setGroceryOpen(true)}
                style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
              >
                <ShoppingCart size={15} /> {t("patient.groceryList")}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={exportingPdf || !canAccessApprovedOutputs}
                title={!canAccessApprovedOutputs ? "PDF export unlocks after dietitian approval" : ""}
                onClick={handleExportPdf}
                style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
              >
                <FileDown size={15} /> {exportingPdf ? "Exporting PDF..." : t("patient.downloadPdf")}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={!canAccessApprovedOutputs}
                title={!canAccessApprovedOutputs ? "Printable view unlocks after dietitian approval" : ""}
                onClick={() => canAccessApprovedOutputs && window.print()}
                style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
              >
                <Printer size={15} /> {t("patient.printView")}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowAssessment((v) => !v)}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
          >
            <Activity size={15} /> {showAssessment ? "Hide Health Analysis" : "View Health Analysis"}
          </button>

          <button
            onClick={() => {
              setGenStartDate(selectedDate || todayStr);
              setGenModalOpen(true);
            }}
            disabled={generatingAi}
            className="btn btn-primary"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
          >
            <Sparkles size={16} />
            {generatingAi ? t("patient.generatingPlan") : t("patient.generatePlan")}
          </button>

          {(isDietitian || isAdmin) &&
            activePlan &&
            ["PENDING_REVIEW", "UNDER_REVIEW", "SUBMITTED"].includes(activePlan.status) && (
            <button
              onClick={() => setApprovalModalOpen(true)}
              className="btn"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "#10b981",
                color: "#ffffff"
              }}
            >
              <ShieldCheck size={16} />
              Review & Approve Plan
            </button>
          )}
        </div>
      </div>

      {/* Success & Error Banners */}
      {successBanner && (
        <div style={{
          background: "rgba(16, 185, 129, 0.1)",
          border: "1px solid rgba(16, 185, 129, 0.25)",
          color: "#065f46",
          padding: "0.85rem 1.25rem",
          borderRadius: "var(--radius-md)",
          marginBottom: "1.25rem",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          fontSize: "0.9rem",
          fontWeight: 600
        }}>
          <CheckCircle2 size={18} color="#10b981" />
          <span>{successBanner}</span>
        </div>
      )}

      {pageError && (
        <div style={{
          background: "rgba(239, 68, 68, 0.1)",
          border: "1px solid rgba(239, 68, 68, 0.25)",
          color: "#991b1b",
          padding: "0.85rem 1.25rem",
          borderRadius: "var(--radius-md)",
          marginBottom: "1.25rem",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          fontSize: "0.9rem",
          fontWeight: 600
        }}>
          <AlertTriangle size={18} color="#ef4444" />
          <span>{pageError}</span>
        </div>
      )}

      {showAssessment && (
        <div style={{ marginBottom: "1.25rem" }}>
          <UnifiedHealthAssessmentPanel compact={true} />
        </div>
      )}

      {activePlan && activePlan.status && activePlan.status !== "APPROVED" && (
        <div
          data-testid="pending-approval-preview-banner"
          style={{
            background: "rgba(14, 165, 233, 0.08)",
            border: "1px solid rgba(14, 165, 233, 0.28)",
            color: "#0369a1",
            padding: "0.85rem 1.15rem",
            borderRadius: "var(--radius-md)",
            marginBottom: "1.1rem",
            fontSize: "0.86rem",
            fontWeight: 600,
          }}
        >
          Pending Clinical Approval ({activePlan.status}) — Preview Only: Your full {activePlan.totalDays || 30}-day meals are ready to inspect below. Meal tracking, grocery list, and PDF export unlock once your Dietitian/Doctor approves the plan.
        </div>
      )}

      {activePlan?.batchStatus && activePlan.batchStatus !== "COMPLETED" && (
        <div
          data-testid="ai-batch-progress-banner"
          style={{
            background: ["FAILED", "VALIDATION_FAILED"].includes(activePlan.batchStatus) ? "#fef2f2" : "#fffbeb",
            border: `1px solid ${["FAILED", "VALIDATION_FAILED"].includes(activePlan.batchStatus) ? "#fecaca" : "#fde68a"}`,
            color: ["FAILED", "VALIDATION_FAILED"].includes(activePlan.batchStatus) ? "#991b1b" : "#92400e",
            padding: "0.9rem 1.15rem",
            borderRadius: "var(--radius-md)",
            marginBottom: "1.1rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
            fontSize: "0.85rem",
          }}
        >
          <div>
            <strong>
              30-Day Generation Status: {activePlan.batchStatus} ({activePlan.daysGenerated || 0} / {activePlan.totalDays || 30} days generated
              {activePlan.currentBatch ? ` • Batch ${activePlan.currentBatch}` : ""})
            </strong>
            {activePlan.lastGenerationError && (
              <div style={{ marginTop: "0.2rem", fontSize: "0.8rem" }}>{activePlan.lastGenerationError}</div>
            )}
          </div>
          {["PARTIALLY_GENERATED", "FAILED", "VALIDATION_FAILED"].includes(activePlan.batchStatus) && (
            <button
              type="button"
              onClick={() => handleResumeGeneration(activePlan.id)}
              disabled={resumingGeneration}
              className="btn btn-primary btn-sm"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
            >
              <RefreshCw size={14} className={resumingGeneration ? "animate-spin" : ""} />
              {resumingGeneration ? "Resuming..." : "Resume Missing Dates"}
            </button>
          )}
        </div>
      )}

      <PlanStatusAndReviewSection {...dp} />
      {(activePlan?.validationReport || activePlan?.generationSource) && (
        <div style={{ marginBottom: "1.25rem" }}>
          <PlanValidationReportCard
            reportJson={activePlan.validationReport}
            generationSource={activePlan.generationSource}
          />
        </div>
      )}
      <PlanCalendarAndSummarySection {...dp} />
      <PlanDailyMealsSection {...dp} />
      <DietPlanActionModals {...dp} />
      <DietPlanClinicalModals {...dp} />
      <GroceryListModal planId={activePlan?.id} open={groceryOpen} onClose={() => setGroceryOpen(false)} />
    </div>
  );
}
