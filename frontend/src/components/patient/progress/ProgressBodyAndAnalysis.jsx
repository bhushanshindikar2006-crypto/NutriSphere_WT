import {
  Scale, Droplet, Plus, Edit2, Trash2, Target, Sparkles, ChevronDown, ChevronUp
} from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, Legend, CartesianGrid
} from "recharts";
import Card from "../../common/Card";
import EmptyState from "../../common/EmptyState";
const MACRO_COLORS = { protein: "#0284c7", carbs: "#0ea5e9", fat: "#6366f1", fiber: "#10b981" };
const PIE_COLORS = ["#0284c7", "#0ea5e9", "#6366f1"];

export default function ProgressBodyAndAnalysis({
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
      {/* 6. TWO-COLUMN GRAPH SECTION 3: BODY & LIFESTYLE */}
      {/* ========================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.25rem", alignItems: "stretch" }}>
        {/* Left: Weight Tracking Trends */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.85rem" }}>
              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <Scale size={17} color="var(--primary)" /> Weight Tracking Trends
                </h3>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                  Scale trajectory compared to clinician target (when prescribed).
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <button
                  type="button"
                  onClick={() => setShowWeightHistory((prev) => !prev)}
                  className="btn btn-outline"
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.76rem", padding: "0.32rem 0.6rem" }}
                  title="Toggle measurement history log"
                >
                  <span>History ({analytics?.weight?.entries?.length || 0})</span>
                  {showWeightHistory ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setEditingWeightId(null);
                    setWeightForm({ weightKg: "", measurementDate: todayStr, notes: "", waistCm: "", hipCm: "" });
                    setWeightModalOpen(true);
                  }}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.76rem", padding: "0.32rem 0.7rem" }}
                >
                  <Plus size={13} /> Record
                </button>
              </div>
            </div>

            {/* Quick Metrics Strip */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.5rem", marginBottom: "0.85rem" }}>
              <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Start</div>
                <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)", marginTop: "0.1rem" }}>
                  {analytics?.weight?.startingWeightKg ? `${analytics.weight.startingWeightKg} kg` : "—"}
                </div>
              </div>
              <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Latest</div>
                <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.1rem" }}>
                  {analytics?.weight?.currentWeightKg ? `${analytics.weight.currentWeightKg} kg` : "—"}
                </div>
              </div>
              <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Change</div>
                <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)", marginTop: "0.1rem" }}>
                  {analytics?.weight?.periodChangeKg != null
                    ? `${analytics.weight.periodChangeKg > 0 ? `+${analytics.weight.periodChangeKg}` : analytics.weight.periodChangeKg} kg`
                    : "—"}
                </div>
              </div>
              <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Target</div>
                <div style={{ fontSize: "1.05rem", fontWeight: 800, color: analytics?.weight?.targetWeightKg ? "#059669" : "var(--text-muted)", marginTop: "0.1rem" }}>
                  {analytics?.weight?.targetWeightKg ? `${analytics.weight.targetWeightKg} kg` : "None"}
                </div>
              </div>
            </div>

            {/* Weight Chart */}
            {weightTrendData.length > 0 ? (
              <div style={{ width: "100%", height: 210 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightTrendData} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} unit="kg" domain={["dataMin - 1", "dataMax + 1"]} tickLine={false} />
                    <Tooltip
                      formatter={(val, name) => [`${val} kg`, name === "weight" ? "Recorded Weight" : "Clinician Target"]}
                      contentStyle={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.8rem" }}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      wrapperStyle={{ fontSize: "11px", paddingBottom: "6px" }}
                      formatter={(val) => (val === "weight" ? "Recorded Weight" : "Clinician Target")}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      name="weight"
                      stroke="#0284c7"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: "#0284c7" }}
                    />
                    {analytics?.weight?.targetWeightKg && (
                      <Line
                        type="monotone"
                        dataKey="target"
                        name="target"
                        stroke="#10b981"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        dot={false}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ padding: "2rem 1rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem", background: "var(--ns-surface-alt)", borderRadius: "6px" }}>
                No weigh-ins logged. Click "Record" above to add your first measurement.
              </div>
            )}

            {/* Collapsible Weight History Table */}
            {showWeightHistory && analytics?.weight?.entries && analytics.weight.entries.length > 0 && (
              <div style={{ marginTop: "0.85rem", borderTop: "1px solid var(--ns-border-subtle)", paddingTop: "0.75rem", maxHeight: "160px", overflowY: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.78rem" }}>
                  <thead>
                    <tr style={{ color: "var(--text-muted)", textAlign: "left", borderBottom: "1px solid var(--ns-border)" }}>
                      <th style={{ padding: "0.3rem" }}>Date</th>
                      <th style={{ padding: "0.3rem" }}>Weight</th>
                      <th style={{ padding: "0.3rem" }}>BMI</th>
                      <th style={{ padding: "0.3rem", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.weight.entries.map((entry) => (
                      <tr key={entry.id} style={{ borderBottom: "1px solid #f8fafc" }}>
                        <td style={{ padding: "0.35rem 0.3rem", fontWeight: 500 }}>{entry.measurementDate}</td>
                        <td style={{ padding: "0.35rem 0.3rem", color: "var(--primary, #0284c7)", fontWeight: 700 }}>{entry.weightKg} kg</td>
                        <td style={{ padding: "0.35rem 0.3rem", color: "var(--text-muted)" }}>{entry.bmi || "—"}</td>
                        <td style={{ padding: "0.35rem 0.3rem", textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={() => handleOpenEditWeight(entry)}
                            style={{ background: "none", border: "none", color: "var(--primary)", cursor: "pointer", marginRight: "0.35rem" }}
                            title="Edit weigh-in"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(entry.id)}
                            style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer" }}
                            title="Delete weigh-in"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div style={{ marginTop: "0.5rem", paddingTop: "0.45rem", borderTop: "1px solid #f8fafc", fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Target Line: Prescribed Clinician Goal</span>
            <span>Blue Line: Patient Body Mass</span>
          </div>
        </Card>

        {/* Right: Hydration Trends */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.85rem" }}>
              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <Droplet size={17} color="var(--primary)" /> Hydration Trends
                </h3>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                  Daily fluid volume consumed versus prescribed hydration goal.
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <div style={{ display: "inline-flex", background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.15rem" }}>
                  {[
                    { id: "daily", label: "Daily" },
                    { id: "weekly", label: "Weekly" },
                    { id: "monthly", label: "Monthly" }
                  ].map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setHydrationView(v.id)}
                      style={{
                        background: hydrationView === v.id ? "var(--primary, #0284c7)" : "transparent",
                        color: hydrationView === v.id ? "#ffffff" : "var(--text-muted)",
                        border: "none",
                        borderRadius: "4px",
                        padding: "0.3rem 0.55rem",
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        cursor: "pointer"
                      }}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setWaterForm({ amountMl: 250, logDate: todayStr, notes: "" });
                    setWaterModalOpen(true);
                  }}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.76rem", padding: "0.32rem 0.65rem" }}
                >
                  <Plus size={13} /> Log
                </button>
              </div>
            </div>

            {/* Quick Metrics Strip */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem", marginBottom: "0.85rem" }}>
              <div style={{ background: "rgba(2, 132, 199, 0.04)", border: "1px solid rgba(2, 132, 199, 0.15)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>Daily Average</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.1rem" }}>
                  {analytics?.hydration?.avgDailyWaterMl ? `${Math.round(analytics.hydration.avgDailyWaterMl)}` : "—"}
                  <span style={{ fontSize: "0.75rem", fontWeight: 500, marginLeft: "0.2rem" }}>ml</span>
                </div>
              </div>
              <div style={{ background: "rgba(2, 132, 199, 0.04)", border: "1px solid rgba(2, 132, 199, 0.15)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>Target Goal</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)", marginTop: "0.1rem" }}>
                  {analytics?.hydration?.targetWaterMl ? (
                    <>
                      {Math.round(analytics.hydration.targetWaterMl)}
                      <span style={{ fontSize: "0.75rem", fontWeight: 500, marginLeft: "0.2rem" }}>ml</span>
                    </>
                  ) : "Not set"}
                </div>
              </div>
              <div style={{ background: "rgba(2, 132, 199, 0.04)", border: "1px solid rgba(2, 132, 199, 0.15)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>Compliance</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#059669", marginTop: "0.1rem" }}>
                  {analytics?.hydration?.targetCompliancePercent != null ? `${analytics.hydration.targetCompliancePercent}%` : "—"}
                </div>
              </div>
            </div>

            {/* Hydration Chart */}
            {hydrationTrendData.length > 0 ? (
              <div style={{ width: "100%", height: 210 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hydrationTrendData} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} unit=" ml" tickLine={false} />
                    <Tooltip
                      formatter={(val, name) => [`${Math.round(val)} ml`, name === "actual" ? "Water Consumed" : "Prescribed Target"]}
                      contentStyle={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.8rem" }}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      wrapperStyle={{ fontSize: "11px", paddingBottom: "6px" }}
                      formatter={(val) => (val === "actual" ? "Water Consumed" : "Prescribed Target")}
                    />
                    <Bar dataKey="actual" name="actual" fill="#0284c7" radius={[4, 4, 0, 0]} />
                    <Line
                      type="monotone"
                      dataKey="target"
                      name="target"
                      stroke="#94a3b8"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No Water Logs" description="Start logging your daily water intake to track hydration consistency." />
            )}
          </div>
          <div style={{ marginTop: "0.5rem", paddingTop: "0.45rem", borderTop: "1px solid #f8fafc", fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Target Line: Prescribed Daily Target</span>
            <span>Blue Bars: Actual Fluid Intake</span>
          </div>
        </Card>
      </div>

      {/* ========================================================= */}
      {/* 7. TWO-COLUMN GRAPH SECTION 4: NUTRITIONAL ANALYSIS */}
      {/* ========================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.25rem", alignItems: "stretch" }}>
        {/* Left: Micronutrient Trends (Iron & Calcium) */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
          <div>
            <div style={{ marginBottom: "0.85rem" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Sparkles size={17} color="var(--primary)" /> Micronutrient Trends (Iron & Calcium)
              </h3>
              <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                Dietary intake monitored against ICMR Recommended Dietary Allowances.
              </p>
            </div>

            {/* Iron & Calcium Overview Pills */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.85rem" }}>
              <div style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", padding: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                  <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>Iron (Fe)</span>
                  <span style={{ fontSize: "0.78rem", fontWeight: 800, color: analytics?.micronutrients?.ironTargetAchievedPercent != null ? "var(--primary, #0284c7)" : "var(--text-muted)" }}>
                    {analytics?.micronutrients?.ironTargetAchievedPercent != null ? `${analytics.micronutrients.ironTargetAchievedPercent}% RDA` : "Insufficient data"}
                  </span>
                </div>
                <div style={{ fontSize: "1.2rem", fontWeight: 800, color: analytics?.micronutrients?.avgDailyIronMg != null ? "var(--primary, #0284c7)" : "var(--text-muted)", marginBottom: "0.3rem" }}>
                  {analytics?.micronutrients?.avgDailyIronMg != null ? (
                    <>
                      {analytics.micronutrients.avgDailyIronMg}
                      <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.2rem" }}>mg / day</span>
                    </>
                  ) : "Insufficient data"}
                </div>
                <div style={{ width: "100%", height: "5px", background: "var(--ns-bg-subtle)", borderRadius: "9999px", overflow: "hidden" }}>
                  <div style={{ width: `${Math.min(analytics?.micronutrients?.ironTargetAchievedPercent || 0, 100)}%`, height: "100%", background: "#0284c7", borderRadius: "9999px" }} />
                </div>
              </div>

              <div style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", padding: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                  <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>Calcium (Ca)</span>
                  <span style={{ fontSize: "0.78rem", fontWeight: 800, color: analytics?.micronutrients?.calciumTargetAchievedPercent != null ? "var(--primary, #0284c7)" : "var(--text-muted)" }}>
                    {analytics?.micronutrients?.calciumTargetAchievedPercent != null ? `${analytics.micronutrients.calciumTargetAchievedPercent}% RDA` : "Insufficient data"}
                  </span>
                </div>
                <div style={{ fontSize: "1.2rem", fontWeight: 800, color: analytics?.micronutrients?.avgDailyCalciumMg != null ? "var(--primary, #0284c7)" : "var(--text-muted)", marginBottom: "0.3rem" }}>
                  {analytics?.micronutrients?.avgDailyCalciumMg != null ? (
                    <>
                      {analytics.micronutrients.avgDailyCalciumMg}
                      <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.2rem" }}>mg / day</span>
                    </>
                  ) : "Insufficient data"}
                </div>
                <div style={{ width: "100%", height: "5px", background: "var(--ns-bg-subtle)", borderRadius: "9999px", overflow: "hidden" }}>
                  <div style={{ width: `${Math.min(analytics?.micronutrients?.calciumTargetAchievedPercent || 0, 100)}%`, height: "100%", background: "#0ea5e9", borderRadius: "9999px" }} />
                </div>
              </div>
            </div>

            {/* Daily Dual Micronutrient Chart */}
            {analytics?.dailyTrends && analytics.dailyTrends.some((d) => d.actualIronMg != null || d.actualCalciumMg != null) ? (
              <div style={{ width: "100%", height: 210 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.dailyTrends} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="dayLabel" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} unit="mg" tickLine={false} />
                    <Tooltip
                      formatter={(val, name) => [`${val} mg`, name === "actualIronMg" ? "Iron (Fe)" : "Calcium (Ca)"]}
                      contentStyle={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.8rem" }}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      wrapperStyle={{ fontSize: "11px", paddingBottom: "6px" }}
                      formatter={(val) => (val === "actualIronMg" ? "Iron (mg)" : "Calcium (mg)")}
                    />
                    <Line
                      type="monotone"
                      dataKey="actualIronMg"
                      name="actualIronMg"
                      stroke="#0284c7"
                      strokeWidth={2}
                      dot={{ r: 3, fill: "#0284c7" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="actualCalciumMg"
                      name="actualCalciumMg"
                      stroke="#0ea5e9"
                      strokeWidth={2}
                      dot={{ r: 3, fill: "#0ea5e9" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No Micronutrient Logs" description="Dietary records will compute daily iron and calcium." />
            )}
          </div>
          <div style={{ marginTop: "0.5rem", paddingTop: "0.45rem", borderTop: "1px solid #f8fafc", fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>RDA Targets: Iron 19 mg, Calcium 1,000 mg</span>
            <span>Blue: Fe | Light Blue: Ca</span>
          </div>
        </Card>

        {/* Right: Daily Target Fulfillment */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
          <div>
            <div style={{ marginBottom: "0.85rem" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Target size={17} color="var(--primary)" /> Daily Target Fulfillment
              </h3>
              <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                Comparison of actual daily average gram intake versus prescribed targets.
              </p>
            </div>

            <div style={{ display: "grid", gap: "0.65rem", marginTop: "0.5rem" }}>
              {[
                {
                  label: "Protein",
                  actual: analytics?.macroDistribution?.avgProteinG || 0,
                  target: analytics?.macroDistribution?.targetProteinG || 75,
                  pct: analytics?.macroDistribution?.proteinTargetAchievedPercent || 0,
                  color: MACRO_COLORS.protein
                },
                {
                  label: "Carbohydrates",
                  actual: analytics?.macroDistribution?.avgCarbsG || 0,
                  target: analytics?.macroDistribution?.targetCarbsG || 250,
                  pct: analytics?.macroDistribution?.carbsTargetAchievedPercent || 0,
                  color: MACRO_COLORS.carbs
                },
                {
                  label: "Fats",
                  actual: analytics?.macroDistribution?.avgFatG || 0,
                  target: analytics?.macroDistribution?.targetFatG || 55,
                  pct: analytics?.macroDistribution?.fatTargetAchievedPercent || 0,
                  color: MACRO_COLORS.fat
                },
                {
                  label: "Dietary Fibre",
                  actual: analytics?.macroDistribution?.avgFiberG || 0,
                  target: analytics?.macroDistribution?.targetFiberG || 30,
                  pct: analytics?.macroDistribution?.fiberTargetAchievedPercent || 0,
                  color: MACRO_COLORS.fiber
                }
              ].map((row) => (
                <div key={row.label} style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", padding: "0.65rem 0.85rem", borderRadius: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                    <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>{row.label}</span>
                    <span style={{ fontWeight: 800, fontSize: "0.85rem", color: "var(--primary, #0284c7)" }}>
                      {row.pct}% <span style={{ fontSize: "0.72rem", fontWeight: 500, color: "var(--text-muted)" }}>of target</span>
                    </span>
                  </div>
                  <div style={{ width: "100%", height: "6px", background: "#e2e8f0", borderRadius: "9999px", overflow: "hidden", marginBottom: "0.35rem" }}>
                    <div style={{ width: `${Math.min(row.pct, 100)}%`, height: "100%", background: row.color, borderRadius: "9999px" }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", color: "var(--text-muted)" }}>
                    <span>Daily Avg: <strong style={{ color: "var(--text-main)" }}>{row.actual}g</strong></span>
                    <span>Prescribed: <strong style={{ color: "var(--text-main)" }}>{row.target}g</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ marginTop: "0.5rem", paddingTop: "0.45rem", borderTop: "1px solid #f8fafc", fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Quantitative adherence to clinician's absolute gram goals</span>
            <span>Target benchmark: 100%</span>
          </div>
        </Card>
      </div>
    </>
  );
}
