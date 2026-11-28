import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Scale,
  Flame,
  Award,
  Droplet,
  Activity,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  TrendingUp,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  PieChart as PieIcon,
  X,
  Target,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Check,
  Clock,
  Zap,
  Info
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine
} from "recharts";
import progressService from "../../services/progressService";
import Card from "../../components/common/Card";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import EmptyState from "../../components/common/EmptyState";

const getKolkataDate = () => {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
  } catch (_e) {
    return new Date().toISOString().split("T")[0];
  }
};

const subtractDays = (dateStr, days) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - days);
  return date.toISOString().split("T")[0];
};

const MACRO_COLORS = {
  protein: "#0284c7",
  carbs: "#0ea5e9",
  fat: "#6366f1",
  fiber: "#10b981"
};

const PIE_COLORS = ["#0284c7", "#0ea5e9", "#6366f1"];

export default function Progress() {
  const todayStr = useMemo(() => getKolkataDate(), []);

  // Filter state
  const [periodPreset, setPeriodPreset] = useState("30D"); // "7D", "30D", "3M", "6M", "CUSTOM"
  const [startDate, setStartDate] = useState(() => subtractDays(getKolkataDate(), 29));
  const [endDate, setEndDate] = useState(() => getKolkataDate());

  // Data state
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // Tab & View States
  const [calorieView, setCalorieView] = useState("daily"); // "daily", "weekly", "monthly"
  const [selectedMacro, setSelectedMacro] = useState("protein"); // "protein", "carbs", "fat", "fiber"
  const [adherenceTrendView, setAdherenceTrendView] = useState("weekly"); // "weekly", "monthly"
  const [hydrationView, setHydrationView] = useState("daily"); // "daily", "weekly", "monthly"
  const [showWeightHistory, setShowWeightHistory] = useState(false);
  const [selectedHeatmapDay, setSelectedHeatmapDay] = useState(null);

  // Weight Logging & Management Modal
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [editingWeightId, setEditingWeightId] = useState(null);
  const [weightForm, setWeightForm] = useState({
    weightKg: "",
    measurementDate: todayStr,
    notes: "",
    waistCm: "",
    hipCm: ""
  });
  const [submittingWeight, setSubmittingWeight] = useState(false);

  // Water Logging Modal
  const [waterModalOpen, setWaterModalOpen] = useState(false);
  const [waterForm, setWaterForm] = useState({
    amountMl: 250,
    logDate: todayStr,
    notes: ""
  });
  const [submittingWater, setSubmittingWater] = useState(false);

  // Delete Confirm Modal
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [deletingWeight, setDeletingWeight] = useState(false);

  // Date range preset handlers
  const handleSelectPreset = (preset) => {
    setPeriodPreset(preset);
    if (preset === "7D") {
      setStartDate(subtractDays(todayStr, 6));
      setEndDate(todayStr);
    } else if (preset === "30D") {
      setStartDate(subtractDays(todayStr, 29));
      setEndDate(todayStr);
    } else if (preset === "3M") {
      setStartDate(subtractDays(todayStr, 89));
      setEndDate(todayStr);
    } else if (preset === "6M") {
      setStartDate(subtractDays(todayStr, 179));
      setEndDate(todayStr);
    }
  };

  // Fetch Analytics from Backend
  const loadAnalytics = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const data = await progressService.getAnalytics({
        startDate,
        endDate
      });
      setAnalytics(data);
    } catch (err) {
      console.error("Failed to load progress analytics", err);
      setError("Unable to retrieve progress telemetry. Please check your connection and try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  // Handle Weight Entry Submit (Add or Edit)
  const handleSaveWeight = async (e) => {
    e.preventDefault();
    const w = parseFloat(weightForm.weightKg);
    if (!w || w <= 0 || isNaN(w)) {
      alert("Please enter a valid weight in kilograms.");
      return;
    }

    setSubmittingWeight(true);
    try {
      const payload = {
        weightKg: w,
        measurementDate: weightForm.measurementDate || todayStr,
        notes: weightForm.notes ? weightForm.notes.trim() : null,
        waistCm: weightForm.waistCm ? parseFloat(weightForm.waistCm) : null,
        hipCm: weightForm.hipCm ? parseFloat(weightForm.hipCm) : null
      };

      if (editingWeightId) {
        await progressService.updateMeasurement(editingWeightId, payload);
      } else {
        await progressService.recordMeasurement(payload);
      }

      setWeightModalOpen(false);
      setEditingWeightId(null);
      setWeightForm({
        weightKg: "",
        measurementDate: todayStr,
        notes: "",
        waistCm: "",
        hipCm: ""
      });
      loadAnalytics(true);
    } catch (err) {
      console.error("Failed to save weight", err);
      alert(err.response?.data?.message || "Failed to record weight entry.");
    } finally {
      setSubmittingWeight(false);
    }
  };

  const handleOpenEditWeight = (entry) => {
    setEditingWeightId(entry.id);
    setWeightForm({
      weightKg: entry.weightKg || "",
      measurementDate: entry.measurementDate || todayStr,
      notes: entry.notes || "",
      waistCm: entry.waistCm || "",
      hipCm: entry.hipCm || ""
    });
    setWeightModalOpen(true);
  };

  const handleDeleteWeight = async () => {
    if (!deleteConfirmId) return;
    setDeletingWeight(true);
    try {
      await progressService.deleteMeasurement(deleteConfirmId);
      setDeleteConfirmId(null);
      loadAnalytics(true);
    } catch (err) {
      console.error("Failed to delete measurement", err);
      alert("Failed to delete measurement entry.");
    } finally {
      setDeletingWeight(false);
    }
  };

  // Handle Water Entry Submit
  const handleSaveWater = async (e) => {
    e.preventDefault();
    const amt = parseFloat(waterForm.amountMl);
    if (!amt || amt <= 0 || isNaN(amt)) {
      alert("Please select or enter a valid water volume.");
      return;
    }

    setSubmittingWater(true);
    try {
      await progressService.logWater({
        amountMl: amt,
        logDate: waterForm.logDate || todayStr,
        notes: waterForm.notes ? waterForm.notes.trim() : null
      });

      setWaterModalOpen(false);
      setWaterForm({ amountMl: 250, logDate: todayStr, notes: "" });
      loadAnalytics(true);
    } catch (err) {
      console.error("Failed to log water", err);
      alert("Failed to log water intake.");
    } finally {
      setSubmittingWater(false);
    }
  };

  // Derived Trend Data for Calorie views
  const calorieTrendData = useMemo(() => {
    if (!analytics?.dailyTrends) return [];
    if (calorieView === "weekly") {
      const res = [];
      const list = analytics.dailyTrends;
      const chunk = 7;
      for (let i = 0; i < list.length; i += chunk) {
        const sub = list.slice(i, i + chunk);
        const avgActual = sub.reduce((acc, d) => acc + (d.actualCalories || 0), 0) / sub.length;
        const avgTarget = sub.reduce((acc, d) => acc + (d.targetCalories || 0), 0) / sub.length;
        res.push({
          date: `Wk ${Math.floor(i / chunk) + 1}`,
          actual: Math.round(avgActual),
          target: Math.round(avgTarget)
        });
      }
      return res;
    }
    if (calorieView === "monthly") {
      const groups = {};
      analytics.dailyTrends.forEach((d) => {
        const key = d.date.slice(0, 7);
        if (!groups[key]) groups[key] = { actualSum: 0, targetSum: 0, count: 0, label: d.dayLabel };
        groups[key].actualSum += d.actualCalories || 0;
        groups[key].targetSum += d.targetCalories || 0;
        groups[key].count += 1;
      });
      return Object.entries(groups).map(([key, val]) => ({
        date: key,
        actual: Math.round(val.actualSum / val.count),
        target: Math.round(val.targetSum / val.count)
      }));
    }
    return analytics.dailyTrends.map((d) => ({
      date: d.dayLabel,
      actual: d.actualCalories || 0,
      target: d.targetCalories || 0
    }));
  }, [analytics, calorieView]);

  // Derived Macronutrient Trend Data
  const macroTrendData = useMemo(() => {
    if (!analytics?.dailyTrends) return [];
    return analytics.dailyTrends.map((d) => {
      let actual = 0;
      let target = 0;
      if (selectedMacro === "protein") {
        actual = d.actualProteinG || 0;
        target = d.targetProteinG || 0;
      } else if (selectedMacro === "carbs") {
        actual = d.actualCarbsG || 0;
        target = d.targetCarbsG || 0;
      } else if (selectedMacro === "fat") {
        actual = d.actualFatG || 0;
        target = d.targetFatG || 0;
      } else if (selectedMacro === "fiber") {
        actual = d.actualFiberG || 0;
        target = d.targetFiberG || 0;
      }
      return {
        date: d.dayLabel,
        actual: actual,
        target: target
      };
    });
  }, [analytics, selectedMacro]);

  // Derived Hydration Trend Data
  const hydrationTrendData = useMemo(() => {
    if (!analytics?.dailyTrends) return [];
    if (hydrationView === "weekly" && analytics.hydration?.weeklyTrend) {
      return analytics.hydration.weeklyTrend.map((w) => ({
        date: w.label,
        actual: w.value,
        target: w.target
      }));
    }
    if (hydrationView === "monthly" && analytics.hydration?.monthlyTrend) {
      return analytics.hydration.monthlyTrend.map((m) => ({
        date: m.label,
        actual: m.value,
        target: m.target
      }));
    }
    return analytics.dailyTrends.map((d) => ({
      date: d.dayLabel,
      actual: d.actualWaterMl || 0,
      target: d.targetWaterMl || 0
    }));
  }, [analytics, hydrationView]);

  // Activity / Metabolic Balance Trend Data
  const activityTrendData = useMemo(() => {
    if (!analytics?.dailyTrends) return [];
    return analytics.dailyTrends.map((d) => ({
      date: d.dayLabel,
      intake: d.actualCalories || 0,
      tdee: d.tdeeCalories || Math.round((d.targetCalories || 2000) * 1.05),
      bmr: d.bmrCalories || Math.round((d.targetCalories || 2000) * 0.72)
    }));
  }, [analytics]);

  // Macronutrient Pie Chart Data
  const macroPieData = useMemo(() => {
    if (!analytics?.macroDistribution) return [];
    const m = analytics.macroDistribution;
    return [
      { name: "Protein", value: m.proteinCaloriePercent || 0, color: MACRO_COLORS.protein },
      { name: "Carbohydrates", value: m.carbsCaloriePercent || 0, color: MACRO_COLORS.carbs },
      { name: "Fats", value: m.fatCaloriePercent || 0, color: MACRO_COLORS.fat }
    ].filter((item) => item.value > 0);
  }, [analytics]);

  // Weight Trend Line Data
  const weightTrendData = useMemo(() => {
    if (!analytics?.weight?.entries) return [];
    const targetW = analytics.weight.targetWeightKg;
    return [...analytics.weight.entries].reverse().map((e) => ({
      date: e.measurementDate ? e.measurementDate.slice(5) : "",
      fullDate: e.measurementDate,
      weight: e.weightKg,
      target: targetW || null
    }));
  }, [analytics]);

  // Loading Skeleton
  if (loading && !analytics) {
    return (
      <div style={{ maxWidth: "1240px", margin: "0 auto", padding: "1.5rem 0", display: "grid", gap: "1.5rem" }}>
        <div>
          <div style={{ height: "32px", width: "240px", background: "#e2e8f0", borderRadius: "8px", marginBottom: "0.5rem" }} />
          <div style={{ height: "18px", width: "380px", background: "#f1f5f9", borderRadius: "6px" }} />
        </div>
        <LoadingSkeleton count={6} />
      </div>
    );
  }


  return (
    <div style={{ maxWidth: "1240px", margin: "0 auto", display: "grid", gap: "1.75rem", paddingBottom: "4rem" }}>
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
          <div style={{ display: "inline-flex", background: "#f1f5f9", padding: "0.25rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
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
          <div style={{ width: "100%", display: "flex", alignItems: "center", gap: "0.75rem", background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid var(--border-color)", marginTop: "0.5rem" }}>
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
        <Card style={{ padding: "1.15rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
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
          <div style={{ height: "1px", background: "#f1f5f9", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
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
        <Card style={{ padding: "1.15rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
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
          <div style={{ height: "1px", background: "#f1f5f9", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
          {/* Tier 4: Secondary Information */}
          <div style={{ minHeight: "2.4rem", display: "flex", alignItems: "flex-start", fontSize: "0.76rem" }}>
            {analytics?.hasPreviousPeriodData && analytics.avgDailyProteinGPrev ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", color: analytics.avgDailyProteinG >= analytics.avgDailyProteinGPrev ? "#059669" : "#d97706", fontWeight: 600 }}>
                {analytics.avgDailyProteinG >= analytics.avgDailyProteinGPrev ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                {Math.round(Math.abs(analytics.avgDailyProteinG - analytics.avgDailyProteinGPrev) * 10) / 10}g vs prev
              </span>
            ) : (
              <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Target: {analytics?.macroDistribution?.targetProteinG || 75}g/day</span>
            )}
          </div>
        </Card>

        {/* Card 3: Meal Adherence Percentage */}
        <Card style={{ padding: "1.15rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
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
          <div style={{ height: "1px", background: "#f1f5f9", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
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
        <Card style={{ padding: "1.15rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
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
          <div style={{ height: "1px", background: "#f1f5f9", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
          {/* Tier 4: Secondary Information */}
          <div style={{ minHeight: "2.4rem", display: "flex", alignItems: "flex-start", fontSize: "0.76rem" }}>
            {analytics?.hasPreviousPeriodData && analytics.avgDailyWaterMlPrev ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", color: analytics.avgDailyWaterMl >= analytics.avgDailyWaterMlPrev ? "#059669" : "#d97706", fontWeight: 600 }}>
                {analytics.avgDailyWaterMl >= analytics.avgDailyWaterMlPrev ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                {Math.abs(Math.round(analytics.avgDailyWaterMl - analytics.avgDailyWaterMlPrev))} ml vs prev
              </span>
            ) : (
              <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Target: {analytics?.hydration?.targetWaterMl || 2500} ml/day</span>
            )}
          </div>
        </Card>

        {/* Card 5: Latest Recorded Weight */}
        <Card style={{ padding: "1.15rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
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
          <div style={{ height: "1px", background: "#f1f5f9", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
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
        <Card style={{ padding: "1.15rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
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
          <div style={{ height: "1px", background: "#f1f5f9", width: "100%", marginTop: "0.65rem", marginBottom: "0.5rem" }} />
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
            <div style={{ background: "#ffffff", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(2, 132, 199, 0.15)" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>7-Day Avg Calories</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.2rem" }}>
                {analytics.weeklySummary.avgCalories ? `${Math.round(analytics.weeklySummary.avgCalories)}` : "—"}
                <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.25rem" }}>kcal</span>
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                Target: {analytics.weeklySummary.targetCalories ? Math.round(analytics.weeklySummary.targetCalories) : 2000} kcal
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(2, 132, 199, 0.15)" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>7-Day Avg Protein</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.2rem" }}>
                {analytics.weeklySummary.avgProteinG ? `${analytics.weeklySummary.avgProteinG}` : "—"}
                <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.25rem" }}>g</span>
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                Target: {analytics.weeklySummary.targetProteinG || 75}g
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(2, 132, 199, 0.15)" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>7-Day Adherence</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.2rem" }}>
                {analytics.weeklySummary.mealAdherencePercent != null ? `${analytics.weeklySummary.mealAdherencePercent}%` : "—"}
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                Clinical benchmark: 85%
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(2, 132, 199, 0.15)" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>7-Day Daily Water</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.2rem" }}>
                {analytics.weeklySummary.avgWaterMl ? `${Math.round(analytics.weeklySummary.avgWaterMl)}` : "—"}
                <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.25rem" }}>ml</span>
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                Target: {analytics.weeklySummary.targetWaterMl || 2500} ml
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(2, 132, 199, 0.15)" }}>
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

      {/* ========================================================= */}
      {/* 4. TWO-COLUMN GRAPH SECTION 1: NUTRITION ANALYTICS */}
      {/* ========================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.25rem", alignItems: "stretch" }}>
        {/* Left: Calorie Intake & Prescribed Target */}
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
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

              <div style={{ display: "inline-flex", background: "#f8fafc", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.15rem" }}>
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
                      contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.8rem", boxShadow: "0 4px 12px rgba(0,0,0,0.06)" }}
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
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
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
              <div style={{ display: "inline-flex", background: "#f8fafc", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.15rem" }}>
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
                      contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.8rem", boxShadow: "0 4px 12px rgba(0,0,0,0.06)" }}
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
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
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

              <div style={{ display: "inline-flex", background: "#f8fafc", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.15rem" }}>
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
                        contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.8rem" }}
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
                        contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.8rem" }}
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
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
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
              <div style={{ background: "#f8fafc", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.5rem", textAlign: "center" }}>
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
                  <div key={cat.label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "0.65rem 0.85rem" }}>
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

      {/* ========================================================= */}
      {/* 6. TWO-COLUMN GRAPH SECTION 3: BODY & LIFESTYLE */}
      {/* ========================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.25rem", alignItems: "stretch" }}>
        {/* Left: Weight Tracking Trends */}
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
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
              <div style={{ background: "#f8fafc", border: "1px solid var(--border-color)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Start</div>
                <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)", marginTop: "0.1rem" }}>
                  {analytics?.weight?.startingWeightKg ? `${analytics.weight.startingWeightKg} kg` : "—"}
                </div>
              </div>
              <div style={{ background: "#f8fafc", border: "1px solid var(--border-color)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Latest</div>
                <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.1rem" }}>
                  {analytics?.weight?.currentWeightKg ? `${analytics.weight.currentWeightKg} kg` : "—"}
                </div>
              </div>
              <div style={{ background: "#f8fafc", border: "1px solid var(--border-color)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Change</div>
                <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)", marginTop: "0.1rem" }}>
                  {analytics?.weight?.periodChangeKg != null
                    ? `${analytics.weight.periodChangeKg > 0 ? `+${analytics.weight.periodChangeKg}` : analytics.weight.periodChangeKg} kg`
                    : "—"}
                </div>
              </div>
              <div style={{ background: "#f8fafc", border: "1px solid var(--border-color)", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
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
                      contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.8rem" }}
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
              <div style={{ padding: "2rem 1rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem", background: "#f8fafc", borderRadius: "6px" }}>
                No weigh-ins logged. Click "Record" above to add your first measurement.
              </div>
            )}

            {/* Collapsible Weight History Table */}
            {showWeightHistory && analytics?.weight?.entries && analytics.weight.entries.length > 0 && (
              <div style={{ marginTop: "0.85rem", borderTop: "1px solid #f1f5f9", paddingTop: "0.75rem", maxHeight: "160px", overflowY: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.78rem" }}>
                  <thead>
                    <tr style={{ color: "var(--text-muted)", textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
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
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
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
                <div style={{ display: "inline-flex", background: "#f8fafc", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.15rem" }}>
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
                  {analytics?.hydration?.targetWaterMl ? `${Math.round(analytics.hydration.targetWaterMl)}` : "2500"}
                  <span style={{ fontSize: "0.75rem", fontWeight: 500, marginLeft: "0.2rem" }}>ml</span>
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
                      contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.8rem" }}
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
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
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
              <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                  <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>Iron (Fe)</span>
                  <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "var(--primary, #0284c7)" }}>
                    {analytics?.micronutrients?.ironTargetAchievedPercent || 0}% RDA
                  </span>
                </div>
                <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginBottom: "0.3rem" }}>
                  {analytics?.micronutrients?.avgDailyIronMg || 0}
                  <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.2rem" }}>mg / day</span>
                </div>
                <div style={{ width: "100%", height: "5px", background: "#f1f5f9", borderRadius: "9999px", overflow: "hidden" }}>
                  <div style={{ width: `${Math.min(analytics?.micronutrients?.ironTargetAchievedPercent || 0, 100)}%`, height: "100%", background: "#0284c7", borderRadius: "9999px" }} />
                </div>
              </div>

              <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                  <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>Calcium (Ca)</span>
                  <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "var(--primary, #0284c7)" }}>
                    {analytics?.micronutrients?.calciumTargetAchievedPercent || 0}% RDA
                  </span>
                </div>
                <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginBottom: "0.3rem" }}>
                  {analytics?.micronutrients?.avgDailyCalciumMg || 0}
                  <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--text-muted)", marginLeft: "0.2rem" }}>mg / day</span>
                </div>
                <div style={{ width: "100%", height: "5px", background: "#f1f5f9", borderRadius: "9999px", overflow: "hidden" }}>
                  <div style={{ width: `${Math.min(analytics?.micronutrients?.calciumTargetAchievedPercent || 0, 100)}%`, height: "100%", background: "#0ea5e9", borderRadius: "9999px" }} />
                </div>
              </div>
            </div>

            {/* Daily Dual Micronutrient Chart */}
            {analytics?.dailyTrends && analytics.dailyTrends.length > 0 ? (
              <div style={{ width: "100%", height: 210 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.dailyTrends} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="dayLabel" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} unit="mg" tickLine={false} />
                    <Tooltip
                      formatter={(val, name) => [`${val} mg`, name === "actualIronMg" ? "Iron (Fe)" : "Calcium (Ca)"]}
                      contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.8rem" }}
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
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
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
                <div key={row.label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "0.65rem 0.85rem", borderRadius: "8px" }}>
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

      {/* ========================================================= */}
      {/* 8. TWO-COLUMN GRAPH SECTION 5: ADDITIONAL ANALYTICS */}
      {/* ========================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.25rem", alignItems: "stretch" }}>
        {/* Left: Activity Trends (Metabolic Energy Balance) */}
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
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
                      contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.8rem", boxShadow: "0 4px 12px rgba(0,0,0,0.06)" }}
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
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "430px" }}>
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
                      contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.8rem" }}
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

            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "0.55rem 0.75rem", borderRadius: "6px", fontSize: "0.74rem", color: "#475569", lineHeight: 1.4 }}>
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
        <Card style={{ padding: "1.4rem", background: "#ffffff", border: "1px solid var(--border-color)" }}>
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
                    <div key={item.nutrient} style={{ background: "#ffffff", border: "1px solid rgba(245, 158, 11, 0.2)", borderRadius: "6px", padding: "0.65rem" }}>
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
                    <div key={item.nutrient} style={{ background: "#ffffff", border: "1px solid rgba(16, 185, 129, 0.2)", borderRadius: "6px", padding: "0.65rem" }}>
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
                    <div key={item.nutrient} style={{ background: "#ffffff", border: "1px solid rgba(2, 132, 199, 0.2)", borderRadius: "6px", padding: "0.65rem" }}>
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

          <div style={{ marginTop: "0.85rem", paddingTop: "0.65rem", borderTop: "1px solid #f1f5f9", fontSize: "0.74rem", color: "var(--text-muted)", fontStyle: "italic" }}>
            * Clinical Disclaimer: Observations are computed strictly from patient-logged meals against clinical targets and do not constitute autonomous medical diagnosis. Discuss with your physician or dietitian before altering prescribed regimens.
          </div>
        </Card>
      )}

      {/* ========================================================= */}
      {/* 10. CONSISTENCY CALENDAR (MONTHLY HEATMAP) */}
      {/* ========================================================= */}
      <Card style={{ padding: "1.4rem", background: "#ffffff", border: "1px solid var(--border-color)" }}>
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
            let border = "1px solid #e2e8f0";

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
        <div style={{ display: "flex", alignItems: "center", gap: "1.2rem", fontSize: "0.75rem", color: "var(--text-muted)", flexWrap: "wrap", padding: "0.5rem 0", borderTop: "1px solid #f1f5f9" }}>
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
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "#f1f5f9", border: "1px solid #e2e8f0" }} /> Rest / Unlogged
          </span>
        </div>

        {/* Selected Heatmap Day Details Drawer */}
        {selectedHeatmapDay && (
          <div style={{ background: "#f8fafc", border: "1px solid var(--border-color)", padding: "0.85rem 1.1rem", borderRadius: "8px", fontSize: "0.82rem", marginTop: "0.75rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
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
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "380px" }}>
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
                      border: m.achieved ? "1px solid rgba(16, 185, 129, 0.25)" : "1px solid #e2e8f0",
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
        <Card style={{ padding: "1.35rem", background: "#ffffff", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "380px" }}>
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
                  <div key={insight.id || `${insight.planDate}-${insight.reviewerName}`} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.85rem" }}>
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
                    <div style={{ fontSize: "0.78rem", color: "var(--text-main)", lineHeight: 1.4, background: "#ffffff", padding: "0.55rem 0.75rem", borderRadius: "6px", border: "1px solid #f1f5f9" }}>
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
              <div style={{ padding: "2.5rem 1rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem", background: "#f8fafc", borderRadius: "8px" }}>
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

      {/* ========================================================= */}
      {/* MODAL 1: Record / Edit Weight */}
      {/* ========================================================= */}
      {weightModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "460px", background: "#ffffff", padding: "1.75rem", borderRadius: "14px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-main)" }}>
                <Scale size={20} color="var(--primary)" />
                {editingWeightId ? "Edit Weight Entry" : "Record Weight Measurement"}
              </h3>
              <button
                type="button"
                onClick={() => setWeightModalOpen(false)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveWeight} style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Body Weight (kg) <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="20"
                  max="350"
                  required
                  className="input-field"
                  placeholder="e.g. 70.5"
                  value={weightForm.weightKg}
                  onChange={(e) => setWeightForm((prev) => ({ ...prev, weightKg: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Measurement Date <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="date"
                  required
                  max={todayStr}
                  className="input-field"
                  value={weightForm.measurementDate}
                  onChange={(e) => setWeightForm((prev) => ({ ...prev, measurementDate: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Clinical Note / Circumstance (Optional)
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Morning weigh-in before breakfast"
                  value={weightForm.notes}
                  onChange={(e) => setWeightForm((prev) => ({ ...prev, notes: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                    Waist Circumference (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    className="input-field"
                    placeholder="e.g. 84"
                    value={weightForm.waistCm}
                    onChange={(e) => setWeightForm((prev) => ({ ...prev, waistCm: e.target.value }))}
                    style={{ width: "100%" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                    Hip Circumference (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    className="input-field"
                    placeholder="e.g. 98"
                    value={weightForm.hipCm}
                    onChange={(e) => setWeightForm((prev) => ({ ...prev, hipCm: e.target.value }))}
                    style={{ width: "100%" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setWeightModalOpen(false)}
                  className="btn btn-outline"
                  disabled={submittingWeight}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingWeight}
                >
                  {submittingWeight ? "Saving..." : editingWeightId ? "Update Entry" : "Save Weigh-in"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: Log Water */}
      {/* ========================================================= */}
      {waterModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "440px", background: "#ffffff", padding: "1.75rem", borderRadius: "14px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-main)" }}>
                <Droplet size={20} color="var(--primary)" /> Log Water Intake
              </h3>
              <button
                type="button"
                onClick={() => setWaterModalOpen(false)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveWater} style={{ display: "grid", gap: "0.85rem" }}>
              {/* Quick Volume Selectors */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.4rem" }}>
                  Quick Volume Select
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.4rem" }}>
                  {[250, 500, 750, 1000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setWaterForm((prev) => ({ ...prev, amountMl: amt }))}
                      style={{
                        background: waterForm.amountMl === amt ? "var(--primary, #0284c7)" : "#f8fafc",
                        color: waterForm.amountMl === amt ? "#ffffff" : "var(--text-main)",
                        border: "1px solid var(--border-color)",
                        borderRadius: "6px",
                        padding: "0.45rem 0.25rem",
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        cursor: "pointer"
                      }}
                    >
                      {amt >= 1000 ? `${amt / 1000}L` : `${amt}ml`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Water Volume (ml) <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="number"
                  step="50"
                  min="50"
                  max="5000"
                  required
                  className="input-field"
                  value={waterForm.amountMl}
                  onChange={(e) => setWaterForm((prev) => ({ ...prev, amountMl: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Date <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="date"
                  required
                  max={todayStr}
                  className="input-field"
                  value={waterForm.logDate}
                  onChange={(e) => setWaterForm((prev) => ({ ...prev, logDate: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Post-workout hydration"
                  value={waterForm.notes}
                  onChange={(e) => setWaterForm((prev) => ({ ...prev, notes: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setWaterModalOpen(false)}
                  className="btn btn-outline"
                  disabled={submittingWater}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingWater}
                >
                  {submittingWater ? "Logging..." : "Add Water"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: Delete Confirm */}
      {/* ========================================================= */}
      {deleteConfirmId && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "400px", background: "#ffffff", padding: "1.5rem", borderRadius: "12px" }}>
            <h4 style={{ margin: "0 0 0.5rem 0", fontSize: "1.1rem", fontWeight: 700, color: "#b91c1c" }}>
              Delete Weight Entry?
            </h4>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", margin: "0 0 1rem 0" }}>
              Are you sure you want to remove this measurement? This action cannot be undone.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="btn btn-outline"
                disabled={deletingWeight}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteWeight}
                className="btn"
                style={{ background: "#ef4444", color: "#ffffff", fontWeight: 700 }}
                disabled={deletingWeight}
              >
                {deletingWeight ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
