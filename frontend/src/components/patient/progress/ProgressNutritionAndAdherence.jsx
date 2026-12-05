import { Flame, Award,
  TrendingUp, CheckCircle2
} from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, Tooltip, Legend, CartesianGrid, ReferenceLine
} from "recharts";
import Card from "../../common/Card";
import EmptyState from "../../common/EmptyState";
const MACRO_COLORS = { protein: "#0284c7", carbs: "#0ea5e9", fat: "#6366f1", fiber: "#10b981" };
const PIE_COLORS = ["#0284c7", "#0ea5e9", "#6366f1"];

export default function ProgressNutritionAndAdherence({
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
      {/* 4. TWO-COLUMN GRAPH SECTION 1: NUTRITION ANALYTICS */}
      {/* ========================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.25rem", alignItems: "stretch" }}>
        {/* Left: Calorie Intake & Prescribed Target */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <Flame size={17} color="var(--primary)" /> Calorie Intake & Prescribed Target
                </h3>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                  Actual daily caloric intake vs prescribed target.
                </p>
              </div>

              <div style={{ display: "inline-flex", background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.15rem" }}>
                {[
                  { id: "daily", label: "Daily" },
                  { id: "weekly", label: "Weekly" },
                  { id: "monthly", label: "Monthly" }
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setCalorieView(v.id)}
                    style={{
                      background: calorieView === v.id ? "var(--primary, #0284c7)" : "transparent",
                      color: calorieView === v.id ? "#ffffff" : "var(--text-muted)",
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
            </div>

            {calorieTrendData.length > 0 ? (
              <div style={{ width: "100%", height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={calorieTrendData} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                    <defs>
                      <linearGradient id="calActualGradRefined" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0284c7" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} unit=" kcal" tickLine={false} />
                    <Tooltip
                      formatter={(val, name) => [`${Math.round(val)} kcal`, name === "actual" ? "Actual Intake" : "Prescribed Target"]}
                      contentStyle={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.8rem", boxShadow: "0 4px 12px rgba(0,0,0,0.06)" }}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      wrapperStyle={{ fontSize: "11px", paddingBottom: "8px" }}
                      formatter={(value) => (value === "actual" ? "Actual Intake" : "Prescribed Target")}
                    />
                    <Area
                      type="monotone"
                      dataKey="actual"
                      name="actual"
                      stroke="#0284c7"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#calActualGradRefined)"
                      dot={{ r: 3, fill: "#0284c7" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="target"
                      name="target"
                      stroke="#94a3b8"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                icon={<Flame size={32} color="var(--primary)" />}
                title="No Calorie Data"
                description="Log meals on your Nutrition Plan to view daily intake trends."
              />
            )}
          </div>
        </Card>

        {/* Right: Macronutrient Trends */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <TrendingUp size={17} color="var(--primary)" /> Macronutrient Trends
                </h3>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                  Daily intake vs clinical target.
                </p>
              </div>

              {/* Macro Selector Tabs */}
              <div style={{ display: "inline-flex", background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.15rem" }}>
                {[
                  { id: "protein", label: "Protein" },
                  { id: "carbs", label: "Carbs" },
                  { id: "fat", label: "Fats" },
                  { id: "fiber", label: "Fibre" }
                ].map((m) => {
                  const active = selectedMacro === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMacro(m.id)}
                      style={{
                        background: active ? "var(--primary, #0284c7)" : "transparent",
                        color: active ? "#ffffff" : "var(--text-muted)",
                        border: "none",
                        borderRadius: "4px",
                        padding: "0.3rem 0.55rem",
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        cursor: "pointer"
                      }}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {macroTrendData.length > 0 ? (
              <div style={{ width: "100%", height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={macroTrendData} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} unit="g" tickLine={false} />
                    <Tooltip
                      formatter={(val, name) => [`${val}g`, name === "actual" ? "Actual Intake" : "Daily Target"]}
                      contentStyle={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.8rem", boxShadow: "0 4px 12px rgba(0,0,0,0.06)" }}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      wrapperStyle={{ fontSize: "11px", paddingBottom: "8px" }}
                      formatter={(value) => (value === "actual" ? "Actual Intake" : "Daily Target")}
                    />
                    <Line
                      type="monotone"
                      dataKey="actual"
                      name="actual"
                      stroke="#0284c7"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "#0284c7" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="target"
                      name="target"
                      stroke="#94a3b8"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                icon={<Award size={32} color="var(--primary)" />}
                title="No Macronutrient Data"
                description="Meal tracking records will populate macronutrient grams."
              />
            )}
          </div>
        </Card>
      </div>

      {/* ========================================================= */}
      {/* 5. TWO-COLUMN GRAPH SECTION 2: MEAL ADHERENCE */}
      {/* ========================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.25rem", alignItems: "stretch" }}>
        {/* Left: Weekly & Monthly Adherence Trends */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <Award size={17} color="var(--primary)" /> Weekly & Monthly Adherence Trends
                </h3>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                  Percentage of scheduled meals consumed as planned over time.
                </p>
              </div>

              <div style={{ display: "inline-flex", background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.15rem" }}>
                {[
                  { id: "weekly", label: "Weekly Trend" },
                  { id: "monthly", label: "Monthly Trend" }
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setAdherenceTrendView(v.id)}
                    style={{
                      background: adherenceTrendView === v.id ? "var(--primary, #0284c7)" : "transparent",
                      color: adherenceTrendView === v.id ? "#ffffff" : "var(--text-muted)",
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
            </div>

            <div style={{ width: "100%", height: 260 }}>
              {adherenceTrendView === "weekly" ? (
                analytics?.adherence?.weeklyTrend && analytics.adherence.weeklyTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.adherence.weeklyTrend} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} unit="%" domain={[0, 100]} tickLine={false} />
                      <Tooltip
                        formatter={(val) => [`${val}%`, "Meal Adherence"]}
                        contentStyle={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.8rem" }}
                      />
                      <ReferenceLine y={85} stroke="#10b981" strokeDasharray="3 3" label={{ value: "Target 85%", fill: "#10b981", fontSize: 10, position: "top" }} />
                      <Bar dataKey="value" name="Adherence" fill="#0284c7" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState title="No Weekly Data" description="Scheduled meals across weeks will generate this trend." />
                )
              ) : (
                analytics?.adherence?.monthlyTrend && analytics.adherence.monthlyTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.adherence.monthlyTrend} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} unit="%" domain={[0, 100]} tickLine={false} />
                      <Tooltip
                        formatter={(val) => [`${val}%`, "Meal Adherence"]}
                        contentStyle={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.8rem" }}
                      />
                      <ReferenceLine y={85} stroke="#10b981" strokeDasharray="3 3" label={{ value: "Target 85%", fill: "#10b981", fontSize: 10, position: "top" }} />
                      <Bar dataKey="value" name="Adherence" fill="#0284c7" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState title="No Monthly Data" description="Scheduled meals across months will generate this trend." />
                )
              )}
            </div>
          </div>
          <div style={{ marginTop: "0.5rem", paddingTop: "0.45rem", borderTop: "1px solid #f8fafc", fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Green Dashed Line: 85% Clinical Target</span>
            <span>Blue Bars: Actual Period Adherence</span>
          </div>
        </Card>

        {/* Right: Meal-wise Adherence Breakdown */}
        <Card style={{ padding: "1.35rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
          <div>
            <div style={{ marginBottom: "0.85rem" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <CheckCircle2 size={17} color="var(--primary)" /> Meal-wise Adherence Breakdown
              </h3>
              <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: "0.2rem 0 0 0" }}>
                Consistency breakdown across breakfast, lunch, dinner and snacks.
              </p>
            </div>

            {/* Status Summary Strip */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.5rem", marginBottom: "0.85rem" }}>
              <div style={{ background: "rgba(16, 185, 129, 0.06)", border: "1px solid rgba(16, 185, 129, 0.2)", borderRadius: "6px", padding: "0.5rem", textAlign: "center" }}>
                <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#059669", textTransform: "uppercase" }}>Eaten</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#059669" }}>{analytics?.adherence?.totalEaten || 0}</div>
              </div>
              <div style={{ background: "rgba(99, 102, 241, 0.06)", border: "1px solid rgba(99, 102, 241, 0.2)", borderRadius: "6px", padding: "0.5rem", textAlign: "center" }}>
                <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#4f46e5", textTransform: "uppercase" }}>Replaced</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#4f46e5" }}>{analytics?.adherence?.totalReplaced || 0}</div>
              </div>
              <div style={{ background: "rgba(239, 68, 68, 0.06)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: "6px", padding: "0.5rem", textAlign: "center" }}>
                <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#dc2626", textTransform: "uppercase" }}>Skipped</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#dc2626" }}>{analytics?.adherence?.totalSkipped || 0}</div>
              </div>
              <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.5rem", textAlign: "center" }}>
                <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Pending</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)" }}>{analytics?.adherence?.totalPending || 0}</div>
              </div>
            </div>

            {/* 4 Meal Types Cards */}
            <div style={{ display: "grid", gap: "0.6rem" }}>
              {[
                analytics?.adherence?.breakfast,
                analytics?.adherence?.lunch,
                analytics?.adherence?.dinner,
                analytics?.adherence?.snacks
              ].filter(Boolean).map((cat) => {
                const pct = cat.adherencePercent != null ? Math.round(cat.adherencePercent) : 0;
                return (
                  <div key={cat.label} style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "6px", padding: "0.65rem 0.85rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>{cat.label}</span>
                      <span style={{ fontWeight: 800, fontSize: "0.86rem", color: "var(--primary, #0284c7)" }}>{pct}%</span>
                    </div>
                    <div style={{ width: "100%", height: "5px", background: "#e2e8f0", borderRadius: "9999px", overflow: "hidden", marginBottom: "0.35rem" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: "var(--primary, #0284c7)", borderRadius: "9999px" }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "var(--text-muted)" }}>
                      <span>Eaten: <strong style={{ color: "var(--text-main)" }}>{cat.eaten}</strong> / {cat.scheduled}</span>
                      <span>Replaced: <strong style={{ color: "var(--text-main)" }}>{cat.replaced}</strong></span>
                      <span>Skipped: <strong style={{ color: "var(--text-main)" }}>{cat.skipped}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div style={{ marginTop: "0.5rem", paddingTop: "0.45rem", borderTop: "1px solid #f8fafc", fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Unlogged meals are not credited as eaten</span>
            <span>Blue Bar: Consumed Rate</span>
          </div>
        </Card>
      </div>
    </>
  );
}
