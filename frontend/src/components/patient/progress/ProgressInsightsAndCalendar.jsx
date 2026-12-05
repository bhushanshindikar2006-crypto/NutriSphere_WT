import { Award, Activity, Calendar, CheckCircle2, AlertTriangle, PieChart as PieIcon, ShieldCheck, Check, Clock, Info
} from "lucide-react";
import {
  ResponsiveContainer, Line, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, Legend, CartesianGrid
} from "recharts";
import Card from "../../common/Card";
import EmptyState from "../../common/EmptyState";
const MACRO_COLORS = { protein: "#0284c7", carbs: "#0ea5e9", fat: "#6366f1", fiber: "#10b981" };
const PIE_COLORS = ["#0284c7", "#0ea5e9", "#6366f1"];

export default function ProgressInsightsAndCalendar({
  todayStr, periodPreset, startDate, setStartDate, endDate, setEndDate, analytics, loading, error, refreshing,
  calorieView, setCalorieView, selectedMacro, setSelectedMacro, adherenceTrendView, setAdherenceTrendView,
  hydrationView, setHydrationView, showWeightHistory, setShowWeightHistory, selectedHeatmapDay, setSelectedHeatmapDay,
  weightModalOpen, setWeightModalOpen, editingWeightId, setEditingWeightId, weightForm, setWeightForm, submittingWeight,
  waterModalOpen, setWaterModalOpen, waterForm, setWaterForm, submittingWater, deleteConfirmId, setDeleteConfirmId, deletingWeight,
  handleSelectPreset, loadAnalytics, handleSaveWeight, handleOpenEditWeight, handleDeleteWeight, handleSaveWater,
  calorieTrendData, macroTrendData, hydrationTrendData, activityTrendData, macroPieData, weightTrendData
}) {
  return (
    <>
      {/* 8. TWO-COLUMN GRAPH SECTION 5: ADDITIONAL ANALYTICS */}
      {/* ========================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.25rem", alignItems: "stretch" }}>
        {/* Left: Activity Trends (Metabolic Energy Balance) */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.85rem" }}>
              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <Activity size={17} color="var(--primary)" /> Activity Trends & Energy Expenditure
                </h3>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                  Actual caloric intake compared against estimated Total Daily Energy Expenditure (TDEE).
                </p>
              </div>

              <span style={{ fontSize: "0.72rem", fontWeight: 700, background: "rgba(245, 158, 11, 0.1)", color: "#b45309", padding: "0.25rem 0.55rem", borderRadius: "9999px" }}>
                {analytics?.activitySummary || "Active Calibration"}
              </span>
            </div>

            {activityTrendData.length > 0 ? (
              <div style={{ width: "100%", height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activityTrendData} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                    <defs>
                      <linearGradient id="actIntakeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0284c7" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} unit=" kcal" tickLine={false} />
                    <Tooltip
                      formatter={(val, name) => [
                        `${Math.round(val)} kcal`,
                        name === "intake" ? "Calorie Intake" : name === "tdee" ? "Est. Expenditure (TDEE)" : "Basal Metabolic Rate (BMR)"
                      ]}
                      contentStyle={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.8rem", boxShadow: "0 4px 12px rgba(0,0,0,0.06)" }}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      wrapperStyle={{ fontSize: "11px", paddingBottom: "8px" }}
                      formatter={(value) => (value === "intake" ? "Intake" : value === "tdee" ? "Est. TDEE" : "Basal Rate (BMR)")}
                    />
                    <Area
                      type="monotone"
                      dataKey="intake"
                      name="intake"
                      stroke="#0284c7"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#actIntakeGrad)"
                      dot={{ r: 3, fill: "#0284c7" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="tdee"
                      name="tdee"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="bmr"
                      name="bmr"
                      stroke="#94a3b8"
                      strokeWidth={1.5}
                      strokeDasharray="2 2"
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No Activity Records" description="Daily intake and metabolic metrics will show here." />
            )}
          </div>
          <div style={{ marginTop: "0.5rem", paddingTop: "0.45rem", borderTop: "1px solid #f8fafc", fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Blue: Consumed Food Energy</span>
            <span>Amber Dashed: Estimated TDEE Burn</span>
          </div>
        </Card>

        {/* Right: Calorie Distribution (Doughnut Chart) */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
          <div>
            <div style={{ marginBottom: "0.85rem" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <PieIcon size={17} color="var(--primary)" /> Caloric Energy Distribution
              </h3>
              <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                Percentage of total dietary energy derived from Protein, Carbs, and Fats.
              </p>
            </div>

            {macroPieData.length > 0 ? (
              <div style={{ width: "100%", height: 230, margin: "0.5rem 0" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={macroPieData}
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {macroPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [`${val}% of total calories`, name]}
                      contentStyle={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.8rem" }}
                    />
                    <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: "11px", paddingTop: "6px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ padding: "2.5rem 1rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem" }}>
                No macronutrient calories logged in this period.
              </div>
            )}

            <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", padding: "0.55rem 0.75rem", borderRadius: "6px", fontSize: "0.74rem", color: "var(--ns-text-muted)", lineHeight: 1.4 }}>
              <strong>Clinical Note:</strong> Caloric proportion indicates energy split (Protein 4 kcal/g, Carbs 4 kcal/g, Fat 9 kcal/g), not raw weight grams.
            </div>
          </div>
          <div style={{ marginTop: "0.5rem", paddingTop: "0.45rem", borderTop: "1px solid #f8fafc", fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Balanced macronutrient ratio</span>
            <span>Blue: Protein | Sky: Carbs | Indigo: Fat</span>
          </div>
        </Card>
      </div>

      {/* ========================================================= */}
      {/* 9. NUTRITION GAP ANALYSIS */}
      {/* ========================================================= */}
      {analytics?.gapAnalysis && (
        <Card style={{ padding: "1.4rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <ShieldCheck size={18} color="var(--primary)" />
              <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)", margin: 0 }}>
                Nutrition Gap Analysis
              </h3>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--primary)", background: "rgba(2, 132, 199, 0.1)", padding: "0.15rem 0.55rem", borderRadius: "9999px" }}>
                {analytics.gapAnalysis.periodLabel || "Selected Window"}
              </span>
            </div>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
              Data-grounded observations computed against clinical targets
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: "1rem" }}>
            {/* Column 1: Under-consumed (<85%) */}
            <div style={{ background: "rgba(245, 158, 11, 0.05)", border: "1px solid rgba(245, 158, 11, 0.25)", borderRadius: "8px", padding: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.6rem" }}>
                <AlertTriangle size={15} color="#b45309" />
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#b45309", textTransform: "uppercase" }}>
                  Below Target (&lt;85%)
                </span>
              </div>
              {analytics.gapAnalysis.belowTarget && analytics.gapAnalysis.belowTarget.length > 0 ? (
                <div style={{ display: "grid", gap: "0.65rem" }}>
                  {analytics.gapAnalysis.belowTarget.map((item) => (
                    <div key={item.nutrient} style={{ background: "var(--ns-surface)", border: "1px solid rgba(245, 158, 11, 0.2)", borderRadius: "6px", padding: "0.65rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                        <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>{item.nutrient}</span>
                        <span style={{ fontWeight: 800, fontSize: "0.8rem", color: "#b45309" }}>{item.percentOfTarget}%</span>
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
                        Avg: {item.actualAvg}{item.unit} vs Target: {item.target}{item.unit}
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "#78350f", lineHeight: 1.35 }}>
                        {item.clinicalInsight}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontStyle: "italic", padding: "0.5rem 0" }}>
                  No tracked nutrients under 85% of target.
                </div>
              )}
            </div>

            {/* Column 2: On Target (85-115%) */}
            <div style={{ background: "rgba(16, 185, 129, 0.05)", border: "1px solid rgba(16, 185, 129, 0.25)", borderRadius: "8px", padding: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.6rem" }}>
                <CheckCircle2 size={15} color="#059669" />
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#059669", textTransform: "uppercase" }}>
                  On Target (85–115%)
                </span>
              </div>
              {analytics.gapAnalysis.onTarget && analytics.gapAnalysis.onTarget.length > 0 ? (
                <div style={{ display: "grid", gap: "0.65rem" }}>
                  {analytics.gapAnalysis.onTarget.map((item) => (
                    <div key={item.nutrient} style={{ background: "var(--ns-surface)", border: "1px solid rgba(16, 185, 129, 0.2)", borderRadius: "6px", padding: "0.65rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                        <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>{item.nutrient}</span>
                        <span style={{ fontWeight: 800, fontSize: "0.8rem", color: "#059669" }}>{item.percentOfTarget}%</span>
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
                        Avg: {item.actualAvg}{item.unit} vs Target: {item.target}{item.unit}
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "#065f46", lineHeight: 1.35 }}>
                        {item.clinicalInsight}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontStyle: "italic", padding: "0.5rem 0" }}>
                  Tracking will evaluate optimal fulfillment.
                </div>
              )}
            </div>

            {/* Column 3: Above Target (>115%) */}
            <div style={{ background: "rgba(2, 132, 199, 0.05)", border: "1px solid rgba(2, 132, 199, 0.25)", borderRadius: "8px", padding: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.6rem" }}>
                <Info size={15} color="var(--primary)" />
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--primary, #0284c7)", textTransform: "uppercase" }}>
                  Above Target (&gt;115%)
                </span>
              </div>
              {analytics.gapAnalysis.aboveTarget && analytics.gapAnalysis.aboveTarget.length > 0 ? (
                <div style={{ display: "grid", gap: "0.65rem" }}>
                  {analytics.gapAnalysis.aboveTarget.map((item) => (
                    <div key={item.nutrient} style={{ background: "var(--ns-surface)", border: "1px solid rgba(2, 132, 199, 0.2)", borderRadius: "6px", padding: "0.65rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                        <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>{item.nutrient}</span>
                        <span style={{ fontWeight: 800, fontSize: "0.8rem", color: "var(--primary, #0284c7)" }}>{item.percentOfTarget}%</span>
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
                        Avg: {item.actualAvg}{item.unit} vs Target: {item.target}{item.unit}
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "#075985", lineHeight: 1.35 }}>
                        {item.clinicalInsight}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontStyle: "italic", padding: "0.5rem 0" }}>
                  No tracked nutrients exceeding 115% threshold.
                </div>
              )}
            </div>
          </div>

          <div style={{ marginTop: "0.85rem", paddingTop: "0.65rem", borderTop: "1px solid var(--ns-border-subtle)", fontSize: "0.74rem", color: "var(--text-muted)", fontStyle: "italic" }}>
            * Clinical Disclaimer: Observations are computed strictly from patient-logged meals against clinical targets and do not constitute autonomous medical diagnosis. Discuss with your physician or dietitian before altering prescribed regimens.
          </div>
        </Card>
      )}

      {/* ========================================================= */}
      {/* 10. CONSISTENCY CALENDAR (MONTHLY HEATMAP) */}
      {/* ========================================================= */}
      <Card style={{ padding: "1.4rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
          <div>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Calendar size={18} color="var(--primary)" /> Consistency Calendar
            </h3>
            <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
              Daily tracking compliance heatmap. Click any day to inspect recorded meals, calories and water.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: "1rem" }}>
          {analytics?.adherence?.heatmap?.map((d) => {
            let bg = "#f1f5f9";
            let textCol = "#64748b";
            let border = "1px solid var(--ns-border)";

            if (d.level === "COMPLETED") {
              bg = "rgba(16, 185, 129, 0.18)";
              textCol = "#047857";
              border = "1px solid rgba(16, 185, 129, 0.4)";
            } else if (d.level === "PARTIAL") {
              bg = "rgba(2, 132, 199, 0.15)";
              textCol = "#0369a1";
              border = "1px solid rgba(2, 132, 199, 0.35)";
            } else if (d.level === "LOW") {
              bg = "rgba(245, 158, 11, 0.15)";
              textCol = "#b45309";
              border = "1px solid rgba(245, 158, 11, 0.35)";
            }

            const dayNum = d.date ? d.date.slice(8) : "";
            const isSelected = selectedHeatmapDay?.date === d.date;

            return (
              <button
                key={d.date}
                type="button"
                onClick={() => setSelectedHeatmapDay(d)}
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "6px",
                  background: bg,
                  color: textCol,
                  border: isSelected ? "2px solid var(--primary, #0284c7)" : border,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "transform 0.1s ease"
                }}
                title={`${d.date}: ${d.adherencePercent != null ? `${d.adherencePercent}%` : "No meals"} (${d.eaten}/${d.scheduled})`}
              >
                <span>{dayNum}</span>
              </button>
            );
          })}
        </div>

        {/* Heatmap Legend */}
        <div style={{ display: "flex", alignItems: "center", gap: "1.2rem", fontSize: "0.75rem", color: "var(--text-muted)", flexWrap: "wrap", padding: "0.5rem 0", borderTop: "1px solid var(--ns-border-subtle)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "rgba(16, 185, 129, 0.2)", border: "1px solid rgba(16, 185, 129, 0.4)" }} /> Completed (100%)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "rgba(2, 132, 199, 0.2)", border: "1px solid rgba(2, 132, 199, 0.4)" }} /> Partially Completed (50–99%)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "rgba(245, 158, 11, 0.2)", border: "1px solid rgba(245, 158, 11, 0.4)" }} /> Low Adherence (&lt;50%)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "var(--ns-bg-subtle)", border: "1px solid var(--ns-border)" }} /> Rest / Unlogged
          </span>
        </div>

        {/* Selected Heatmap Day Details Drawer */}
        {selectedHeatmapDay && (
          <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", padding: "0.85rem 1.1rem", borderRadius: "8px", fontSize: "0.82rem", marginTop: "0.75rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
            <div>
              <div style={{ fontWeight: 700, color: "var(--text-main)", marginBottom: "0.2rem" }}>
                Inspection: {selectedHeatmapDay.date}
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: "0.76rem" }}>
                Meals: <strong>{selectedHeatmapDay.eaten}</strong> eaten of {selectedHeatmapDay.scheduled} scheduled ({selectedHeatmapDay.adherencePercent != null ? `${selectedHeatmapDay.adherencePercent}%` : "—"})
                {selectedHeatmapDay.replaced > 0 && ` • ${selectedHeatmapDay.replaced} replaced`}
                {selectedHeatmapDay.skipped > 0 && ` • ${selectedHeatmapDay.skipped} skipped`}
                {selectedHeatmapDay.calories ? ` • Intake: ${Math.round(selectedHeatmapDay.calories)} kcal` : ""}
                {selectedHeatmapDay.waterMl ? ` • Water: ${Math.round(selectedHeatmapDay.waterMl)} ml` : ""}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedHeatmapDay(null)}
              className="btn btn-outline"
              style={{ padding: "0.25rem 0.55rem", fontSize: "0.75rem" }}
            >
              Close
            </button>
          </div>
        )}
      </Card>

      {/* ========================================================= */}
      {/* 11. PROGRESS MILESTONES & CLINICIAN REVIEW INSIGHTS */}
      {/* ========================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.25rem", alignItems: "stretch" }}>
        {/* Left: Progress Milestones */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "380px" }}>
          <div>
            <div style={{ marginBottom: "0.85rem" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Award size={17} color="var(--primary)" /> Progress Milestones
              </h3>
              <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                Meaningful health achievements derived strictly from verified patient telemetry.
              </p>
            </div>

            {analytics?.milestones && analytics.milestones.length > 0 ? (
              <div style={{ display: "grid", gap: "0.65rem" }}>
                {analytics.milestones.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      background: m.achieved ? "rgba(16, 185, 129, 0.05)" : "#f8fafc",
                      border: m.achieved ? "1px solid rgba(16, 185, 129, 0.25)" : "1px solid var(--ns-border)",
                      borderRadius: "8px",
                      padding: "0.75rem 0.95rem",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "0.75rem"
                    }}
                  >
                    <div
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "50%",
                        background: m.achieved ? "rgba(16, 185, 129, 0.15)" : "#e2e8f0",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        marginTop: "0.1rem"
                      }}
                    >
                      {m.achieved ? <Check size={14} color="#059669" /> : <Clock size={14} color="#94a3b8" />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontWeight: 700, fontSize: "0.85rem", color: m.achieved ? "var(--text-main)" : "var(--text-muted)" }}>
                          {m.title}
                        </span>
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: m.achieved ? "#059669" : "var(--text-muted)" }}>
                          {m.achieved ? (m.achievementDate || "Achieved") : "In Progress"}
                        </span>
                      </div>
                      <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                        {m.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: "2rem 1rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem" }}>
                Consistent logging will unlock milestones.
              </div>
            )}
          </div>
          <div style={{ marginTop: "0.5rem", paddingTop: "0.45rem", borderTop: "1px solid #f8fafc", fontSize: "0.75rem", color: "var(--text-muted)" }}>
            Honest milestones without arbitrary point systems
          </div>
        </Card>

        {/* Right: Clinician Review Insights */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "380px" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.85rem" }}>
              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <ShieldCheck size={17} color="var(--primary)" /> Clinician Review Insights
                </h3>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                  Direct observations written by your attending physician or dietitian.
                </p>
              </div>

              <span style={{ fontSize: "0.7rem", fontWeight: 700, background: "rgba(2, 132, 199, 0.1)", color: "var(--primary, #0284c7)", padding: "0.2rem 0.55rem", borderRadius: "9999px" }}>
                Clinician Verified
              </span>
            </div>

            {analytics?.clinicianInsights && analytics.clinicianInsights.length > 0 ? (
              <div style={{ display: "grid", gap: "0.65rem", maxHeight: "250px", overflowY: "auto" }}>
                {analytics.clinicianInsights.map((insight) => (
                  <div key={insight.id || `${insight.planDate}-${insight.reviewerName}`} style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "8px", padding: "0.85rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.84rem", color: "var(--text-main)" }}>
                        {insight.reviewerName}
                        <span style={{ fontSize: "0.74rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.35rem" }}>
                          ({insight.reviewerRole})
                        </span>
                      </span>
                      <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                        {insight.planDate ? `Plan: ${insight.planDate}` : ""}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-main)", lineHeight: 1.4, background: "var(--ns-surface)", padding: "0.55rem 0.75rem", borderRadius: "6px", border: "1px solid var(--ns-border-subtle)" }}>
                      "{insight.clinicalNotes}"
                    </div>
                    {insight.reviewedAt && (
                      <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", marginTop: "0.3rem", textAlign: "right" }}>
                        Reviewed on {insight.reviewedAt}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: "2.5rem 1rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem", background: "var(--ns-surface-alt)", borderRadius: "8px" }}>
                <p style={{ margin: "0 0 0.35rem 0", fontWeight: 600 }}>No clinician notes recorded yet for this period.</p>
                <p style={{ margin: 0, fontSize: "0.76rem" }}>
                  Remarks added by your doctor or dietitian during daily plan reviews will appear here.
                </p>
              </div>
            )}
          </div>
          <div style={{ marginTop: "0.5rem", paddingTop: "0.45rem", borderTop: "1px solid #f8fafc", fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Authoritative clinician records</span>
            <span>Distinguished from AI-generated outputs</span>
          </div>
        </Card>
      </div>
    </>
  );
}
