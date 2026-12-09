import { ShieldCheck, Clock, Activity, AlertTriangle, XCircle } from "lucide-react";
import Card from "../../common/Card";
import PlanValidationReportCard, { GenerationSourceBadge } from "../../nutrition/PlanValidationReportCard";

export default function PlanStatusAndTargetsCard({ activePlan, planVersions, nutritionReqs, onSwitchVersion }) {
  const status = activePlan?.status || "PENDING_REVIEW";
  const isApproved = status === "APPROVED";
  const isChangesReq = status === "CHANGES_REQUESTED";
  const isRejected = status === "REJECTED";
  const isPending = status === "PENDING_REVIEW" || status === "SUBMITTED";
  const isUnderReview = status === "UNDER_REVIEW";

  const targetCalories = activePlan?.targetCalories ?? nutritionReqs?.caloriesTarget ?? nutritionReqs?.targetCalories ?? null;
  const targetProtein = activePlan?.targetProteinG ?? nutritionReqs?.proteinGTarget ?? nutritionReqs?.proteinG ?? null;
  const targetCarbs = activePlan?.targetCarbsG ?? nutritionReqs?.carbsGTarget ?? nutritionReqs?.carbsG ?? null;
  const targetFat = activePlan?.targetFatG ?? nutritionReqs?.fatGTarget ?? nutritionReqs?.fatG ?? null;
  const targetFiber = activePlan?.targetFiberG ?? nutritionReqs?.fiberGTarget ?? nutritionReqs?.fiberG ?? null;
  const targetWaterMl = activePlan?.targetWaterMl ?? nutritionReqs?.waterMlTarget ?? nutritionReqs?.waterMl ?? null;

  const targetCards = [
    { label: "Target Calories", val: targetCalories != null ? Math.round(targetCalories) : "—", unit: targetCalories != null ? "kcal" : "" },
    { label: "Protein", val: targetProtein != null ? Math.round(targetProtein) : "—", unit: targetProtein != null ? "g" : "" },
    { label: "Carbohydrates", val: targetCarbs != null ? Math.round(targetCarbs) : "—", unit: targetCarbs != null ? "g" : "" },
    { label: "Fats", val: targetFat != null ? Math.round(targetFat) : "—", unit: targetFat != null ? "g" : "" },
    { label: "Fibre", val: targetFiber != null ? Math.round(targetFiber) : "—", unit: targetFiber != null ? "g" : "" },
    { label: "Water", val: targetWaterMl != null ? Math.round((targetWaterMl / 1000) * 10) / 10 : "—", unit: targetWaterMl != null ? "L" : "" },
    { label: "Iron", val: nutritionReqs?.iron ?? "—", unit: nutritionReqs?.iron != null ? "mg" : "" },
    { label: "Calcium", val: nutritionReqs?.calcium ?? "—", unit: nutritionReqs?.calcium != null ? "mg" : "" },
    { label: "Vitamin B12", val: nutritionReqs?.vitaminB12 ?? "—", unit: nutritionReqs?.vitaminB12 != null ? "mcg" : "" },
    { label: "Vitamin D", val: nutritionReqs?.vitaminD ?? "—", unit: nutritionReqs?.vitaminD != null ? "mcg" : "" },
    { label: "Zinc", val: nutritionReqs?.zinc ?? "—", unit: nutritionReqs?.zinc != null ? "mg" : "" },
    { label: "Sodium Limit", val: nutritionReqs?.sodium != null ? `≤ ${nutritionReqs.sodium}` : "—", unit: nutritionReqs?.sodium != null ? "mg" : "" },
  ];

  return (
    <>
      <Card
        style={{
          padding: "1.25rem 1.5rem",
          background: "var(--ns-surface)",
          border: isApproved ? "1.5px solid #86efac" : isChangesReq ? "1.5px solid #fed7aa" : isRejected ? "1.5px solid #fecaca" : "1.5px solid #bfdbfe",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.35rem", flexWrap: "wrap" }}>
              <span
                style={{
                  background: isApproved ? "#dcfce7" : isChangesReq ? "#ffedd5" : isRejected ? "#fee2e2" : "#e0f2fe",
                  color: isApproved ? "#15803d" : isChangesReq ? "#c2410c" : isRejected ? "#b91c1c" : "#0369a1",
                  padding: "0.25rem 0.65rem",
                  borderRadius: "8px",
                  fontSize: "0.8rem",
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                }}
              >
                {isApproved && <ShieldCheck size={14} />}
                {isPending && <Clock size={14} />}
                {isUnderReview && <Activity size={14} />}
                {isChangesReq && <AlertTriangle size={14} />}
                {isRejected && <XCircle size={14} />}
                STATUS: {status.replace(/_/g, " ")}
              </span>

              {planVersions.length > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 600 }}>Plan Version:</span>
                  <select
                    value={activePlan?.id || ""}
                    onChange={(e) => onSwitchVersion(e.target.value)}
                    style={{ padding: "0.2rem 0.6rem", borderRadius: "6px", border: "1px solid var(--border-color)", fontSize: "0.8rem", fontWeight: 700, background: "var(--ns-surface)" }}
                  >
                    {planVersions.map((v) => (
                      <option key={v.id} value={v.id}>
                        Version {v.version} — {v.status} ({v.createdAt ? new Date(v.createdAt).toLocaleDateString() : ""})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <h3 style={{ margin: "0.4rem 0 0.2rem 0", fontSize: "1.2rem", fontWeight: 800, color: "var(--text-main)" }}>
              {activePlan?.title || "30-Day Personalized Indian Diet Plan"}
            </h3>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", fontSize: "0.82rem", color: "var(--text-muted)" }}>
              <span>Plan ID #{activePlan?.id} • Version {activePlan?.version || 1}</span>
              <GenerationSourceBadge source={activePlan?.generationSource} model={activePlan?.generationModel} />
            </div>
          </div>

          {(() => {
            const docApprovedOnly = isApproved && activePlan?.doctorReviewStatus === "APPROVED" && !activePlan?.dietitianReviewStatus;
            const dietApprovedOnly = isApproved && activePlan?.dietitianReviewStatus === "APPROVED" && !activePlan?.doctorReviewStatus;
            const showDoctorCard = !dietApprovedOnly;
            const showDietitianCard = !docApprovedOnly;
            const cols = showDoctorCard && showDietitianCard ? "1fr 1fr" : "1fr";
            return (
              <div style={{ display: "grid", gridTemplateColumns: cols, gap: "1rem", minWidth: showDoctorCard && showDietitianCard ? "320px" : "240px" }}>
                {showDoctorCard && (
                  <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "10px", padding: "0.75rem 1rem", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Doctor Review</span>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: activePlan?.doctorReviewStatus === "APPROVED" ? "#15803d" : activePlan?.doctorReviewStatus === "CHANGES_REQUESTED" ? "#c2410c" : "#64748b" }}>
                        {activePlan?.doctorReviewStatus || "Pending"}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-main)", fontWeight: 500 }}>
                      {activePlan?.doctorNotes ? <span style={{ fontStyle: "italic" }}>"{activePlan.doctorNotes.slice(0, 90)}..."</span> : <span style={{ color: "var(--text-muted)" }}>Awaiting physician review</span>}
                    </div>
                  </div>
                )}

                {showDietitianCard && (
                  <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "10px", padding: "0.75rem 1rem", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Dietitian Review</span>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: activePlan?.dietitianReviewStatus === "APPROVED" ? "#15803d" : activePlan?.dietitianReviewStatus === "CHANGES_REQUESTED" ? "#c2410c" : "#64748b" }}>
                        {activePlan?.dietitianReviewStatus || "Pending"}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-main)", fontWeight: 500 }}>
                      {activePlan?.dietitianNotes ? <span style={{ fontStyle: "italic" }}>"{activePlan.dietitianNotes.slice(0, 90)}..."</span> : <span style={{ color: "var(--text-muted)" }}>Awaiting dietitian review</span>}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        <PlanValidationReportCard report={activePlan?.validationReport} generationSource={activePlan?.generationSource} />

        {(activePlan?.reviewComments || activePlan?.notes) && (
          <div
            style={{
              marginTop: "1rem",
              padding: "0.85rem 1rem",
              background: isApproved ? "#f0fdf4" : isChangesReq ? "#fff7ed" : isRejected ? "#fef2f2" : "#f8fafc",
              borderRadius: "8px",
              borderLeft: `4px solid ${isApproved ? "#10b981" : isChangesReq ? "#f97316" : isRejected ? "#ef4444" : "#0284c7"}`,
              fontSize: "0.85rem",
              color: "var(--text-main)",
            }}
          >
            <strong>Clinician Comments &amp; Prescription Instructions:</strong>
            <p style={{ margin: "0.25rem 0 0 0", lineHeight: 1.5 }}>{activePlan?.reviewComments || activePlan?.notes}</p>
            {activePlan?.approvedByName && (
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.4rem" }}>
                Signed by: <strong>{activePlan.approvedByName}</strong> ({activePlan.approvedByRole || "Clinician"}) on {activePlan.approvedAt ? new Date(activePlan.approvedAt).toLocaleString() : ""}
              </div>
            )}
          </div>
        )}
      </Card>

      <Card style={{ padding: "1rem 1.25rem", background: "var(--ns-surface)" }}>
        <div className="nutritional-targets-grid">
          {targetCards.map((c) => (
            <div
              key={c.label}
              style={{
                textAlign: "center",
                padding: "0.75rem 0.5rem",
                background: "var(--ns-surface-alt)",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                minHeight: "72px",
              }}
            >
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>
                {c.label}
              </div>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
                {c.val} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>{c.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
