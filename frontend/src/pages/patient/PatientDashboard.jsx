import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import api from "../../services/api";
import { Activity, Apple, Droplets, Target, AlertTriangle, ArrowRight, PlusCircle, Flame, Heart, Clock } from "lucide-react";
import Loading from "../../components/common/Loading";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";
import StatusBadge from "../../components/common/StatusBadge";
import ProgressRing from "../../components/common/ProgressRing";

export default function PatientDashboard() {
  const { t } = useTranslation();
  const [twinData, setTwinData] = useState(null);
  const [streak, setStreak] = useState(null);
  const [recentFoods, setRecentFoods] = useState([]);
  const [favoriteFoods, setFavoriteFoods] = useState([]);
  const [quickLogMsg, setQuickLogMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTwin = async () => {
    setLoading(true);
    setError("");
    try {
      const [twinRes, streakRes, recentRes, favRes] = await Promise.allSettled([
        api.get("/digital-twin"),
        api.get("/food-logs/streak"),
        api.get("/food-logs/recent?limit=5"),
        api.get("/food/favorites"),
      ]);
      const data = twinRes.status === "fulfilled" ? twinRes.value.data?.data || twinRes.value.data : null;
      setTwinData(data || null);
      if (!data) setError("Nutrition telemetry is not initialized yet.");
      if (streakRes.status === "fulfilled") setStreak(streakRes.value.data?.data || null);
      if (recentRes.status === "fulfilled") setRecentFoods(recentRes.value.data?.data || []);
      if (favRes.status === "fulfilled") setFavoriteFoods(favRes.value.data?.data || []);
    } catch {
      setTwinData(null);
      setError("Unable to load your nutrition dashboard.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogFood = async (item) => {
    try {
      await api.post("/food-logs", {
        foodItemId: item.foodItemId || item.id,
        foodName: item.foodName || item.name,
        quantityG: item.quantityG || item.servingSizeG || 100,
        mealType: "SNACK",
      });
      setQuickLogMsg(`Logged ${item.foodName || item.name} quickly!`);
      fetchTwin();
    } catch (_err) {
      setQuickLogMsg("Unable to quick-log item.");
    }
  };

  useEffect(() => {
    fetchTwin();
  }, []);

  if (loading) return <Loading message="Loading Nutrition Profile..." />;
  if (error && !twinData) return <ErrorState title="Dashboard Unavailable" message={error} onRetry={fetchTwin} />;
  if (!twinData) {
    return (
      <EmptyState
        title="Patient Nutrition Overview"
        description="Log your first meal to initialize personalized calorie, protein, and hydration telemetry."
        action={<Link to="/patient/diet-plan" className="btn btn-primary"><PlusCircle size={18} /> Go to Diet Plan</Link>}
      />
    );
  }

  const targetCalories = twinData.targetCalories;
  const targetProtein = twinData.targetProteinG;
  const targetWater = twinData.targetWaterMl;
  const hasPlan = targetCalories != null || targetProtein != null || targetWater != null;
  const calorieProgress = targetCalories > 0 ? Math.min(100, ((twinData.avgDailyCalories || 0) / targetCalories) * 100) : 0;
  const proteinProgress = targetProtein > 0 ? Math.min(100, ((twinData.avgDailyProteinG || 0) / targetProtein) * 100) : 0;
  const waterProgress = targetWater > 0 ? Math.min(100, ((twinData.avgDailyWaterMl || 0) / targetWater) * 100) : 0;

  const intakeChartData = [
    { metric: "Calories (%)", percent: Math.round(calorieProgress) },
    { metric: "Protein (%)", percent: Math.round(proteinProgress) },
    { metric: "Hydration (%)", percent: Math.round(waterProgress) },
    { metric: "Reality Score", percent: Math.round(Number(twinData.latestRealityScore) || 0) },
  ];

  return (
    <div className="ns-page-stack">
      <div className="ns-page-head">
        <div>
          <h1 className="ns-page-title">{t("patient.welcomeTitle")}</h1>
          <p className="ns-page-sub">
            Monitor daily nutrition targets, hydration progress, and clinical plan feasibility.
          </p>
        </div>
        <div className="ns-action-row">
          {streak && (
            <span className="ns-chip ns-chip-success" title={`${t("patient.longestStreak")}: ${streak.longestStreakDays || 0}`}>
              <Flame size={14} /> {streak.currentStreakDays || 0} {t("patient.streakDays")}
            </span>
          )}
          <Link to="/patient/food-logging" className="btn btn-primary">
            <PlusCircle size={17} /> Log Food &amp; Water
          </Link>
          <Link to="/patient/nutrition-targets" className="btn btn-outline">
            {t("nav.nutritionTargets")} <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {quickLogMsg && (
        <div className="ns-alert ns-alert-success">{quickLogMsg}</div>
      )}

      {/* KPI Nutrition Cards with Progress Rings */}
      <div className="ns-stat-grid">
        <div className="ns-card">
          <div className="ns-stat-head">
            <div>
              <p className="ns-page-sub" style={{ fontWeight: 700, textTransform: "uppercase" }}>Daily Calories</p>
              <h3 className="ns-stat-value">{Math.round(twinData.avgDailyCalories || 0)} <span className="ns-page-sub">kcal</span></h3>
              <p className="ns-page-sub">Target: {targetCalories != null ? `${targetCalories} kcal` : "Not set"}</p>
            </div>
            <ProgressRing percent={calorieProgress} size={74} color="var(--ns-primary)" label={`${Math.round(calorieProgress)}%`} />
          </div>
          <StatusBadge status={calorieProgress >= 80 ? "COMPLETED" : "IN_PROGRESS"} size="sm">
            <Activity size={12} /> {calorieProgress >= 80 ? "On Track" : "In Progress"}
          </StatusBadge>
        </div>

        <div className="ns-card">
          <div className="ns-stat-head">
            <div>
              <p className="ns-page-sub" style={{ fontWeight: 700, textTransform: "uppercase" }}>Protein Intake</p>
              <h3 className="ns-stat-value">{Math.round(twinData.avgDailyProteinG || 0)} <span className="ns-page-sub">g</span></h3>
              <p className="ns-page-sub">Target: {targetProtein != null ? `${targetProtein} g` : "Not set"}</p>
            </div>
            <ProgressRing percent={proteinProgress} size={74} color="var(--ns-success)" label={`${Math.round(proteinProgress)}%`} />
          </div>
          <StatusBadge variant="success" size="sm">
            <Apple size={12} /> Muscle & Recovery
          </StatusBadge>
        </div>

        <div className="ns-card">
          <div className="ns-stat-head">
            <div>
              <p className="ns-page-sub" style={{ fontWeight: 700, textTransform: "uppercase" }}>Hydration</p>
              <h3 className="ns-stat-value">{Math.round(twinData.avgDailyWaterMl || 0)} <span className="ns-page-sub">ml</span></h3>
              <p className="ns-page-sub">Target: {targetWater != null ? `${targetWater} ml` : "Not set"}</p>
            </div>
            <ProgressRing percent={waterProgress} size={74} color="var(--ns-accent)" label={`${Math.round(waterProgress)}%`} />
          </div>
          <StatusBadge variant="info" size="sm">
            <Droplets size={12} /> Fluid Balance
          </StatusBadge>
        </div>

        <div className="ns-card">
          <div className="ns-stat-head">
            <div>
              <p className="ns-page-sub" style={{ fontWeight: 700, textTransform: "uppercase" }}>Reality Score</p>
              <h3 className="ns-stat-value">{twinData.latestRealityScore ?? "—"}</h3>
              <p className="ns-page-sub">{twinData.realityScoreInterpretation || "Plan Feasibility Index"}</p>
            </div>
            <div className="ns-stat-icon"><Target size={22} /></div>
          </div>
          <StatusBadge variant={twinData.latestRealityScore >= 70 ? "success" : "warning"} size="sm">
            {twinData.latestRealityScore != null ? "Clinically Evaluated" : "Pending Score"}
          </StatusBadge>
        </div>
      </div>

      {/* Chart + Plan Overview */}
      <div className="ns-dash-split">
        <div className="ns-card">
          <h3 style={{ margin: "0 0 1rem 0", fontSize: "1.1rem" }}>Target Attainment Overview</h3>
          <div style={{ width: "100%", height: "230px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={intakeChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ns-border)" />
                <XAxis dataKey="metric" tick={{ fill: "var(--ns-text-muted)", fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "var(--ns-text-muted)", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="percent" fill="var(--ns-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ns-card" style={{ display: "flex", flexDirection: "column", gap: "1rem", justifyContent: "space-between" }}>
          <div>
            <div className="ns-card-header" style={{ marginBottom: "0.75rem" }}>
              <h3 className="ns-card-title">Current Prescribed Protocol</h3>
              <StatusBadge status={hasPlan ? "ACTIVE" : "PENDING"}>{hasPlan ? "Active Plan" : "No Plan"}</StatusBadge>
            </div>
            {hasPlan ? (
              <p className="ns-page-sub" style={{ lineHeight: 1.6 }}>
                Your clinical nutrition targets are calibrated against your physician and dietitian protocol.
              </p>
            ) : (
              <p className="ns-page-sub">No custom plan assigned yet. Consult with your registered dietitian.</p>
            )}
          </div>

          <div className="ns-item-card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, fontSize: "0.9rem" }}>
              <AlertTriangle size={16} color="var(--ns-warning)" /> Adherence Barriers
            </div>
            {twinData.totalBarriers > 0 ? (
              <p className="ns-page-sub">
                {twinData.totalBarriers} recorded • Focus: {twinData.dominantBarrier || "Schedule Variance"}
              </p>
            ) : (
              <p className="ns-page-sub">No critical barriers reported in the active window.</p>
            )}
          </div>

          <div className="ns-action-row">
            <Link to="/patient/diet-plan" className="btn btn-outline">Inspect Meal Schedules</Link>
            <Link to="/patient/hotel/menu" className="btn btn-primary">Order Curated Meals</Link>
          </div>
        </div>
      </div>

      {/* Favorites & Recent Foods for Quick Logging */}
      {(recentFoods.length > 0 || favoriteFoods.length > 0) && (
        <div className="ns-card" style={{ display: "grid", gap: "0.85rem" }}>
          <h3 className="ns-card-title" style={{ margin: 0 }}>{t("patient.quickLog")} — {t("patient.favoriteFoods")} &amp; {t("patient.recentFoods")}</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
            {favoriteFoods.map((f) => (
              <button
                key={`fav-${f.id}`}
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleQuickLogFood(f)}
              >
                <Heart size={13} color="#ef4444" /> + {f.name} ({Math.round(f.caloriesPer100g || 0)} kcal/100g)
              </button>
            ))}
            {recentFoods.map((r, i) => (
              <button
                key={`rec-${i}`}
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleQuickLogFood(r)}
              >
                <Clock size={13} color="var(--primary)" /> + {r.foodName} ({Math.round(r.calories || 0)} kcal)
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
