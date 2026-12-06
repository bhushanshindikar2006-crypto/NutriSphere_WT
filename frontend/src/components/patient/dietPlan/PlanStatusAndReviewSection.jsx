import { 
  CheckCircle2,
  Clock,
  XCircle,
  History,
  ClipboardCheck,
  FileText,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from "lucide-react";

import Card from "../../common/Card";

export default function PlanStatusAndReviewSection({ targetCalories, targetProtein, targetCarbs, targetFat, targetFiber, targetWaterMl, selectedDate, nutritionReqs, dailyReview, showDailyHistory, setShowDailyHistory, formatReviewDateTime, formatDateDisplay, formatClinicianDisplay }) {
  return (
    <>
      {/* Daily Clinical Review Section */}
      <Card style={{ 
        padding: "1.1rem 1.25rem", 
        background: "var(--ns-surface)", 
        border: "1px solid var(--border-color)",
        borderRadius: "10px",
        marginBottom: "1.5rem"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
          <div style={{ flex: 1, minWidth: "280px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.35rem" }}>
              <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <ClipboardCheck size={18} color="var(--primary)" /> Daily Clinical Review
              </h3>
              <span style={{ fontSize: "0.82rem", color: "var(--text-muted)", fontWeight: 500 }}>
                • {formatDateDisplay(selectedDate)}
              </span>
            </div>
            
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", fontSize: "0.82rem", marginTop: "0.5rem" }}>
              {/* Approval Status Badge */}
              {dailyReview?.status === "APPROVED" && (
                <span style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  padding: "0.25rem 0.65rem",
                  borderRadius: "9999px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: "#ecfdf5",
                  color: "#059669",
                  border: "1px solid #a7f3d0"
                }}>
                  <CheckCircle2 size={13} /> Approved
                </span>
              )}

              {dailyReview?.status === "CHANGES_REQUESTED" && (
                <span style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  padding: "0.25rem 0.65rem",
                  borderRadius: "9999px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: "#fffbeb",
                  color: "#d97706",
                  border: "1px solid #fde68a"
                }}>
                  <AlertCircle size={13} /> Changes Requested
                </span>
              )}

              {dailyReview?.status === "REJECTED" && (
                <span style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  padding: "0.25rem 0.65rem",
                  borderRadius: "9999px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: "#fef2f2",
                  color: "#dc2626",
                  border: "1px solid #fecaca"
                }}>
                  <XCircle size={13} /> Rejected
                </span>
              )}

              {(!dailyReview?.status || dailyReview?.status === "PENDING") && (
                <span style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  padding: "0.25rem 0.65rem",
                  borderRadius: "9999px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: "var(--ns-bg-subtle)",
                  color: "var(--ns-text-muted)",
                  border: "1px solid var(--ns-border)"
                }}>
                  <Clock size={13} /> Pending Review
                </span>
              )}

              {/* Reviewer Information & Dynamic Status Behavior */}
              {dailyReview?.status === "APPROVED" ? (
                <>
                  <span style={{ color: "var(--text-muted)" }}>
                    <strong>Approved by:</strong>{" "}
                    <span style={{ color: "var(--text-main)", fontWeight: 600 }}>
                      {formatClinicianDisplay(dailyReview.reviewerName, dailyReview.reviewerRole) || "Assigned Clinician"}
                    </span>
                  </span>
                  {dailyReview.reviewedAt && (
                    <>
                      <span style={{ color: "var(--border-color)" }}>•</span>
                      <span style={{ color: "var(--text-muted)" }}>
                        <strong>Approval Date & Time:</strong> {formatReviewDateTime(dailyReview.reviewedAt)}
                      </span>
                    </>
                  )}
                </>
              ) : dailyReview?.status === "CHANGES_REQUESTED" ? (
                <>
                  <span style={{ color: "var(--text-muted)" }}>
                    <strong>Changes requested by:</strong>{" "}
                    <span style={{ color: "var(--text-main)", fontWeight: 600 }}>
                      {formatClinicianDisplay(dailyReview.reviewerName, dailyReview.reviewerRole) || "Assigned Clinician"}
                    </span>
                  </span>
                  {dailyReview.reviewedAt && (
                    <>
                      <span style={{ color: "var(--border-color)" }}>•</span>
                      <span style={{ color: "var(--text-muted)" }}>
                        <strong>Requested on:</strong> {formatReviewDateTime(dailyReview.reviewedAt)}
                      </span>
                    </>
                  )}
                </>
              ) : dailyReview?.status === "REJECTED" ? (
                <>
                  <span style={{ color: "var(--text-muted)" }}>
                    <strong>Rejected by:</strong>{" "}
                    <span style={{ color: "var(--text-main)", fontWeight: 600 }}>
                      {formatClinicianDisplay(dailyReview.reviewerName, dailyReview.reviewerRole) || "Assigned Clinician"}
                    </span>
                  </span>
                  {dailyReview.reviewedAt && (
                    <>
                      <span style={{ color: "var(--border-color)" }}>•</span>
                      <span style={{ color: "var(--text-muted)" }}>
                        <strong>Decision Date:</strong> {formatReviewDateTime(dailyReview.reviewedAt)}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>
                  Awaiting clinician review
                </span>
              )}
            </div>
          </div>

          {/* Toggle Multi-Clinician Review Trail Button if reviews exist */}
          {dailyReview?.history && dailyReview.history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDailyHistory(prev => !prev)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontSize: "0.78rem",
                fontWeight: 600,
                color: "var(--primary)",
                background: "transparent",
                border: "1px solid var(--border-color)",
                borderRadius: "6px",
                padding: "0.3rem 0.6rem",
                cursor: "pointer"
              }}
            >
              <History size={13} />
              <span>Review History ({dailyReview.history.length})</span>
              {showDailyHistory ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          )}
        </div>

        {/* Clinical Notes for Selected Date */}
        <div style={{ marginTop: "0.85rem", paddingTop: "0.75rem", borderTop: "1px solid var(--ns-border-subtle)" }}>
          <div style={{ 
            fontSize: "0.82rem", 
            fontWeight: 700, 
            color: dailyReview?.status === "CHANGES_REQUESTED" ? "#b45309" : dailyReview?.status === "REJECTED" ? "#b91c1c" : "var(--text-main)", 
            marginBottom: "0.35rem", 
            display: "flex", 
            alignItems: "center", 
            gap: "0.35rem" 
          }}>
            {dailyReview?.status === "CHANGES_REQUESTED" ? (
              <>
                <AlertCircle size={14} color="#d97706" /> Clinician Change Instructions:
              </>
            ) : dailyReview?.status === "REJECTED" ? (
              <>
                <XCircle size={14} color="#dc2626" /> Rejection Reason & Feedback:
              </>
            ) : (
              <>
                <FileText size={14} color="var(--primary)" /> Clinical Notes for Today:
              </>
            )}
          </div>

          {dailyReview?.clinicalNotes && dailyReview.clinicalNotes.trim() ? (
            <div style={{
              background: dailyReview?.status === "CHANGES_REQUESTED" ? "#fffbeb" : dailyReview?.status === "REJECTED" ? "#fef2f2" : "rgba(2, 132, 199, 0.04)",
              border: `1px solid ${dailyReview?.status === "CHANGES_REQUESTED" ? "#fde68a" : dailyReview?.status === "REJECTED" ? "#fecaca" : "rgba(2, 132, 199, 0.2)"}`,
              padding: "0.65rem 0.85rem",
              borderRadius: "6px",
              fontSize: "0.84rem",
              color: "var(--ns-text)",
              lineHeight: 1.5,
              whiteSpace: "pre-line"
            }}>
              {dailyReview.clinicalNotes}
            </div>
          ) : (
            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontStyle: "italic" }}>
              No clinical notes recorded for this date.
            </div>
          )}
        </div>

        {/* Collapsible Multi-Clinician Review Trail */}
        {showDailyHistory && dailyReview?.history && dailyReview.history.length > 0 && (
          <div style={{
            marginTop: "0.85rem",
            paddingTop: "0.75rem",
            borderTop: "1px dashed var(--border-color)",
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem"
          }}>
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.03em" }}>
              Multi-Clinician Review Trail
            </div>
            {dailyReview.history.map((hist, idx) => (
              <div 
                key={hist.id || idx}
                style={{
                  padding: "0.6rem 0.75rem",
                  borderRadius: "6px",
                  background: "var(--ns-surface-alt)",
                  border: "1px solid var(--ns-border)",
                  fontSize: "0.8rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.25rem"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 600, color: "var(--text-main)" }}>
                      {formatClinicianDisplay(hist.reviewerName, hist.reviewerRole)}
                    </span>
                    <span style={{
                      fontSize: "0.7rem",
                      padding: "0.15rem 0.45rem",
                      borderRadius: "9999px",
                      fontWeight: 700,
                      background: hist.status === "APPROVED" ? "#ecfdf5" : hist.status === "CHANGES_REQUESTED" ? "#fffbeb" : hist.status === "REJECTED" ? "#fef2f2" : "#f1f5f9",
                      color: hist.status === "APPROVED" ? "#059669" : hist.status === "CHANGES_REQUESTED" ? "#d97706" : hist.status === "REJECTED" ? "#dc2626" : "#64748b"
                    }}>
                      {hist.action || hist.status}
                    </span>
                  </div>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.74rem" }}>
                    {formatReviewDateTime(hist.createdAt)}
                  </span>
                </div>
                {hist.clinicalNotes && (
                  <div style={{ color: "var(--ns-text-secondary)", fontStyle: "italic", fontSize: "0.78rem", marginTop: "0.15rem" }}>
                    "{hist.clinicalNotes}"
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Daily Nutritional Targets Summary (6x2 Grid on Desktop) */}
      <Card style={{ marginBottom: "1.5rem", padding: "1rem 1.25rem", background: "var(--ns-surface)" }}>
        <div className="nutritional-targets-grid">
          {/* Row 1 - 1. Target Calories (kcal) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Target Calories</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {targetCalories != null ? <>{Math.round(targetCalories)} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>kcal</span></> : "—"}
            </div>
          </div>

          {/* Row 1 - 2. Protein (g) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Protein</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {targetProtein != null ? <>{Math.round(targetProtein)} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>g</span></> : "—"}
            </div>
          </div>

          {/* Row 1 - 3. Carbohydrates (g) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Carbohydrates</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {targetCarbs != null ? <>{Math.round(targetCarbs)} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>g</span></> : "—"}
            </div>
          </div>

          {/* Row 1 - 4. Fats (g) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Fats</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {targetFat != null ? <>{Math.round(targetFat)} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>g</span></> : "—"}
            </div>
          </div>

          {/* Row 1 - 5. Fibre (g) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Fibre</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {targetFiber != null ? <>{Math.round(targetFiber)} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>g</span></> : "—"}
            </div>
          </div>

          {/* Row 1 - 6. Water (L) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Water</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {targetWaterMl != null ? <>{Math.round(targetWaterMl / 1000 * 10) / 10} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>L</span></> : "—"}
            </div>
          </div>

          {/* Row 2 - 7. Iron (mg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Iron</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.iron != null ? <>{nutritionReqs.iron} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mg</span></> : "—"}
            </div>
          </div>

          {/* Row 2 - 8. Calcium (mg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Calcium</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.calcium != null ? <>{nutritionReqs.calcium} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mg</span></> : "—"}
            </div>
          </div>

          {/* Row 2 - 9. Vitamin B12 (mcg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Vitamin B12</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.vitaminB12 != null ? <>{nutritionReqs.vitaminB12} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mcg</span></> : "—"}
            </div>
          </div>

          {/* Row 2 - 10. Vitamin D (mcg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Vitamin D</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.vitaminD != null ? <>{nutritionReqs.vitaminD} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mcg</span></> : "—"}
            </div>
          </div>

          {/* Row 2 - 11. Zinc (mg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Zinc</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.zinc != null ? <>{nutritionReqs.zinc} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mg</span></> : "—"}
            </div>
          </div>

          {/* Row 2 - 12. Sodium Limit (mg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Sodium Limit</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.sodium != null ? <>≤ {nutritionReqs.sodium} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mg</span></> : "—"}
            </div>
          </div>
        </div>
      </Card>
    </>
  );
}
