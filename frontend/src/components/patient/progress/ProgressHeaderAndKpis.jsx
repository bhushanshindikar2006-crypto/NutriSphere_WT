import { Calendar, ArrowUpRight, ArrowDownRight, Minus, AlertTriangle, RefreshCw, Zap
} from "lucide-react";

import Card from "../../common/Card";
const MACRO_COLORS = { protein: "#0284c7", carbs: "#0ea5e9", fat: "#6366f1", fiber: "#10b981" };
const PIE_COLORS = ["#0284c7", "#0ea5e9", "#6366f1"];

export default function ProgressHeaderAndKpis({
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
      {/* 1. DASHBOARD HEADER & FILTERS */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1.25rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "1.25rem" }}>
        <div>
          <h1 style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--text-main)", letterSpacing: "-0.025em", margin: 0 }}>
            My Progress
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginTop: "0.35rem", marginBottom: 0 }}>
            Track nutrition, health trends and consistency over time.
          </p>
        </div>

        {/* Date Filter Controls */}
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "inline-flex", background: "var(--ns-bg-subtle)", padding: "0.25rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
            {[
              { id: "7D", label: "Last 7 Days" },
              { id: "30D", label: "Last 30 Days" },
              { id: "3M", label: "Last 3 Months" },
              { id: "6M", label: "Last 6 Months" },
              { id: "CUSTOM", label: "Custom Range" }
            ].map((p) => {
              const active = periodPreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  style={{
                    background: active ? "#ffffff" : "transparent",
                    color: active ? "var(--primary, #0284c7)" : "var(--text-muted)",
                    fontWeight: active ? 700 : 500,
                    boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                    border: "none",
                    borderRadius: "6px",
                    padding: "0.4rem 0.75rem",
                    fontSize: "0.82rem",
                    cursor: "pointer",
                    transition: "all 0.15s ease"
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => loadAnalytics(true)}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.4rem 0.65rem", fontSize: "0.82rem" }}
            title="Refresh analytics data"
            disabled={refreshing}
          >
            <RefreshCw size={14} className={refreshing ? "spin-icon" : ""} />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>

        {/* Custom Range Date Pickers */}
        {periodPreset === "CUSTOM" && (
          <div style={{ width: "100%", display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid var(--border-color)", marginTop: "0.5rem" }}>
            <Calendar size={16} color="var(--primary)" />
            <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-main)" }}>Date Range:</span>
            <input
              type="date"
              className="input-field"
              value={startDate}
              max={endDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{ padding: "0.3rem 0.5rem", fontSize: "0.82rem", width: "140px" }}
            />
            <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>to</span>
            <input
              type="date"
              className="input-field"
              value={endDate}
              min={startDate}
              max={todayStr}
              onChange={(e) => setEndDate(e.target.value)}
              style={{ padding: "0.3rem 0.5rem", fontSize: "0.82rem", width: "140px" }}
            />
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: "0.35rem 0.85rem", fontSize: "0.8rem", marginLeft: "auto" }}
              onClick={() => loadAnalytics(false)}
            >
              Apply Filter
            </button>
          </div>
        )}
      </div>

      {error && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: "0.75rem 1rem", borderRadius: "8px", color: "#b91c1c", fontSize: "0.88rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* 2. OVERVIEW STATISTICS CARDS */}
      <div className="progress-summary-grid">
        {/* Card 1: Average Daily Calories */}
        <Card style={{ padding: "1.15rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
          <div>
            {/* Tier 1: Heading */}
            <div style={{ height: "2.4rem", display: "flex", alignItems: "flex-start", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.03em", lineHeight: 1.25, display: "block" }}>
                Avg Daily Intake
              </span>
            </div>
            {/* Tier 2: Main Value & Unit */}
            <div style={{ height: "2.25rem", display: "flex", alignItems: "baseline", gap: "0.3rem" }}>
              <span style={{ fontSize: "1.55rem", fontWeight: 800, color: "var(--primary, #0284c7)", lineHeight: 1.1 }}>
                {analytics?.avgDailyCalories ? `${Math.round(analytics.avgDailyCalories)}` : "—"}
              </span>
              <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-muted)", lineHeight: 1 }}>
                kcal
              </span>
            </div>
          </div>
          {/* Tier 3: Divider */}
          <div style={{ height: "1px", background: "var(--ns-bg-subtle)", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
          {/* Tier 4: Secondary Information */}
          <div style={{ minHeight: "2.4rem", display: "flex", alignItems: "flex-start", fontSize: "0.76rem" }}>
            {analytics?.hasPreviousPeriodData && analytics.avgDailyCaloriesPrev ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", color: analytics.avgDailyCalories >= analytics.avgDailyCaloriesPrev ? "#059669" : "#d97706", fontWeight: 600 }}>
                {analytics.avgDailyCalories >= analytics.avgDailyCaloriesPrev ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                {Math.abs(Math.round(analytics.avgDailyCalories - analytics.avgDailyCaloriesPrev))} kcal vs prev
              </span>
            ) : (
              <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Prescribed: {analytics?.macroDistribution?.targetProteinG ? Math.round((analytics.macroDistribution.targetProteinG * 4) + (analytics.macroDistribution.targetCarbsG * 4) + (analytics.macroDistribution.targetFatG * 9)) : 2000} kcal</span>
            )}
          </div>
        </Card>

        {/* Card 2: Average Protein Intake */}
        <Card style={{ padding: "1.15rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
          <div>
            {/* Tier 1: Heading */}
            <div style={{ height: "2.4rem", display: "flex", alignItems: "flex-start", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.03em", lineHeight: 1.25, display: "block" }}>
                Avg Daily Protein
              </span>
            </div>
            {/* Tier 2: Main Value & Unit */}
            <div style={{ height: "2.25rem", display: "flex", alignItems: "baseline", gap: "0.3rem" }}>
              <span style={{ fontSize: "1.55rem", fontWeight: 800, color: "var(--primary, #0284c7)", lineHeight: 1.1 }}>
                {analytics?.avgDailyProteinG ? `${analytics.avgDailyProteinG}` : "—"}
              </span>
              <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-muted)", lineHeight: 1 }}>
                g
              </span>
            </div>
          </div>
          {/* Tier 3: Divider */}
          <div style={{ height: "1px", background: "var(--ns-bg-subtle)", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
          {/* Tier 4: Secondary Information */}
          <div style={{ minHeight: "2.4rem", display: "flex", alignItems: "flex-start", fontSize: "0.76rem" }}>
            {analytics?.hasPreviousPeriodData && analytics.avgDailyProteinGPrev ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", color: analytics.avgDailyProteinG >= analytics.avgDailyProteinGPrev ? "#059669" : "#d97706", fontWeight: 600 }}>
                {analytics.avgDailyProteinG >= analytics.avgDailyProteinGPrev ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                {Math.round(Math.abs(analytics.avgDailyProteinG - analytics.avgDailyProteinGPrev) * 10) / 10}g vs prev
              </span>
            ) : (
              <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Target: {analytics?.macroDistribution?.targetProteinG ? `${analytics.macroDistribution.targetProteinG}g/day` : "Not set"}</span>
            )}
          </div>
        </Card>

        {/* Card 3: Meal Adherence Percentage */}
        <Card style={{ padding: "1.15rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
          <div>
            {/* Tier 1: Heading */}
            <div style={{ height: "2.4rem", display: "flex", alignItems: "flex-start", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.03em", lineHeight: 1.25, display: "block" }}>
                Protocol Adherence
              </span>
            </div>
            {/* Tier 2: Main Value & Unit */}
            <div style={{ height: "2.25rem", display: "flex", alignItems: "baseline" }}>
              <span style={{ fontSize: "1.55rem", fontWeight: 800, color: "var(--primary, #0284c7)", lineHeight: 1.1 }}>
                {analytics?.mealAdherencePercent != null ? `${analytics.mealAdherencePercent}%` : "—"}
              </span>
            </div>
          </div>
          {/* Tier 3: Divider */}
          <div style={{ height: "1px", background: "var(--ns-bg-subtle)", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
          {/* Tier 4: Secondary Information */}
          <div style={{ minHeight: "2.4rem", display: "flex", alignItems: "flex-start", fontSize: "0.76rem" }}>
            {analytics?.hasPreviousPeriodData && analytics.mealAdherencePercentPrev != null ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", color: analytics.mealAdherencePercent >= analytics.mealAdherencePercentPrev ? "#059669" : "#d97706", fontWeight: 600 }}>
                {analytics.mealAdherencePercent >= analytics.mealAdherencePercentPrev ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                {Math.abs(Math.round((analytics.mealAdherencePercent - analytics.mealAdherencePercentPrev) * 10) / 10)}% vs prev
              </span>
            ) : (
              <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>
                {analytics?.adherence?.totalEaten || 0} of {analytics?.adherence?.totalScheduled || 0} meals eaten
              </span>
            )}
          </div>
        </Card>

        {/* Card 4: Average Daily Water */}
        <Card style={{ padding: "1.15rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
          <div>
            {/* Tier 1: Heading */}
            <div style={{ height: "2.4rem", display: "flex", alignItems: "flex-start", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.03em", lineHeight: 1.25, display: "block" }}>
                Avg Daily Water
              </span>
            </div>
            {/* Tier 2: Main Value & Unit */}
            <div style={{ height: "2.25rem", display: "flex", alignItems: "baseline", gap: "0.3rem" }}>
              <span style={{ fontSize: "1.55rem", fontWeight: 800, color: "var(--primary, #0284c7)", lineHeight: 1.1 }}>
                {analytics?.avgDailyWaterMl ? `${Math.round(analytics.avgDailyWaterMl)}` : "—"}
              </span>
              <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-muted)", lineHeight: 1 }}>
                ml
              </span>
            </div>
          </div>
          {/* Tier 3: Divider */}
          <div style={{ height: "1px", background: "var(--ns-bg-subtle)", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
          {/* Tier 4: Secondary Information */}
          <div style={{ minHeight: "2.4rem", display: "flex", alignItems: "flex-start", fontSize: "0.76rem" }}>
            {analytics?.hasPreviousPeriodData && analytics.avgDailyWaterMlPrev ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", color: analytics.avgDailyWaterMl >= analytics.avgDailyWaterMlPrev ? "#059669" : "#d97706", fontWeight: 600 }}>
                {analytics.avgDailyWaterMl >= analytics.avgDailyWaterMlPrev ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                {Math.abs(Math.round(analytics.avgDailyWaterMl - analytics.avgDailyWaterMlPrev))} ml vs prev
              </span>
            ) : (
              <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Target: {analytics?.hydration?.targetWaterMl ? `${analytics.hydration.targetWaterMl} ml/day` : "Not set"}</span>
            )}
          </div>
        </Card>

        {/* Card 5: Latest Recorded Weight */}
        <Card style={{ padding: "1.15rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
          <div>
            {/* Tier 1: Heading */}
            <div style={{ height: "2.4rem", display: "flex", alignItems: "flex-start", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.03em", lineHeight: 1.25, display: "block" }}>
                Latest Weight
              </span>
            </div>
            {/* Tier 2: Main Value & Unit */}
            <div style={{ height: "2.25rem", display: "flex", alignItems: "baseline", gap: "0.3rem" }}>
              <span style={{ fontSize: "1.55rem", fontWeight: 800, color: "var(--primary, #0284c7)", lineHeight: 1.1 }}>
                {analytics?.latestWeightKg ? `${analytics.latestWeightKg}` : "—"}
              </span>
              <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-muted)", lineHeight: 1 }}>
                kg
              </span>
            </div>
          </div>
          {/* Tier 3: Divider */}
          <div style={{ height: "1px", background: "var(--ns-bg-subtle)", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
          {/* Tier 4: Secondary Information */}
          <div style={{ minHeight: "2.4rem", display: "flex", alignItems: "flex-start", fontSize: "0.76rem" }}>
            {analytics?.weight?.periodChangeKg != null ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", color: analytics.weight.periodChangeKg <= 0 ? "#059669" : "#0284c7", fontWeight: 600 }}>
                {analytics.weight.periodChangeKg === 0 ? <Minus size={13} /> : analytics.weight.periodChangeKg < 0 ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}
                {analytics.weight.periodChangeKg > 0 ? `+${analytics.weight.periodChangeKg}` : analytics.weight.periodChangeKg} kg in period
              </span>
            ) : (
              <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Baseline weigh-in</span>
            )}
          </div>
        </Card>

        {/* Card 6: Activity Profile */}
        <Card style={{ padding: "1.15rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
          <div>
            {/* Tier 1: Heading */}
            <div style={{ height: "2.4rem", display: "flex", alignItems: "flex-start", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.03em", lineHeight: 1.25, display: "block" }}>
                Activity Profile
              </span>
            </div>
            {/* Tier 2: Main Value */}
            <div style={{ height: "2.25rem", display: "flex", alignItems: "baseline" }}>
              <span style={{ fontSize: "0.98rem", fontWeight: 700, color: "var(--text-main)", lineHeight: 1.25 }}>
                {analytics?.activitySummary || "Active protocol"}
              </span>
            </div>
          </div>
          {/* Tier 3: Divider */}
          <div style={{ height: "1px", background: "var(--ns-bg-subtle)", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
          {/* Tier 4: Secondary Information */}
          <div style={{ minHeight: "2.4rem", display: "flex", alignItems: "flex-start", fontSize: "0.76rem" }}>
            <span style={{ color: "var(--text-muted)" }}>
              Calibrated into metabolic expenditure
            </span>
          </div>
        </Card>
      </div>

      {/* 3. WEEKLY HEALTH SUMMARY (7-Day Health Snapshot) */}
      {analytics?.weeklySummary && (
        <div style={{ background: "linear-gradient(135deg, rgba(2, 132, 199, 0.05) 0%, rgba(240, 249, 255, 0.9) 100%)", border: "1px solid rgba(2, 132, 199, 0.2)", borderRadius: "12px", padding: "1.15rem 1.4rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.85rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Zap size={18} color="var(--primary, #0284c7)" />
              <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)", margin: 0 }}>
                Weekly Health Summary
              </h3>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--primary, #0284c7)", background: "rgba(2, 132, 199, 0.1)", padding: "0.15rem 0.5rem", borderRadius: "9999px" }}>
                {analytics.weeklySummary.periodLabel || "Last 7 Days"}
              </span>
            </div>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
              High-frequency clinical snapshot across key markers
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "1rem" }}>
            <div style={{ background: "var(--ns-surface)", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(2, 132, 199, 0.15)" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>7-Day Avg Calories</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.2rem" }}>
                {analytics.weeklySummary.avgCalories ? `${Math.round(analytics.weeklySummary.avgCalories)}` : "—"}
                <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.25rem" }}>kcal</span>
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                Target: {analytics.weeklySummary.targetCalories ? `${Math.round(analytics.weeklySummary.targetCalories)} kcal` : "Not set"}
              </div>
            </div>

            <div style={{ background: "var(--ns-surface)", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(2, 132, 199, 0.15)" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>7-Day Avg Protein</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.2rem" }}>
                {analytics.weeklySummary.avgProteinG ? `${analytics.weeklySummary.avgProteinG}` : "—"}
                <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.25rem" }}>g</span>
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                Target: {analytics.weeklySummary.targetProteinG ? `${analytics.weeklySummary.targetProteinG}g` : "Not set"}
              </div>
            </div>

            <div style={{ background: "var(--ns-surface)", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(2, 132, 199, 0.15)" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>7-Day Adherence</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.2rem" }}>
                {analytics.weeklySummary.mealAdherencePercent != null ? `${analytics.weeklySummary.mealAdherencePercent}%` : "—"}
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                Clinical benchmark: 85%
              </div>
            </div>

            <div style={{ background: "var(--ns-surface)", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(2, 132, 199, 0.15)" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>7-Day Daily Water</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.2rem" }}>
                {analytics.weeklySummary.avgWaterMl ? `${Math.round(analytics.weeklySummary.avgWaterMl)}` : "—"}
                <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.25rem" }}>ml</span>
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                Target: {analytics.weeklySummary.targetWaterMl ? `${analytics.weeklySummary.targetWaterMl} ml` : "Not set"}
              </div>
            </div>

            <div style={{ background: "var(--ns-surface)", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(2, 132, 199, 0.15)" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>7-Day Weight Delta</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.2rem" }}>
                {analytics.weeklySummary.weightChangeKg != null
                  ? `${analytics.weeklySummary.weightChangeKg > 0 ? `+${analytics.weeklySummary.weightChangeKg}` : analytics.weeklySummary.weightChangeKg} kg`
                  : "Stable"}
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                Net scale displacement
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
