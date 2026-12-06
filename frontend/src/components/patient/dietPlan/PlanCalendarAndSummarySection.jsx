import { 
  ChevronLeft, 
  ChevronRight
} from "lucide-react";

import Card from "../../common/Card";
import LoadingSkeleton from "../../common/LoadingSkeleton";

export default function PlanCalendarAndSummarySection({ handlePrevMonth, handleNextMonth, handleJumpToToday, calendarGrid, targetCalories, targetProtein, targetCarbs, targetFat, targetFiber, plannedNutrition, actualNutrition, setSelectedDate, viewYear, viewMonth, dateMeals, loadingMonth, MONTH_NAMES, WEEKDAY_NAMES }) {
  return (
    <>
      {/* Two-Column Aligned Row: Calendar (Left) | Daily Nutrition Summary (Right) */}
      <div className="calendar-nutrition-row">
        
        {/* ============================================================== */}
        {/* LEFT PANEL: MONTHLY INTERACTIVE CALENDAR GRID */}
        {/* ============================================================== */}
        <Card style={{ padding: "1.15rem 1.25rem", background: "var(--ns-surface)", height: "100%", display: "flex", flexDirection: "column" }}>
          {/* Month Header Navigation */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
              {MONTH_NAMES[viewMonth - 1]} {viewYear}
            </h2>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <button
                onClick={handleJumpToToday}
                className="btn btn-outline"
                style={{ padding: "0.25rem 0.65rem", fontSize: "0.78rem", fontWeight: 600 }}
              >
                Today
              </button>
              <button
                onClick={handlePrevMonth}
                className="btn btn-outline"
                style={{ padding: "0.35rem", display: "inline-flex" }}
                aria-label="Previous Month"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={handleNextMonth}
                className="btn btn-outline"
                style={{ padding: "0.35rem", display: "inline-flex" }}
                aria-label="Next Month"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Weekday Labels (Mon - Sun) */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.25rem", marginBottom: "0.35rem", textAlign: "center" }}>
            {WEEKDAY_NAMES.map(w => (
              <div key={w} style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                {w}
              </div>
            ))}
          </div>

          {/* Monthly Days Grid */}
          {loadingMonth ? (
            <div style={{ padding: "2rem 0" }}>
              <LoadingSkeleton count={5} />
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.2rem 0.25rem" }}>
              {calendarGrid.map(cell => {
                if (cell.isPadding) {
                  return (
                    <div 
                      key={cell.key} 
                      style={{ height: "38px" }} 
                    />
                  );
                }

                const isSelected = cell.isSelected;
                const isToday = cell.isToday;

                return (
                  <div
                    key={cell.key}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      height: "38px"
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedDate(cell.dateStr)}
                      className="calendar-date-btn"
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "50%",
                        border: isSelected 
                          ? "2px solid var(--primary)" 
                          : "2px solid transparent",
                        background: isSelected 
                          ? "rgba(2, 132, 199, 0.12)" 
                          : "transparent",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        color: isSelected ? "var(--primary)" : isToday ? "var(--text-main)" : "#334155",
                        fontWeight: isSelected || isToday ? 700 : 500,
                        fontSize: "0.85rem",
                        transition: "all 0.15s ease",
                        padding: 0
                      }}
                    >
                      {cell.dayNumber}
                    </button>
                    {isToday ? (
                      <span 
                        style={{
                          width: "4px",
                          height: "4px",
                          borderRadius: "50%",
                          background: "#10b981",
                          marginTop: "2px"
                        }} 
                      />
                    ) : (
                      <span style={{ width: "4px", height: "4px", marginTop: "2px", visibility: "hidden" }} />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* ============================================================== */}
        {/* RIGHT PANEL: DAILY NUTRITION SUMMARY */}
        {/* ============================================================== */}
        <Card style={{ padding: "1.15rem 1.25rem", background: "var(--ns-surface)", height: "100%", display: "flex", flexDirection: "column" }}>
          <div style={{ marginBottom: "0.65rem" }}>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
              Daily Nutrition Summary
            </h4>
          </div>

          {/* Nutrition Comparison Table */}
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
              <thead>
                <tr style={{ background: "var(--ns-surface-alt)", color: "var(--text-muted)", borderBottom: "1px solid var(--border-color)", textAlign: "left" }}>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Nutrient</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Daily Target</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Planned Total</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Actual Intake</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700, minWidth: "120px" }}>Actual vs Target</th>
                </tr>
              </thead>
              <tbody>
                {/* Calories */}
                <tr style={{ borderBottom: "1px solid var(--ns-border-subtle)" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Calories</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetCalories != null ? `${Math.round(targetCalories)} kcal` : "Not set"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length > 0 ? `${plannedNutrition.calories} kcal` : "—"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{actualNutrition.calories} kcal</td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    {targetCalories ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${Math.min(100, Math.round((actualNutrition.calories / targetCalories) * 100))}%`, background: "var(--primary)" }} />
                        </div>
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                          {Math.round((actualNutrition.calories / targetCalories) * 100)}%
                        </span>
                      </div>
                    ) : <span style={{ color: "var(--text-muted)" }}>—</span>}
                  </td>
                </tr>

                {/* Protein */}
                <tr style={{ borderBottom: "1px solid var(--ns-border-subtle)" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Protein</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetProtein != null ? `${targetProtein}g` : "Not set"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length > 0 ? `${plannedNutrition.protein}g` : "—"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{actualNutrition.protein}g</td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    {targetProtein ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${Math.min(100, Math.round((actualNutrition.protein / targetProtein) * 100))}%`, background: "var(--primary)" }} />
                        </div>
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                          {Math.round((actualNutrition.protein / targetProtein) * 100)}%
                        </span>
                      </div>
                    ) : <span style={{ color: "var(--text-muted)" }}>—</span>}
                  </td>
                </tr>

                {/* Carbs */}
                <tr style={{ borderBottom: "1px solid var(--ns-border-subtle)" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Carbohydrates</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetCarbs != null ? `${targetCarbs}g` : "Not set"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length > 0 ? `${plannedNutrition.carbs}g` : "—"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{actualNutrition.carbs}g</td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    {targetCarbs ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${Math.min(100, Math.round((actualNutrition.carbs / targetCarbs) * 100))}%`, background: "var(--primary)" }} />
                        </div>
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                          {Math.round((actualNutrition.carbs / targetCarbs) * 100)}%
                        </span>
                      </div>
                    ) : <span style={{ color: "var(--text-muted)" }}>—</span>}
                  </td>
                </tr>

                {/* Fats */}
                <tr style={{ borderBottom: "1px solid var(--ns-border-subtle)" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Fats</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetFat != null ? `${targetFat}g` : "Not set"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length > 0 ? `${plannedNutrition.fat}g` : "—"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{actualNutrition.fat}g</td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    {targetFat ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${Math.min(100, Math.round((actualNutrition.fat / targetFat) * 100))}%`, background: "var(--primary)" }} />
                        </div>
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                          {Math.round((actualNutrition.fat / targetFat) * 100)}%
                        </span>
                      </div>
                    ) : <span style={{ color: "var(--text-muted)" }}>—</span>}
                  </td>
                </tr>

                {/* Fibre */}
                <tr>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Fibre</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetFiber != null ? `${targetFiber}g` : "Not set"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length > 0 ? `${plannedNutrition.fiber}g` : "—"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{actualNutrition.fiber}g</td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    {targetFiber ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${Math.min(100, Math.round((actualNutrition.fiber / targetFiber) * 100))}%`, background: "var(--primary)" }} />
                        </div>
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                          {Math.round((actualNutrition.fiber / targetFiber) * 100)}%
                        </span>
                      </div>
                    ) : <span style={{ color: "var(--text-muted)" }}>—</span>}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
