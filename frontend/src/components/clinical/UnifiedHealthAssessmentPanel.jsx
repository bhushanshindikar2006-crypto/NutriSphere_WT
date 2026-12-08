import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Activity, AlertTriangle, CheckCircle2, ClipboardList, Flame, RefreshCw, ShieldAlert, Stethoscope, Utensils
} from "lucide-react";
import assessmentService from "../../services/assessmentService";
import StatusBadge from "../common/StatusBadge";

export default function UnifiedHealthAssessmentPanel({ patientUserId = null, profileLink = "/patient/profile", compact = false }) {
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadAssessment = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = patientUserId
        ? await assessmentService.getPatientUnifiedAssessment(patientUserId)
        : await assessmentService.getMyUnifiedAssessment();
      setAssessment(data || null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load Unified Patient Health Analysis.");
    } finally {
      setLoading(false);
    }
  }, [patientUserId]);

  useEffect(() => {
    loadAssessment();
  }, [loadAssessment]);

  const handleRegenerate = async () => {
    setRefreshing(true);
    setError("");
    try {
      const data = patientUserId
        ? await assessmentService.generatePatientUnifiedAssessment(patientUserId)
        : await assessmentService.generateMyUnifiedAssessment();
      setAssessment(data || null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to refresh unified assessment.");
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="ns-card" style={{ padding: "1.25rem", fontSize: "0.88rem", color: "var(--ns-text-muted)" }}>
        Loading Unified 3-Source Health Analysis...
      </div>
    );
  }

  if (error && !assessment) {
    return (
      <div className="ns-card" style={{ padding: "1.15rem", borderColor: "#fecaca", background: "#fef2f2", color: "#991b1b" }}>
        <strong>Unified Health Analysis Unavailable:</strong> {error}
      </div>
    );
  }

  if (!assessment) return null;

  const missingCritical = assessment.missingCriticalFields || [];
  const conflicts = assessment.conflictAlerts || [];
  const findings = assessment.relevantLaboratoryFindings || [];
  const reqs = assessment.nutritionalRequirements || {};
  const trends = assessment.longitudinalLabTrends || [];

  return (
    <div className="ns-card" style={{ display: "grid", gap: "1rem", borderColor: "var(--ns-border)" }} data-testid="unified-health-assessment-panel">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <Stethoscope size={19} color="var(--primary, #0284c7)" />
            <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 800 }}>
              Unified Patient Health Analysis (Profile + Blood Labs + Lifestyle)
            </h3>
            <StatusBadge status={assessment.assessmentStatus || "COMPLETE"} size="sm" />
          </div>
          {assessment.assessedAt && (
            <p className="text-muted" style={{ margin: "0.2rem 0 0 0", fontSize: "0.78rem" }}>
              Assessed: {new Date(assessment.assessedAt).toLocaleString()} • Confirmed Reports: {assessment.confirmedReportCount || 0}
              {assessment.unconfirmedReportCount > 0 ? ` • Pending Confirmation: ${assessment.unconfirmedReportCount}` : ""}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleRegenerate}
          disabled={refreshing}
          className="btn btn-outline btn-sm"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing..." : "Refresh Analysis"}
        </button>
      </div>

      {/* Incomplete Critical Profile Gate Banner */}
      {(!assessment.profileComplete || missingCritical.length > 0) && (
        <div role="alert" style={{ background: "#fffbeb", border: "1px solid #f59e0b", borderRadius: "10px", padding: "0.85rem 1rem", color: "#92400e", display: "grid", gap: "0.35rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
            <strong style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
              <AlertTriangle size={16} /> Profile Incomplete — Required Before Diet Plan Generation
            </strong>
            {!patientUserId && profileLink && (
              <Link to={profileLink} className="btn btn-primary btn-sm">Complete My Profile</Link>
            )}
          </div>
          <div style={{ fontSize: "0.84rem" }}>
            Missing critical fields: <strong>{missingCritical.join(", ")}</strong>
          </div>
        </div>
      )}

      {/* Unconfirmed Reports Warning */}
      {assessment.unconfirmedReportsWarning && (
        <div style={{ background: "#fefce8", border: "1px solid #fde047", borderRadius: "8px", padding: "0.7rem 0.9rem", fontSize: "0.82rem", color: "#854d0e" }}>
          <strong>Lab Confirmation Notice:</strong> {assessment.unconfirmedReportsWarning}
        </div>
      )}

      {/* Clinical Safety & Diet Conflict Alerts */}
      {conflicts.length > 0 && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "10px", padding: "0.85rem 1rem", color: "#991b1b" }}>
          <div style={{ fontWeight: 700, fontSize: "0.86rem", display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.35rem" }}>
            <ShieldAlert size={16} /> Detected Condition & Dietary Conflict Alerts
          </div>
          <ul style={{ margin: 0, paddingLeft: "1.15rem", fontSize: "0.82rem", display: "grid", gap: "0.2rem" }}>
            {conflicts.map((c, idx) => <li key={idx}>{c}</li>)}
          </ul>
        </div>
      )}

      {/* Summary Paragraph */}
      {assessment.patientHealthSummary && (
        <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "10px", padding: "0.85rem 1rem", fontSize: "0.86rem", lineHeight: 1.55, color: "var(--ns-text)" }}>
          {assessment.patientHealthSummary}
        </div>
      )}

      {/* Nutritional Requirements + Transparency */}
      {reqs && reqs.caloriesTarget && (
        <div style={{ background: "rgba(2, 132, 199, 0.05)", border: "1px solid rgba(2, 132, 199, 0.25)", borderRadius: "10px", padding: "0.9rem 1rem", display: "grid", gap: "0.6rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <strong style={{ fontSize: "0.9rem", display: "inline-flex", alignItems: "center", gap: "0.4rem", color: "var(--primary, #0284c7)" }}>
              <Flame size={16} /> Calculated Daily Clinical Targets
            </strong>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--ns-text-muted)" }}>
              {reqs.formulaUsed || "Mifflin-St Jeor + ICMR-NIN 2020"}
              {reqs.adjustedByClinician ? " • Clinician Adjusted" : ""}
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: "0.5rem" }}>
            {[
              { label: "Calories", val: `${Math.round(reqs.caloriesTarget)} kcal` },
              { label: "Protein", val: `${Math.round(reqs.proteinGTarget || 0)} g` },
              { label: "Carbs", val: `${Math.round(reqs.carbsGTarget || 0)} g` },
              { label: "Fat", val: `${Math.round(reqs.fatGTarget || 0)} g` },
              { label: "Fiber", val: `${Math.round(reqs.fiberGTarget || 0)} g` },
              { label: "Water", val: `${Math.round(reqs.waterMlTarget || 2500)} mL` },
              ...(reqs.sodiumMgTarget ? [{ label: "Sodium Limit", val: `≤${Math.round(reqs.sodiumMgTarget)} mg` }] : []),
            ].map((m) => (
              <div key={m.label} style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", padding: "0.55rem 0.65rem" }}>
                <div style={{ fontSize: "0.7rem", color: "var(--ns-text-muted)", fontWeight: 600 }}>{m.label}</div>
                <div style={{ fontSize: "0.95rem", fontWeight: 800, color: "var(--ns-text)" }}>{m.val}</div>
              </div>
            ))}
          </div>

          {reqs.inputSummary && !compact && (
            <div style={{ fontSize: "0.77rem", color: "var(--ns-text-muted)" }}>
              <strong>Inputs Used:</strong> {reqs.inputSummary}
            </div>
          )}
          {Array.isArray(reqs.clinicianModifications) && reqs.clinicianModifications.length > 0 && (
            <div style={{ fontSize: "0.77rem", color: "#0369a1" }}>
              <strong>Clinical Adjustments:</strong> {reqs.clinicianModifications.join(" • ")}
            </div>
          )}
        </div>
      )}

      {!compact && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.9rem" }}>
          <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "10px", padding: "0.85rem" }}>
            <div style={{ fontWeight: 700, fontSize: "0.84rem", marginBottom: "0.45rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <ClipboardList size={15} color="var(--primary)" /> Confirmed Conditions &amp; Restrictions
            </div>
            <div style={{ fontSize: "0.8rem", display: "grid", gap: "0.3rem" }}>
              <div><strong>Conditions:</strong> {(assessment.confirmedMedicalConditions || []).join(", ") || "None documented"}</div>
              <div><strong>Allergies:</strong> {(assessment.knownAllergies || []).join(", ") || "None documented"}</div>
              <div><strong>Restrictions:</strong> {(assessment.dietaryRestrictions || []).join(", ") || "Standard clinical diet"}</div>
              <div><strong>Concerns:</strong> {(assessment.potentialNutritionalConcerns || []).join("; ") || "No flagged nutrient deficiency"}</div>
            </div>
          </div>

          <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "10px", padding: "0.85rem" }}>
            <div style={{ fontWeight: 700, fontSize: "0.84rem", marginBottom: "0.45rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <Utensils size={15} color="#059669" /> Recommended &amp; Caution Food Categories
            </div>
            <div style={{ fontSize: "0.8rem", display: "grid", gap: "0.35rem" }}>
              <div>
                <strong style={{ color: "#059669" }}>Recommended:</strong>{" "}
                {(assessment.recommendedFoodCategories || []).join("; ") || "Balanced ICMR-NIN whole foods"}
              </div>
              <div>
                <strong style={{ color: "#dc2626" }}>Caution / Limit:</strong>{" "}
                {(assessment.foodCategoriesRequiringCaution || []).join("; ") || "Processed ultra-refined sugar and excess sodium"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Laboratory Findings & Trends */}
      {!compact && findings.length > 0 && (
        <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "10px", padding: "0.85rem", overflowX: "auto" }}>
          <div style={{ fontWeight: 700, fontSize: "0.84rem", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <Activity size={15} color="var(--primary)" /> Confirmed Laboratory Biomarkers ({findings.length})
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--ns-border)", textAlign: "left", color: "var(--ns-text-muted)" }}>
                <th style={{ padding: "0.35rem 0.5rem" }}>Parameter</th>
                <th style={{ padding: "0.35rem 0.5rem" }}>Value</th>
                <th style={{ padding: "0.35rem 0.5rem" }}>Reference Range</th>
                <th style={{ padding: "0.35rem 0.5rem" }}>Status</th>
                <th style={{ padding: "0.35rem 0.5rem" }}>Confirmed</th>
              </tr>
            </thead>
            <tbody>
              {findings.slice(0, 12).map((f, idx) => (
                <tr key={idx} style={{ borderBottom: "1px solid var(--ns-border-subtle)" }}>
                  <td style={{ padding: "0.35rem 0.5rem", fontWeight: 600 }}>{f.parameterName}</td>
                  <td style={{ padding: "0.35rem 0.5rem", fontWeight: 700 }}>{f.value} {f.unit || ""}</td>
                  <td style={{ padding: "0.35rem 0.5rem", color: "var(--ns-text-muted)" }}>{f.normalRange || "—"}</td>
                  <td style={{ padding: "0.35rem 0.5rem" }}>{f.interpretation || f.status || "—"}</td>
                  <td style={{ padding: "0.35rem 0.5rem" }}>
                    {f.confirmed ? <CheckCircle2 size={14} color="#059669" /> : "Pending"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {trends.length > 0 && (
            <div style={{ marginTop: "0.55rem", fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>
              <strong>Longitudinal Trends:</strong>{" "}
              {trends.map((t) => `${t.parameterName}: ${t.previousValue ?? "?"} → ${t.latestValue ?? "?"} (${t.changeStatus})`).join(" | ")}
            </div>
          )}
        </div>
      )}

      {/* Clinician Review Checklist & Gaps */}
      {((assessment.itemsRequiringClinicianReview || []).length > 0 || (assessment.missingClinicalInformation || []).length > 0) && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.75rem", fontSize: "0.8rem" }}>
          {(assessment.itemsRequiringClinicianReview || []).length > 0 && (
            <div style={{ background: "rgba(245, 158, 11, 0.08)", border: "1px solid rgba(245, 158, 11, 0.3)", borderRadius: "8px", padding: "0.7rem 0.85rem" }}>
              <strong style={{ color: "#b45309" }}>Items Requiring Clinician Review:</strong>
              <ul style={{ margin: "0.3rem 0 0 0", paddingLeft: "1.1rem" }}>
                {assessment.itemsRequiringClinicianReview.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </div>
          )}
          {(assessment.missingClinicalInformation || []).length > 0 && (
            <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "8px", padding: "0.7rem 0.85rem" }}>
              <strong>Clinical Information Gaps:</strong>
              <ul style={{ margin: "0.3rem 0 0 0", paddingLeft: "1.1rem", color: "var(--ns-text-muted)" }}>
                {assessment.missingClinicalInformation.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
