import { useState, useEffect, useMemo, useCallback } from "react";
import progressService from "../services/progressService";
import { formatISODate } from "../utils/dateUtils";

const getKolkataDate = () => {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
  } catch (_e) {
    return formatISODate(new Date());
  }
};

const subtractDays = (dateStr, days) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - days);
  return formatISODate(date);
};

const MACRO_COLORS = {
  protein: "#0284c7",
  carbs: "#0ea5e9",
  fat: "#6366f1",
  fiber: "#10b981"
};


export default function usePatientProgress() {
  const todayStr = useMemo(() => getKolkataDate(), []);

  // Filter state
  const [periodPreset, setPeriodPreset] = useState("30D"); // "7D", "30D", "3M", "6M", "CUSTOM"
  const [startDate, setStartDate] = useState(() => subtractDays(getKolkataDate(), 29));
  const [endDate, setEndDate] = useState(() => getKolkataDate());

  // Data state
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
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
      const detail = err.response?.data?.message || (err.response?.status ? `HTTP ${err.response.status}` : err.message);
      setError(detail ? `Unable to retrieve progress telemetry (${detail}).` : "Unable to retrieve progress telemetry. Please check your connection and try again.");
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
    setActionError("");
    const w = parseFloat(weightForm.weightKg);
    if (!w || w <= 0 || isNaN(w)) {
      setActionError("Please enter a valid weight in kilograms.");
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
      setActionError(err.response?.data?.message || "Failed to record weight entry.");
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
    setActionError("");
    setDeletingWeight(true);
    try {
      await progressService.deleteMeasurement(deleteConfirmId);
      setDeleteConfirmId(null);
      loadAnalytics(true);
    } catch (err) {
      console.error("Failed to delete measurement", err);
      setActionError(err.response?.data?.message || "Failed to delete measurement entry.");
    } finally {
      setDeletingWeight(false);
    }
  };

  // Handle Water Entry Submit
  const handleSaveWater = async (e) => {
    e.preventDefault();
    setActionError("");
    const amt = parseFloat(waterForm.amountMl);
    if (!amt || amt <= 0 || isNaN(amt)) {
      setActionError("Please select or enter a valid water volume.");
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
      setActionError(err.response?.data?.message || "Failed to log water intake.");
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
      tdee: d.tdeeCalories ?? null,
      bmr: d.bmrCalories ?? null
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


  return {
    todayStr, periodPreset, startDate, setStartDate, endDate, setEndDate, analytics, loading, error, actionError, setActionError, refreshing,
  calorieView, setCalorieView, selectedMacro, setSelectedMacro, adherenceTrendView, setAdherenceTrendView,
  hydrationView, setHydrationView, showWeightHistory, setShowWeightHistory, selectedHeatmapDay, setSelectedHeatmapDay,
  weightModalOpen, setWeightModalOpen, editingWeightId, setEditingWeightId, weightForm, setWeightForm, submittingWeight,
  waterModalOpen, setWaterModalOpen, waterForm, setWaterForm, submittingWater, deleteConfirmId, setDeleteConfirmId, deletingWeight,
  handleSelectPreset, loadAnalytics, handleSaveWeight, handleOpenEditWeight, handleDeleteWeight, handleSaveWater,
  calorieTrendData, macroTrendData, hydrationTrendData, activityTrendData, macroPieData, weightTrendData
  };
}
