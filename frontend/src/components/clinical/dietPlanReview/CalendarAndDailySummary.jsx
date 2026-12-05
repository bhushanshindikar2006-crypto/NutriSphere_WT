import { ChevronLeft, ChevronRight, ClipboardCheck, CheckCircle2, AlertCircle, XCircle, Clock, History, Save } from "lucide-react";
import Card from "../../common/Card";
import { MONTH_NAMES, WEEKDAY_NAMES, formatDateDisplay, formatReviewDateTime, formatClinicianDisplay } from "../../../utils/dietPlanFormatters";

export default function CalendarAndDailySummary({
  viewMonth,
  viewYear,
  todayStr,
  selectedDate,
  setSelectedDate,
  effectivePatientId,
  calendarGrid,
  dailyTotals,
  activePlan,
  nutritionReqs,
  dailyReview,
  clinicalNotesInput,
  setClinicalNotesInput,
  submittingDailyReview,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
  onApproveDay,
  onRequestChangesDay,
  onRejectDay,
  onSaveNotes,
  onOpenDailyHistory,
}) {
  const targetCalories = activePlan?.targetCalories || nutritionReqs?.caloriesTarget || 2000;
  const targetProtein = activePlan?.targetProteinG || nutritionReqs?.proteinGTarget || 65;
  const targetCarbs = activePlan?.targetCarbsG || nutritionReqs?.carbsGTarget || 250;
  const targetFat = activePlan?.targetFatG || nutritionReqs?.fatGTarget || 55;
  const targetFiber = activePlan?.targetFiberG || nutritionReqs?.fiberGTarget || 30;

  const summaryRows = [
    { name: "Calories", target: Math.round(targetCalories), actual: dailyTotals.calories, unit: " kcal" },
    { name: "Protein", target: targetProtein, actual: dailyTotals.protein, unit: "g" },
    { name: "Carbohydrates", target: targetCarbs, actual: dailyTotals.carbs, unit: "g" },
    { name: "Fats", target: targetFat, actual: dailyTotals.fat, unit: "g" },
    { name: "Fibre", target: targetFiber, actual: dailyTotals.fiber, unit: "g" },
  ];

  return (
    <>
      <div className="calendar-nutrition-row">
        <Card style={{ padding: "1.15rem 1.25rem", background: "var(--ns-surface)", height: "100%", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
              {MONTH_NAMES[viewMonth - 1]} {viewYear}
            </h2>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <button onClick={() => setSelectedDate(todayStr)} className="btn btn-outline" style={{ padding: "0.25rem 0.65rem", fontSize: "0.78rem", fontWeight: 600 }}>
                Today
              </button>
              <button onClick={onPrevMonth} className="btn btn-outline" style={{ padding: "0.35rem", display: "inline-flex" }} aria-label="Previous month">
                <ChevronLeft size={16} />
              </button>
              <button onClick={onNextMonth} className="btn btn-outline" style={{ padding: "0.35rem", display: "inline-flex" }} aria-label="Next month">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.25rem", marginBottom: "0.35rem", textAlign: "center" }}>
            {WEEKDAY_NAMES.map((w) => (
              <div key={w} style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                {w}
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.2rem 0.25rem" }}>
            {calendarGrid.map((cell) => {
              if (cell.isPadding) return <div key={cell.key} style={{ height: "38px" }} />;
              return (
                <div key={cell.key} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "38px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(cell.dateStr);
                      if (effectivePatientId) onSelectDate(effectivePatientId, cell.dateStr);
                    }}
                    className="calendar-date-btn"
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "50%",
                      border: cell.isSelected ? "2px solid var(--primary)" : "2px solid transparent",
                      background: cell.isSelected ? "rgba(2, 132, 199, 0.12)" : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      color: cell.isSelected ? "var(--primary)" : cell.isToday ? "var(--text-main)" : "#334155",
                      fontWeight: cell.isSelected || cell.isToday ? 700 : 500,
                      fontSize: "0.85rem",
                      padding: 0,
                    }}
                  >
                    {cell.dayNumber}
                  </button>
                  <span style={{ width: "4px", height: "4px", borderRadius: "50%", background: "#10b981", marginTop: "2px", visibility: cell.isToday ? "visible" : "hidden" }} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card style={{ padding: "1.15rem 1.25rem", background: "var(--ns-surface)", height: "100%", display: "flex", flexDirection: "column" }}>
          <div style={{ marginBottom: "0.65rem" }}>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>Daily Nutrition Summary</h4>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
              <thead>
                <tr style={{ background: "var(--ns-surface-alt)", color: "var(--text-muted)", borderBottom: "1px solid var(--border-color)", textAlign: "left" }}>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Nutrient</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Daily Target</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Planned Total</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Variance</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700, minWidth: "120px" }}>Target Alignment</th>
                </tr>
              </thead>
              <tbody>
                {summaryRows.map((row) => {
                  const diff = Math.round((row.actual - row.target) * 10) / 10;
                  const pct = row.target > 0 ? Math.round((row.actual / row.target) * 100) : 0;
                  return (
                    <tr key={row.name} style={{ borderBottom: "1px solid var(--ns-border-subtle)" }}>
                      <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>{row.name}</td>
                      <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{row.target}{row.unit}</td>
                      <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{row.actual}{row.unit}</td>
                      <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{diff > 0 ? `+${diff}` : `${diff}`}{row.unit}</td>
                      <td style={{ padding: "0.55rem 0.75rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                          <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${Math.min(100, pct)}%`, background: "var(--primary)" }} />
                          </div>
                          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card style={{ padding: "1.25rem 1.5rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", borderRadius: "12px", marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginBottom: "0.85rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.35rem" }}>
              <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <ClipboardCheck size={20} color="var(--primary)" /> Daily Clinical Review
              </h3>
              <span style={{ fontSize: "0.88rem", color: "var(--text-muted)", fontWeight: 500 }}>• {formatDateDisplay(selectedDate)}</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", fontSize: "0.82rem", marginTop: "0.35rem" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.3rem",
                  padding: "0.25rem 0.65rem",
                  borderRadius: "9999px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: dailyReview?.status === "APPROVED" ? "#ecfdf5" : dailyReview?.status === "CHANGES_REQUESTED" ? "#fffbeb" : dailyReview?.status === "REJECTED" ? "#fef2f2" : "#f1f5f9",
                  color: dailyReview?.status === "APPROVED" ? "#059669" : dailyReview?.status === "CHANGES_REQUESTED" ? "#d97706" : dailyReview?.status === "REJECTED" ? "#dc2626" : "#64748b",
                  border: `1px solid ${dailyReview?.status === "APPROVED" ? "#a7f3d0" : dailyReview?.status === "CHANGES_REQUESTED" ? "#fde68a" : dailyReview?.status === "REJECTED" ? "#fecaca" : "#cbd5e1"}`,
                }}
              >
                {dailyReview?.status === "APPROVED" && <CheckCircle2 size={13} />}
                {dailyReview?.status === "CHANGES_REQUESTED" && <AlertCircle size={13} />}
                {dailyReview?.status === "REJECTED" && <XCircle size={13} />}
                {(!dailyReview?.status || dailyReview?.status === "PENDING") && <Clock size={13} />}
                {dailyReview?.status === "APPROVED" ? "Approved" : dailyReview?.status === "CHANGES_REQUESTED" ? "Changes Requested" : dailyReview?.status === "REJECTED" ? "Rejected" : "Pending Review"}
              </span>

              {dailyReview?.reviewerName && (
                <span style={{ color: "var(--text-muted)" }}>
                  <strong>By:</strong> {formatClinicianDisplay(dailyReview.reviewerName, dailyReview.reviewerRole)}
                  {dailyReview.reviewedAt ? ` • ${formatReviewDateTime(dailyReview.reviewedAt)}` : ""}
                </span>
              )}

              {dailyReview?.history && dailyReview.history.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenDailyHistory}
                  style={{ background: "transparent", border: "none", color: "var(--primary)", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.25rem", padding: 0 }}
                >
                  <History size={12} /> Decision Trail ({dailyReview.history.length})
                </button>
              )}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="button" onClick={onApproveDay} disabled={submittingDailyReview} className="btn btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem", padding: "0.45rem 0.85rem", background: "#059669", borderColor: "#059669" }}>
              <CheckCircle2 size={15} /> Approve Day&apos;s Meals
            </button>
            <button type="button" onClick={onRequestChangesDay} disabled={submittingDailyReview} className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem", padding: "0.45rem 0.85rem", color: "#d97706", borderColor: "#d97706" }}>
              <AlertCircle size={15} /> Request Changes
            </button>
            <button type="button" onClick={onRejectDay} disabled={submittingDailyReview} className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem", padding: "0.45rem 0.85rem", color: "#dc2626", borderColor: "#dc2626" }}>
              <XCircle size={15} /> Reject
            </button>
            <button type="button" onClick={onSaveNotes} disabled={submittingDailyReview} className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem", padding: "0.45rem 0.85rem" }}>
              <Save size={15} /> Save Notes
            </button>
          </div>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "0.35rem" }}>
            Clinical Notes for Today
          </label>
          <textarea
            rows={3}
            value={clinicalNotesInput}
            onChange={(e) => setClinicalNotesInput(e.target.value)}
            placeholder="Enter clinical instructions, dietary precautions, food substitutions, or nutritional advice..."
            style={{ width: "100%", padding: "0.65rem 0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)", fontSize: "0.85rem", lineHeight: 1.5, resize: "vertical", fontFamily: "inherit", boxSizing: "border-box" }}
          />
        </div>
      </Card>
    </>
  );
}
