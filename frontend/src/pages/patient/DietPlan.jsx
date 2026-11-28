import { useState, useEffect, useMemo, useCallback, Fragment } from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  Repeat, 
  Utensils, 
  ShieldCheck, 
  ShieldAlert, 
  Edit3,
  Plus,
  Trash2,
  Search,
  Clock,
  XCircle,
  History,
  ClipboardCheck,
  FileText,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import api from "../../services/api";
import Card from "../../components/common/Card";
import EmptyState from "../../components/common/EmptyState";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";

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

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const SERVING_UNITS = [
  { label: "Grams (g)", value: "g" },
  { label: "Handful (~28g)", value: "handful" },
  { label: "Tablespoon (~15g)", value: "tbsp" },
  { label: "Teaspoon (~5g)", value: "tsp" },
  { label: "Piece / Whole Fruit", value: "piece" },
  { label: "Cup (~240g)", value: "cup" },
];

const MEAL_CATEGORIES = [
  { label: "Early Morning", value: "EARLY_MORNING" },
  { label: "Breakfast", value: "BREAKFAST" },
  { label: "Mid-Morning Snack", value: "MID_MORNING" },
  { label: "Lunch", value: "LUNCH" },
  { label: "Evening Snack", value: "EVENING_SNACK" },
  { label: "Dinner", value: "DINNER" },
  { label: "Bedtime Snack", value: "BEDTIME" },
  { label: "Extra / Add-on", value: "ADDITIONAL" },
];

const formatMealType = (type) => {
  if (!type) return "";
  const map = {
    EARLY_MORNING: "Early Morning",
    BREAKFAST: "Breakfast",
    MID_MORNING: "Mid-Morning Snack",
    LUNCH: "Lunch",
    EVENING_SNACK: "Evening Snack",
    DINNER: "Dinner",
    BEDTIME: "Bedtime Snack",
    ADDITIONAL: "Additional Food"
  };
  return map[type] || type.replace(/_/g, " ");
};

const cleanMealName = (name) => {
  if (!name) return "";
  return String(name).replace(/^Day\s*\d+\s*([•\-–—:.]\s*)?/i, "").trim();
};

const formatScheduledTime = (timeStr) => {
  if (!timeStr) return "";
  const trimmed = String(timeStr).trim();
  if (trimmed.includes("IST")) return trimmed;
  // If it matches 24-hr format like "06:30" or "14:30"
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    let hours = parseInt(match24[1], 10);
    const mins = match24[2];
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    const padHours = String(hours).padStart(2, "0");
    return `${padHours}:${mins} ${ampm} IST`;
  }
  return `${trimmed} IST`;
};

const formatReviewDateTime = (dtStr) => {
  if (!dtStr) return "";
  try {
    const d = new Date(dtStr);
    return d.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }) + " IST";
  } catch (_e) {
    return dtStr;
  }
};

const formatDateDisplay = (dateStr) => {
  if (!dateStr) return "";
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  } catch (_e) {
    return dateStr;
  }
};

const formatClinicianDisplay = (name, role) => {
  if (!name) return "";
  let cleanName = name.trim();
  // Strip any trailing role in parenthesis if already present in name
  cleanName = cleanName.replace(/\s*\((Doctor|Dietitian|Clinician|Medical Administrator|Admin)\)$/i, "").trim();

  const roleNormalized = (role || "").toUpperCase();
  let title = cleanName;
  if (roleNormalized === "DOCTOR") {
    if (!cleanName.toLowerCase().startsWith("dr.") && !cleanName.toLowerCase().startsWith("dr ")) {
      title = `Dr. ${cleanName}`;
    }
  }
  const roleLabel = roleNormalized === "DOCTOR" 
    ? "Doctor" 
    : roleNormalized === "DIETITIAN" 
      ? "Dietitian" 
      : roleNormalized === "ADMIN" 
        ? "Medical Administrator" 
        : role ? (role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()) : "";

  return roleLabel ? `${title} (${roleLabel})` : title;
};

export default function DietPlan() {
  const todayStr = useMemo(() => getKolkataDate(), []);
  
  // Date & Calendar Navigation State
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [viewYear, setViewYear] = useState(() => Number(todayStr.split("-")[0]));
  const [viewMonth, setViewMonth] = useState(() => Number(todayStr.split("-")[1])); // 1-12

  // Remote Data State
  const [calendarMonth, setCalendarMonth] = useState(null);
  const [dateMeals, setDateMeals] = useState([]);
  const [dateFoodLogs, setDateFoodLogs] = useState([]);
  const [activePlan, setActivePlan] = useState(null);
  const [profile, setProfile] = useState(null);
  const [nutritionReqs, setNutritionReqs] = useState(null);

  // Loading & Feedback States
  const [loadingMonth, setLoadingMonth] = useState(true);
  const [loadingDateMeals, setLoadingDateMeals] = useState(false);
  const [dailyReview, setDailyReview] = useState(null);
  const [_loadingDailyReview, setLoadingDailyReview] = useState(false);
  const [showDailyHistory, setShowDailyHistory] = useState(false);
  const [expandedItems, setExpandedItems] = useState({});

  const toggleItemExpand = useCallback((itemKey) => {
    setExpandedItems(prev => ({
      ...prev,
      [itemKey]: !prev[itemKey]
    }));
  }, []);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [regeneratingDate, setRegeneratingDate] = useState(false);
  const [trackingLoading, setTrackingLoading] = useState({});
  const [pageError, setPageError] = useState("");
  const [successBanner, setSuccessBanner] = useState("");

  // Modals State
  const [genModalOpen, setGenModalOpen] = useState(false);
  const [genStartDate, setGenStartDate] = useState(todayStr);

  const [replaceModalMeal, setReplaceModalMeal] = useState(null);
  const [replaceFoodName, setReplaceFoodName] = useState("");
  const [replaceReason, setReplaceReason] = useState("");

  const [editMealModal, setEditMealModal] = useState(null);
  const [editMealForm, setEditMealForm] = useState({
    mealName: "",
    scheduledTime: "",
    cookingInstructions: "",
    notes: ""
  });
  const [savingMealEdit, setSavingMealEdit] = useState(false);

  // Add Extra Food Modal State
  const [addFoodModalOpen, setAddFoodModalOpen] = useState(false);
  const [editingLogId, setEditingLogId] = useState(null);
  const [foodSearchQuery, setFoodSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchingFoods, setSearchingFoods] = useState(false);
  const [selectedFoodItem, setSelectedFoodItem] = useState(null);
  const [addFoodForm, setAddFoodForm] = useState({
    foodName: "",
    quantity: "",
    unit: "",
    mealType: "",
    logTime: "",
    notes: ""
  });
  const [calcPreview, setCalcPreview] = useState(null);
  const [savingAddFood, setSavingAddFood] = useState(false);

  // Approval Modal State (Dietitian)
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState("");
  const [approving, setApproving] = useState(false);

  // Versioning & Clinical Review Workflow States
  const [_planVersions, setPlanVersions] = useState([]);
  const [reviewLogs, setReviewLogs] = useState([]);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [resubmitModalOpen, setResubmitModalOpen] = useState(false);
  const [resubmitNotes, setResubmitNotes] = useState("");
  const [resubmitting, setResubmitting] = useState(false);

  // Current User Role
  const currentUser = useMemo(() => {
    try {
      const s = localStorage.getItem("user");
      return s ? JSON.parse(s) : null;
    } catch (_e) {
      return null;
    }
  }, []);
  const isDietitian = currentUser?.role === "DIETITIAN";
  const isAdmin = currentUser?.role === "ADMIN";

  // Patient Allergens List
  const patientAllergens = useMemo(() => {
    if (!profile?.allergies) return [];
    if (Array.isArray(profile.allergies)) return profile.allergies;
    return profile.allergies.split(/[,;\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
  }, [profile]);

  // Fetch Month Calendar Grid Summary
  const fetchCalendarData = useCallback(async (year, month) => {
    setLoadingMonth(true);
    setPageError("");
    try {
      const res = await api.get(`/nutrition/diet-plans/calendar?year=${year}&month=${month}`);
      const data = res.data?.data || res.data;
      setCalendarMonth(data);
    } catch (err) {
      console.error("Failed to fetch calendar month data", err);
      setPageError(err.response?.data?.message || "Failed to load calendar summary.");
    } finally {
      setLoadingMonth(false);
    }
  }, []);

  // Fetch Plan Versions & Reviews
  const fetchPlanMeta = useCallback(async (planId, patientId) => {
    if (patientId) {
      try {
        const res = await api.get(`/nutrition/diet-plans/patient/${patientId}/versions`);
        const list = res.data?.data || res.data || [];
        setPlanVersions(Array.isArray(list) ? list : []);
      } catch (_e) {
        setPlanVersions([]);
      }
    }
    if (planId) {
      try {
        const res = await api.get(`/nutrition/diet-plans/${planId}/reviews`);
        const list = res.data?.data || res.data || [];
        setReviewLogs(Array.isArray(list) ? list : []);
      } catch (_e) {
        setReviewLogs([]);
      }
    }
  }, []);

  // Fetch Meals and Extra Food Logs for Specific Date
  const fetchMealsForDate = useCallback(async (date) => {
    setLoadingDateMeals(true);
    setLoadingDailyReview(true);
    try {
      const [mealsRes, logsRes, planRes, reqRes, reviewRes] = await Promise.allSettled([
        api.get(`/nutrition/diet-plans/date/${date}`),
        api.get(`/food-logs/date/${date}`),
        api.get("/nutrition/diet-plans/active"),
        api.get("/nutrition/requirements/my"),
        api.get(`/nutrition/diet-plans/daily-review/${date}`)
      ]);

      if (mealsRes.status === "fulfilled") {
        const mList = mealsRes.value.data?.data || mealsRes.value.data || [];
        setDateMeals(Array.isArray(mList) ? mList : []);
      } else {
        setDateMeals([]);
      }

      if (logsRes.status === "fulfilled") {
        const lList = logsRes.value.data?.data || logsRes.value.data || [];
        setDateFoodLogs(Array.isArray(lList) ? lList : []);
      } else {
        setDateFoodLogs([]);
      }

      if (planRes.status === "fulfilled") {
        const pList = planRes.value.data?.data || planRes.value.data;
        let selectedPlan = null;
        if (Array.isArray(pList) && pList.length > 0) {
          selectedPlan = pList[0];
          setActivePlan(pList[0]);
        } else if (pList && !Array.isArray(pList)) {
          selectedPlan = pList;
          setActivePlan(pList);
        }
        if (selectedPlan) {
          fetchPlanMeta(selectedPlan.id, selectedPlan.patientUserId);
        }
      }

      if (reqRes.status === "fulfilled") {
        const rData = reqRes.value.data?.data || reqRes.value.data;
        if (rData) {
          setNutritionReqs(rData);
        }
      }

      if (reviewRes.status === "fulfilled") {
        const revData = reviewRes.value.data?.data || reviewRes.value.data;
        setDailyReview(revData || null);
      } else {
        setDailyReview(null);
      }
    } catch (err) {
      console.error("Failed to fetch data for date", date, err);
    } finally {
      setLoadingDateMeals(false);
      setLoadingDailyReview(false);
    }
  }, [fetchPlanMeta]);

  // Fetch Patient Profile & Approved Requirements
  const fetchProfile = useCallback(async () => {
    try {
      const [profRes, reqRes] = await Promise.allSettled([
        api.get("/patients/profile"),
        api.get("/nutrition/requirements/my")
      ]);
      if (profRes.status === "fulfilled") {
        setProfile(profRes.value.data?.data || profRes.value.data || null);
      }
      if (reqRes.status === "fulfilled") {
        const rData = reqRes.value.data?.data || reqRes.value.data;
        if (rData) {
          setNutritionReqs(rData);
        }
      }
    } catch (_e) {
      /* ignore */
    }
  }, []);

  // Switch Selected Plan Version
  const _handleSelectVersion = async (versionPlanId) => {
    try {
      setLoadingDateMeals(true);
      const res = await api.get(`/nutrition/diet-plans/${versionPlanId}`);
      const planData = res.data?.data || res.data;
      if (planData) {
        setActivePlan(planData);
        if (planData.id) {
          fetchPlanMeta(planData.id, planData.patientUserId || profile?.userId);
        }
        fetchMealsForDate(selectedDate);
      }
    } catch (err) {
      console.error("Failed to load plan version", err);
    } finally {
      setLoadingDateMeals(false);
    }
  };

  // Patient Resubmits Plan After Changes Requested
  const handleResubmitPlan = async () => {
    if (!activePlan?.id) return;
    setResubmitting(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/resubmit`, {
        notes: resubmitNotes || "Plan updated and resubmitted for clinical approval"
      });
      const updated = res.data?.data || res.data;
      setActivePlan(updated);
      setSuccessBanner("Your diet plan has been successfully resubmitted to your clinician for review!");
      setResubmitModalOpen(false);
      fetchMealsForDate(selectedDate);
      if (updated.id) {
        fetchPlanMeta(updated.id, updated.patientUserId || profile?.userId);
      }
    } catch (err) {
      console.error("Failed to resubmit plan", err);
      alert(err.response?.data?.message || "Failed to resubmit plan.");
    } finally {
      setResubmitting(false);
    }
  };

  // Initial Load
  useEffect(() => {
    fetchProfile();
    fetchCalendarData(viewYear, viewMonth);
  }, [fetchProfile, fetchCalendarData, viewYear, viewMonth]);

  // Load Meals when selected date changes
  useEffect(() => {
    if (selectedDate) {
      fetchMealsForDate(selectedDate);
    }
  }, [selectedDate, fetchMealsForDate]);

  // Month Navigation
  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear(prev => prev - 1);
      setViewMonth(12);
    } else {
      setViewMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear(prev => prev + 1);
      setViewMonth(1);
    } else {
      setViewMonth(prev => prev + 1);
    }
  };

  const handleJumpToToday = () => {
    const [y, m] = todayStr.split("-").map(Number);
    setViewYear(y);
    setViewMonth(m);
    setSelectedDate(todayStr);
  };

  // Generate 30-Day Real AI Plan
  const handleGenerate30DayPlan = async () => {
    setGeneratingAi(true);
    setGenModalOpen(false);
    setSuccessBanner("");
    setPageError("");

    try {
      const res = await api.post(
        `/nutrition/diet-plans/generate-ai?durationDays=30&startDate=${genStartDate}`
      );
      const generated = res.data?.data || res.data;
      if (generated) {
        setActivePlan(generated);
        setSuccessBanner(
          `Successfully generated your 30-Day AI Personalized Indian Diet Calendar starting ${genStartDate}!`
        );
        const [startY, startM] = genStartDate.split("-").map(Number);
        setViewYear(startY);
        setViewMonth(startM);
        setSelectedDate(genStartDate);
        await fetchCalendarData(startY, startM);
        await fetchMealsForDate(genStartDate);
      }
    } catch (err) {
      console.error("AI Plan Generation failed", err);
      const msg = err.response?.data?.message || err.message || "Failed to generate AI diet plan.";
      setPageError(`AI Generation Error: ${msg}. If the AI provider is unavailable, please check your network or API keys.`);
    } finally {
      setGeneratingAi(false);
    }
  };

  // Single Date Real AI Regeneration
  const handleRegenerateDate = async () => {
    if (!selectedDate) return;
    setRegeneratingDate(true);
    setSuccessBanner("");
    setPageError("");

    try {
      const res = await api.post(`/nutrition/diet-plans/generate-date?date=${selectedDate}`);
      const updated = res.data?.data || res.data;
      if (updated) {
        setActivePlan(updated);
        setSuccessBanner(`Regenerated varied Indian meals for ${selectedDate}. Preceding and succeeding days remain unchanged.`);
        await fetchCalendarData(viewYear, viewMonth);
        await fetchMealsForDate(selectedDate);
      }
    } catch (err) {
      console.error("Single date regeneration failed", err);
      setPageError(err.response?.data?.message || "Failed to regenerate meals for this date.");
    } finally {
      setRegeneratingDate(false);
    }
  };

  // Track Meal Status (Eaten as Planned, Replaced, Skipped, Reset)
  const handleTrackMeal = async (mealId, status, extra = {}) => {
    setTrackingLoading(prev => ({ ...prev, [mealId]: true }));
    try {
      const payload = {
        trackingStatus: status,
        actualFood: extra.actualFood || null,
        deviationReason: extra.deviationReason || null
      };
      await api.post(`/nutrition/diet-plans/meals/${mealId}/track`, payload);
      
      setDateMeals(prev => prev.map(m => {
        if (m.id === mealId) {
          return {
            ...m,
            trackingStatus: status,
            isEaten: status === "COMPLETED" || status === "REPLACED",
            actualFood: extra.actualFood || (status === "COMPLETED" ? cleanMealName(m.mealName) : null),
            deviationReason: extra.deviationReason || null
          };
        }
        return m;

      }));

      fetchCalendarData(viewYear, viewMonth);
      setSuccessBanner(
        status === "COMPLETED" ? "Meal marked as eaten as planned!" :
        status === "REPLACED" ? "Substituted meal tracked with deviation reason." :
        status === "SKIPPED" ? "Meal marked as skipped." : "Meal status reset."
      );
      setTimeout(() => setSuccessBanner(""), 4000);
    } catch (err) {
      console.error("Failed to track meal", err);
      alert(err.response?.data?.message || "Failed to update meal tracking.");
    } finally {
      setTrackingLoading(prev => ({ ...prev, [mealId]: false }));
      setReplaceModalMeal(null);
    }
  };

  // Save Meal Edit Details

  const handleSaveMealEdit = async (e) => {
    e.preventDefault();
    if (!editMealModal) return;
    setSavingMealEdit(true);

    try {
      await api.put(`/nutrition/diet-plans/meals/${editMealModal.id}/details`, editMealForm);
      setDateMeals(prev => prev.map(m => {
        if (m.id === editMealModal.id) {
          return {
            ...m,
            mealName: editMealForm.mealName,
            scheduledTime: editMealForm.scheduledTime,
            cookingInstructions: editMealForm.cookingInstructions,
            notes: editMealForm.notes
          };
        }
        return m;
      }));
      setEditMealModal(null);
      setSuccessBanner("Meal details successfully updated!");
      setTimeout(() => setSuccessBanner(""), 4000);
    } catch (err) {
      console.error("Failed to update meal", err);
      alert(err.response?.data?.message || "Failed to update meal details.");
    } finally {
      setSavingMealEdit(false);
    }
  };

  // Search Food Database for "Add Food"
  useEffect(() => {
    if (!foodSearchQuery || foodSearchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingFoods(true);
      try {
        const res = await api.get(`/food?query=${encodeURIComponent(foodSearchQuery.trim())}&size=8`);
        const items = res.data?.data?.content || res.data?.content || res.data?.data || [];
        setSearchResults(Array.isArray(items) ? items : []);
      } catch (_e) {
        setSearchResults([]);
      } finally {
        setSearchingFoods(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [foodSearchQuery]);

  // Recalculate preview when quantity or food changes in Add Food modal
  useEffect(() => {
    if ((!addFoodForm.foodName && !selectedFoodItem) || !addFoodForm.quantity) {
      setCalcPreview(null);
      return;
    }
    const calc = async () => {
      try {
        const payload = {
          foodItemId: selectedFoodItem?.id || null,
          foodName: selectedFoodItem?.name || addFoodForm.foodName,
          quantity: Number(addFoodForm.quantity) || 0,
          unit: addFoodForm.unit || "g"
        };
        const res = await api.post("/food/calculate", payload);
        setCalcPreview(res.data?.data || res.data || null);
      } catch (_e) {
        // Fallback calculation for custom entry
        const q = Number(addFoodForm.quantity) || 0;
        if (q > 0) {
          setCalcPreview({
            calculatedGrams: q,
            calories: Math.round(q * 1.5),
            proteinG: Math.round(q * 0.1 * 10) / 10,
            carbsG: Math.round(q * 0.2 * 10) / 10,
            fatG: Math.round(q * 0.05 * 10) / 10,
            fiberG: Math.round(q * 0.03 * 10) / 10,
            sodiumMg: 15,
            unmatched: true
          });
        } else {
          setCalcPreview(null);
        }
      }
    };
    calc();
  }, [selectedFoodItem, addFoodForm.foodName, addFoodForm.quantity, addFoodForm.unit]);

  // Save Extra Food Entry (POST or PUT /api/food-logs)
  const handleSaveAddFood = async (e) => {
    e.preventDefault();
    setSavingAddFood(true);

    try {
      const foodName = selectedFoodItem?.name || addFoodForm.foodName;
      if (!foodName) {
        alert("Please select or enter a food name.");
        setSavingAddFood(false);
        return;
      }

      const payload = {
        foodItemId: selectedFoodItem?.id || null,
        foodName: foodName,
        logDate: selectedDate,
        logTime: addFoodForm.logTime ? (addFoodForm.logTime.length === 5 ? `${addFoodForm.logTime}:00` : addFoodForm.logTime) : null,
        mealType: addFoodForm.mealType || "EVENING_SNACK",
        quantityG: calcPreview?.calculatedGrams || Number(addFoodForm.quantity) || 25,
        calories: calcPreview?.calories || null,
        proteinG: calcPreview?.proteinG || null,
        carbsG: calcPreview?.carbsG || null,
        fatG: calcPreview?.fatG || null,
        fiberG: calcPreview?.fiberG || null,
        notes: addFoodForm.notes?.trim() || null
      };

      if (editingLogId) {
        await api.put(`/food-logs/${editingLogId}`, payload);
        setSuccessBanner(`Updated food entry '${foodName}'.`);
      } else {
        await api.post("/food-logs", payload);
        setSuccessBanner(`Added ${addFoodForm.quantity || 25}${addFoodForm.unit || "g"} of '${foodName}' to today's actual intake.`);
      }

      setAddFoodModalOpen(false);
      setEditingLogId(null);
      setSelectedFoodItem(null);
      setFoodSearchQuery("");
      setAddFoodForm({ foodName: "", quantity: "", unit: "", mealType: "", logTime: "", notes: "" });

      // Refresh date meals & food logs
      await fetchMealsForDate(selectedDate);
      await fetchCalendarData(viewYear, viewMonth);
      setTimeout(() => setSuccessBanner(""), 4000);
    } catch (err) {
      console.error("Failed to save food log", err);
      alert(err.response?.data?.message || "Failed to save food entry.");
    } finally {
      setSavingAddFood(false);
    }
  };

  // Delete Extra Food Entry
  const handleDeleteFoodLog = async (logId, name) => {
    if (!window.confirm(`Remove '${name}' from today's intake?`)) return;
    try {
      await api.delete(`/food-logs/${logId}`);
      setDateFoodLogs(prev => prev.filter(l => l.id !== logId));
      fetchCalendarData(viewYear, viewMonth);
      setSuccessBanner(`Removed extra food entry.`);
      setTimeout(() => setSuccessBanner(""), 3000);
    } catch (err) {
      console.error("Failed to delete food log", err);
      alert("Failed to delete food entry.");
    }
  };

  // Open Edit for Extra Food
  const handleOpenEditFoodLog = (log) => {
    setEditingLogId(log.id);
    setSelectedFoodItem(log.foodItemId ? { id: log.foodItemId, name: log.foodName } : null);
    setFoodSearchQuery(log.foodName);
    setAddFoodForm({
      foodName: log.foodName,
      quantity: log.quantityG || "",
      unit: "g",
      mealType: log.mealType || "",
      logTime: log.logTime ? log.logTime.slice(0, 5) : "",
      notes: log.notes || ""
    });
    setAddFoodModalOpen(true);
  };

  // Approve Plan (Dietitian)
  const handleApprovePlan = async () => {
    if (!activePlan?.id) return;
    setApproving(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/approve`, {
        approved: true,
        notes: approvalNotes.trim() || "Clinically reviewed and approved for patient implementation."
      });
      const approved = res.data?.data || res.data;
      setActivePlan(approved);
      setApprovalModalOpen(false);
      setSuccessBanner("Clinical 30-Day Diet Plan Approved! Active for patient implementation.");
      fetchCalendarData(viewYear, viewMonth);
    } catch (err) {
      console.error("Failed to approve plan", err);
      alert(err.response?.data?.message || "Failed to approve plan.");
    } finally {
      setApproving(false);
    }
  };

  // Build Calendar Days Grid
  const calendarGrid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth - 1, 1);
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const dayOfWeek = (firstDay.getDay() + 6) % 7;

    const dayMap = {};
    if (calendarMonth?.days) {
      calendarMonth.days.forEach(d => {
        if (d.date) dayMap[d.date] = d;
      });
    }

    const cells = [];
    for (let i = 0; i < dayOfWeek; i++) {
      cells.push({ isPadding: true, key: `pad-${i}` });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const summary = dayMap[dateStr] || {
        date: dateStr,
        hasPlan: false,
        trackingStatus: "NONE",
        mealCount: 0,
        completedMealCount: 0,
        totalCalories: 0
      };

      cells.push({
        isPadding: false,
        key: dateStr,
        dayNumber: d,
        dateStr,
        isToday: dateStr === todayStr,
        isSelected: dateStr === selectedDate,
        summary
      });
    }

    return cells;
  }, [viewYear, viewMonth, calendarMonth, todayStr, selectedDate]);

  // Target Nutrition dynamically from approved requirements or active plan
  const targetCalories = nutritionReqs?.caloriesTarget || activePlan?.targetCalories || profile?.targetDailyCalories || 2000;
  const targetProtein = nutritionReqs?.proteinGTarget || activePlan?.targetProteinG || 65;
  const targetCarbs = nutritionReqs?.carbsGTarget || activePlan?.targetCarbsG || 250;
  const targetFat = nutritionReqs?.fatGTarget || activePlan?.targetFatG || 55;
  const targetFiber = nutritionReqs?.fiberGTarget || activePlan?.targetFiberG || 30;
  const targetWaterMl = nutritionReqs?.waterMlTarget || activePlan?.targetWaterMl || profile?.targetDailyWaterMl || 2500;

  // A. PLANNED NUTRITION: Sum of all items in prescribed meals for this date
  const plannedNutrition = useMemo(() => {
    let calories = 0, protein = 0, carbs = 0, fat = 0, fiber = 0, sodium = 0;
    dateMeals.forEach(meal => {
      if (meal.items && Array.isArray(meal.items)) {
        meal.items.forEach(it => {
          calories += Number(it.calories) || 0;
          protein += Number(it.proteinG) || 0;
          carbs += Number(it.carbsG) || 0;
          fat += Number(it.fatG) || 0;
          fiber += Number(it.fiberG) || 0;
          sodium += Number(it.sodiumMg) || 0;
        });
      }
    });
    return {
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      fiber: Math.round(fiber * 10) / 10,
      sodium: Math.round(sodium)
    };
  }, [dateMeals]);

  // B. ACTUAL NUTRITION:
  // Prescribed meals marked COMPLETED -> add meal items
  // Prescribed meals marked REPLACED -> add meal items (actual food)
  // Skipped meals -> 0 (NOT consumed)
  // Unlogged meals -> 0 (NOT consumed)
  // Plus ALL additional food logs logged on this date
  const actualNutrition = useMemo(() => {
    let calories = 0, protein = 0, carbs = 0, fat = 0, fiber = 0, sodium = 0;

    dateMeals.forEach(meal => {
      const status = meal.trackingStatus || "PENDING";
      if (status === "COMPLETED" || status === "REPLACED") {
        if (meal.items && Array.isArray(meal.items)) {
          meal.items.forEach(it => {
            calories += Number(it.calories) || 0;
            protein += Number(it.proteinG) || 0;
            carbs += Number(it.carbsG) || 0;
            fat += Number(it.fatG) || 0;
            fiber += Number(it.fiberG) || 0;
            sodium += Number(it.sodiumMg) || 0;
          });
        }
      }
      // SKIPPED and PENDING contribute 0
    });

    dateFoodLogs.forEach(l => {
      calories += Number(l.calories) || 0;
      protein += Number(l.proteinG) || 0;
      carbs += Number(l.carbsG) || 0;
      fat += Number(l.fatG) || 0;
      fiber += Number(l.fiberG) || 0;
    });

    return {
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      fiber: Math.round(fiber * 10) / 10,
      sodium: Math.round(sodium)
    };
  }, [dateMeals, dateFoodLogs]);

  // Formatted date label
  const formattedSelectedDate = useMemo(() => {
    if (!selectedDate) return "";
    try {
      const parts = selectedDate.split("-").map(Number);
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      return d.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
      });
    } catch (_e) {
      return selectedDate;
    }
  }, [selectedDate]);

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", paddingBottom: "3rem" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.25rem" }}>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--text-main)", letterSpacing: "-0.02em", margin: 0 }}>
              Nutrition Plan
            </h1>
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", margin: 0 }}>
            Your personalized daily meals, nutrition goals, and progress
          </p>
        </div>

        {/* Primary Action Button */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <button
            onClick={() => {
              setGenStartDate(selectedDate || todayStr);
              setGenModalOpen(true);
            }}
            disabled={generatingAi}
            className="btn btn-primary"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
          >
            <Sparkles size={16} />
            {generatingAi ? "Generating 30-Day Plan..." : "Generate My 30-Day Diet Plan"}
          </button>

          {(isDietitian || isAdmin) && activePlan && activePlan.status === "SUBMITTED" && (
            <button
              onClick={() => setApprovalModalOpen(true)}
              className="btn"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "#10b981",
                color: "#ffffff"
              }}
            >
              <ShieldCheck size={16} />
              Review & Approve Plan
            </button>
          )}
        </div>
      </div>

      {/* Success & Error Banners */}
      {successBanner && (
        <div style={{
          background: "rgba(16, 185, 129, 0.1)",
          border: "1px solid rgba(16, 185, 129, 0.25)",
          color: "#065f46",
          padding: "0.85rem 1.25rem",
          borderRadius: "var(--radius-md)",
          marginBottom: "1.25rem",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          fontSize: "0.9rem",
          fontWeight: 600
        }}>
          <CheckCircle2 size={18} color="#10b981" />
          <span>{successBanner}</span>
        </div>
      )}

      {pageError && (
        <div style={{
          background: "rgba(239, 68, 68, 0.1)",
          border: "1px solid rgba(239, 68, 68, 0.25)",
          color: "#991b1b",
          padding: "0.85rem 1.25rem",
          borderRadius: "var(--radius-md)",
          marginBottom: "1.25rem",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          fontSize: "0.9rem",
          fontWeight: 600
        }}>
          <AlertTriangle size={18} color="#ef4444" />
          <span>{pageError}</span>
        </div>
      )}

      {/* Daily Clinical Review Section */}
      <Card style={{ 
        padding: "1.1rem 1.25rem", 
        background: "#ffffff", 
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
                  background: "#f1f5f9",
                  color: "#64748b",
                  border: "1px solid #cbd5e1"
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
        <div style={{ marginTop: "0.85rem", paddingTop: "0.75rem", borderTop: "1px solid #f1f5f9" }}>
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
              color: "#1e293b",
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
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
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
                  <div style={{ color: "#334155", fontStyle: "italic", fontSize: "0.78rem", marginTop: "0.15rem" }}>
                    "{hist.clinicalNotes}"
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Daily Nutritional Targets Summary (6x2 Grid on Desktop) */}
      <Card style={{ marginBottom: "1.5rem", padding: "1rem 1.25rem", background: "#ffffff" }}>
        <div className="nutritional-targets-grid">
          {/* Row 1 - 1. Target Calories (kcal) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Target Calories</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetCalories)} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>kcal</span>
            </div>
          </div>

          {/* Row 1 - 2. Protein (g) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Protein</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetProtein)} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>g</span>
            </div>
          </div>

          {/* Row 1 - 3. Carbohydrates (g) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Carbohydrates</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetCarbs)} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>g</span>
            </div>
          </div>

          {/* Row 1 - 4. Fats (g) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Fats</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetFat)} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>g</span>
            </div>
          </div>

          {/* Row 1 - 5. Fibre (g) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Fibre</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetFiber)} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>g</span>
            </div>
          </div>

          {/* Row 1 - 6. Water (L) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Water</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetWaterMl / 1000 * 10) / 10} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>L</span>
            </div>
          </div>

          {/* Row 2 - 7. Iron (mg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Iron</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.iron ?? 19} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mg</span>
            </div>
          </div>

          {/* Row 2 - 8. Calcium (mg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Calcium</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.calcium ?? 1000} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mg</span>
            </div>
          </div>

          {/* Row 2 - 9. Vitamin B12 (mcg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Vitamin B12</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.vitaminB12 ?? 2.5} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mcg</span>
            </div>
          </div>

          {/* Row 2 - 10. Vitamin D (mcg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Vitamin D</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.vitaminD ?? 15} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mcg</span>
            </div>
          </div>

          {/* Row 2 - 11. Zinc (mg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Zinc</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.zinc ?? 17} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mg</span>
            </div>
          </div>

          {/* Row 2 - 12. Sodium Limit (mg) */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Sodium Limit</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              ≤ {nutritionReqs?.sodium ?? 2000} <span style={{ fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap" }}>mg</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Two-Column Aligned Row: Calendar (Left) | Daily Nutrition Summary (Right) */}
      <div className="calendar-nutrition-row">
        
        {/* ============================================================== */}
        {/* LEFT PANEL: MONTHLY INTERACTIVE CALENDAR GRID */}
        {/* ============================================================== */}
        <Card style={{ padding: "1.15rem 1.25rem", background: "#ffffff", height: "100%", display: "flex", flexDirection: "column" }}>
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
        <Card style={{ padding: "1.15rem 1.25rem", background: "#ffffff", height: "100%", display: "flex", flexDirection: "column" }}>
          <div style={{ marginBottom: "0.65rem" }}>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
              Daily Nutrition Summary
            </h4>
          </div>

          {/* Nutrition Comparison Table */}
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
              <thead>
                <tr style={{ background: "#f8fafc", color: "var(--text-muted)", borderBottom: "1px solid var(--border-color)", textAlign: "left" }}>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Nutrient</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Daily Target</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Planned Total</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Actual Intake</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700, minWidth: "120px" }}>Actual vs Target</th>
                </tr>
              </thead>
              <tbody>
                {/* Calories */}
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Calories</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{Math.round(targetCalories)} kcal</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length > 0 ? `${plannedNutrition.calories} kcal` : "—"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{actualNutrition.calories} kcal</td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, Math.round((actualNutrition.calories / (targetCalories || 2000)) * 100))}%`, background: "var(--primary)" }} />
                      </div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                        {Math.round((actualNutrition.calories / (targetCalories || 2000)) * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>

                {/* Protein */}
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Protein</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetProtein}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length > 0 ? `${plannedNutrition.protein}g` : "—"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{actualNutrition.protein}g</td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, Math.round((actualNutrition.protein / (targetProtein || 65)) * 100))}%`, background: "var(--primary)" }} />
                      </div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                        {Math.round((actualNutrition.protein / (targetProtein || 65)) * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>

                {/* Carbs */}
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Carbohydrates</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetCarbs}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length > 0 ? `${plannedNutrition.carbs}g` : "—"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{actualNutrition.carbs}g</td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, Math.round((actualNutrition.carbs / (targetCarbs || 250)) * 100))}%`, background: "var(--primary)" }} />
                      </div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                        {Math.round((actualNutrition.carbs / (targetCarbs || 250)) * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>

                {/* Fats */}
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Fats</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetFat}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length > 0 ? `${plannedNutrition.fat}g` : "—"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{actualNutrition.fat}g</td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, Math.round((actualNutrition.fat / (targetFat || 55)) * 100))}%`, background: "var(--primary)" }} />
                      </div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                        {Math.round((actualNutrition.fat / (targetFat || 55)) * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>

                {/* Fibre */}
                <tr>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Fibre</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetFiber}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length > 0 ? `${plannedNutrition.fiber}g` : "—"}</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{actualNutrition.fiber}g</td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, Math.round((actualNutrition.fiber / (targetFiber || 30)) * 100))}%`, background: "var(--primary)" }} />
                      </div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                        {Math.round((actualNutrition.fiber / (targetFiber || 30)) * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Selected Date's Scheduled Meals & Extra Food Logging */}
      <div style={{ display: "grid", gap: "1.25rem" }}>
        
        {/* Daily Scheduled Meals List */}
          {loadingDateMeals ? (
            <Card style={{ padding: "2rem" }}>
              <LoadingSkeleton count={4} />
            </Card>
          ) : dateMeals.length === 0 ? (
            <Card style={{ padding: "2.5rem 1.5rem" }}>
              <EmptyState
                icon={<Utensils size={40} color="var(--primary)" />}
                title="No meal plan available for this date."
                description="This date currently does not have an AI meal plan scheduled. You can generate meals specifically for this date or generate a fresh 30-day plan."
                action={
                  <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", marginTop: "1rem" }}>
                    <button
                      onClick={handleRegenerateDate}
                      disabled={regeneratingDate}
                      className="btn btn-primary"
                    >
                      <Sparkles size={16} />
                      {regeneratingDate ? "Generating Date..." : `Generate Meals for ${selectedDate}`}
                    </button>
                    <button
                      onClick={() => {
                        setGenStartDate(selectedDate);
                        setGenModalOpen(true);
                      }}
                      className="btn btn-outline"
                    >
                      Generate My 30-Day Diet Plan
                    </button>
                  </div>
                }
              />
            </Card>
          ) : (
            <div style={{ display: "grid", gap: "1rem" }}>
              {dateMeals.map((meal) => {
                const tracking = meal.trackingStatus || "PENDING";
                const isEaten = tracking === "COMPLETED";
                const isReplaced = tracking === "REPLACED";
                const isSkipped = tracking === "SKIPPED";
                const isPending = !isEaten && !isReplaced && !isSkipped;
                const isBusy = trackingLoading[meal.id];
                const isPlanApproved = Boolean(activePlan && activePlan.status === "APPROVED");
                const isDayApproved = dailyReview?.status === "APPROVED";
                const canTrack = isDayApproved || isPlanApproved || isDietitian || isAdmin;

                const allergenDetected = patientAllergens.find(al => 
                  meal.mealName?.toLowerCase().includes(al)
                );

                const mealCalories = (meal.items && meal.items.length > 0)
                  ? Math.round(meal.items.reduce((sum, it) => sum + (Number(it.calories) || 0), 0))
                  : (meal.totalCalories != null ? Math.round(meal.totalCalories) : null);

                let statusText = "Unlogged";
                let statusColor = "#64748b";
                if (isEaten) {
                  statusText = "Eaten";
                  statusColor = "#059669";
                } else if (isReplaced) {
                  statusText = meal.actualFood ? `Replaced: ${meal.actualFood}` : "Replaced";
                  statusColor = "#d97706";
                } else if (isSkipped) {
                  statusText = "Skipped";
                  statusColor = "#dc2626";
                } else if (isPending) {
                  statusText = "Unlogged";
                  statusColor = "#64748b";
                }

                return (
                  <Card 
                    key={meal.id} 
                    style={{ 
                      padding: "1.25rem", 
                      background: "#ffffff",
                      borderLeft: isEaten ? "4px solid #10b981" : isReplaced ? "4px solid #f59e0b" : isSkipped ? "4px solid #ef4444" : "4px solid var(--border-color)"
                    }}
                  >
                    {/* Meal Header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
                      <div>
                        {/* Top Information Row */}
                        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", fontSize: "0.82rem", lineHeight: 1.5, marginBottom: "0.35rem" }}>
                          <span style={{ fontWeight: 700, color: "var(--text-main)", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                            {formatMealType(meal.mealType)}
                          </span>

                          {meal.scheduledTime && (
                            <>
                              <span style={{ color: "var(--border-color, #cbd5e1)", margin: "0 0.5rem", userSelect: "none" }}>|</span>
                              <span style={{ color: "var(--text-muted)", fontWeight: 500 }}>
                                {formatScheduledTime(meal.scheduledTime)}
                              </span>
                            </>
                          )}

                          {mealCalories !== null && (
                            <>
                              <span style={{ color: "var(--border-color, #cbd5e1)", margin: "0 0.5rem", userSelect: "none" }}>|</span>
                              <span style={{ color: "var(--primary)", fontWeight: 700 }}>
                                {mealCalories} kcal
                              </span>
                            </>
                          )}

                          <span style={{ color: "var(--border-color, #cbd5e1)", margin: "0 0.5rem", userSelect: "none" }}>|</span>
                          <span style={{ color: statusColor, fontWeight: 600 }}>
                            {statusText}
                          </span>
                        </div>

                        <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
                          {cleanMealName(meal.mealName)}
                        </h3>

                        {allergenDetected && (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", color: "#b91c1c", background: "#fef2f2", padding: "0.2rem 0.5rem", borderRadius: "4px", marginTop: "0.25rem" }}>
                            <ShieldAlert size={13} />
                            <span>Caution: Contains patient allergen '{allergenDetected}'.</span>
                          </div>
                        )}
                      </div>

                      {/* Meal Tracking Actions */}
                      <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flexWrap: "wrap" }}>
                        {/* Eaten - Plain Text */}
                        <button
                          type="button"
                          onClick={() => handleTrackMeal(meal.id, "COMPLETED")}
                          disabled={isBusy || !canTrack}
                          title={!canTrack ? "Intake tracking activates once your plan is approved by your clinician" : ""}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "var(--primary, #0284c7)",
                            padding: "0.25rem 0.4rem",
                            fontSize: "0.82rem",
                            fontWeight: 600,
                            cursor: !canTrack ? "not-allowed" : "pointer",
                            opacity: !canTrack ? 0.6 : 1,
                            fontFamily: "inherit",
                            lineHeight: 1.4,
                            transition: "opacity 0.15s ease"
                          }}
                        >
                          Eaten
                        </button>

                        {/* Replace - Plain Text */}
                        <button
                          type="button"
                          onClick={() => {
                            setReplaceModalMeal(meal);
                            setReplaceFoodName(meal.actualFood || "");
                            setReplaceReason(meal.deviationReason || "");
                          }}
                          disabled={isBusy || !canTrack}
                          title={!canTrack ? "Intake tracking activates once your plan is approved by your clinician" : ""}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "var(--primary, #0284c7)",
                            padding: "0.25rem 0.4rem",
                            fontSize: "0.82rem",
                            fontWeight: 600,
                            cursor: !canTrack ? "not-allowed" : "pointer",
                            opacity: !canTrack ? 0.6 : 1,
                            fontFamily: "inherit",
                            lineHeight: 1.4,
                            transition: "opacity 0.15s ease"
                          }}
                        >
                          Replace
                        </button>

                        {/* Skipped - Plain Text */}
                        <button
                          type="button"
                          onClick={() => handleTrackMeal(meal.id, "SKIPPED", { deviationReason: "Skipped by patient" })}
                          disabled={isBusy || !canTrack}
                          title={!canTrack ? "Intake tracking activates once your plan is approved by your clinician" : ""}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "var(--primary, #0284c7)",
                            padding: "0.25rem 0.4rem",
                            fontSize: "0.82rem",
                            fontWeight: 600,
                            cursor: !canTrack ? "not-allowed" : "pointer",
                            opacity: !canTrack ? 0.6 : 1,
                            fontFamily: "inherit",
                            lineHeight: 1.4,
                            transition: "opacity 0.15s ease"
                          }}
                        >
                          Skipped
                        </button>

                        {!isPending && canTrack && (
                          <button
                            type="button"
                            onClick={() => handleTrackMeal(meal.id, "PENDING")}
                            disabled={isBusy}
                            style={{
                              background: "transparent",
                              border: "none",
                              color: "var(--text-muted, #64748b)",
                              padding: "0.25rem 0.4rem",
                              fontSize: "0.78rem",
                              fontWeight: 500,
                              cursor: "pointer",
                              fontFamily: "inherit"
                            }}
                            title="Reset to Unlogged"
                          >
                            Reset
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setEditMealModal(meal);
                            setEditMealForm({
                              mealName: cleanMealName(meal.mealName) || "",
                              scheduledTime: meal.scheduledTime || "",
                              cookingInstructions: meal.cookingInstructions || "",
                              notes: meal.notes || ""
                            });
                          }}
                          className="btn btn-outline"
                          style={{ padding: "0.25rem 0.45rem", display: "inline-flex" }}
                          title="Edit Meal Details"
                        >
                          <Edit3 size={13} />
                        </button>
                      </div>
                    </div>

                    {meal.deviationReason && (
                      <div style={{ background: "#fffbeb", border: "1px solid #fef3c7", padding: "0.45rem 0.75rem", borderRadius: "6px", fontSize: "0.78rem", color: "#92400e", marginBottom: "0.65rem" }}>
                        <strong>Tracking Note:</strong> {meal.deviationReason}
                      </div>
                    )}

                    {/* Prescribed Items Table */}
                    {meal.items && meal.items.length > 0 && (
                      <div style={{ background: "#f8fafc", borderRadius: "8px", overflowX: "auto", border: "1px solid var(--border-color)", marginBottom: "0.65rem" }}>
                        <table style={{ width: "100%", minWidth: "540px", tableLayout: "fixed", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                          <colgroup>
                            <col style={{ width: "40%" }} />
                            <col style={{ width: "12%" }} />
                            <col style={{ width: "12%" }} />
                            <col style={{ width: "12%" }} />
                            <col style={{ width: "12%" }} />
                            <col style={{ width: "12%" }} />
                          </colgroup>
                          <thead>
                            <tr style={{ background: "#f1f5f9", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)" }}>
                              <th style={{ padding: "0.5rem 0.75rem", fontWeight: 600, textAlign: "left", width: "40%" }}>Food Item</th>
                              <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Quantity</th>
                              <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Calories</th>
                              <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Protein</th>
                              <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Carbs</th>
                              <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Fat</th>
                            </tr>
                          </thead>
                          <tbody>
                            {meal.items.map((item, idx) => {
                              const itemKey = `${meal.id || meal.mealType}-${item.id || idx}`;
                              const isExpanded = Boolean(expandedItems[itemKey]);

                              return (
                                <Fragment key={item.id || idx}>
                                  <tr style={{ borderBottom: (!isExpanded && idx === meal.items.length - 1) ? "none" : "1px solid #f1f5f9" }}>
                                    <td style={{ padding: "0.5rem 0.75rem", fontWeight: 600, color: "var(--text-main)", textAlign: "left", width: "40%", wordBreak: "break-word" }}>
                                      <button
                                        type="button"
                                        onClick={() => toggleItemExpand(itemKey)}
                                        style={{
                                          background: "none",
                                          border: "none",
                                          padding: 0,
                                          margin: 0,
                                          font: "inherit",
                                          color: "inherit",
                                          textAlign: "left",
                                          cursor: "pointer",
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: "0.35rem",
                                          width: "100%",
                                          outline: "none"
                                        }}
                                        title={isExpanded ? "Collapse ingredient details" : "View ingredient details"}
                                      >
                                        <span style={{ display: "inline-flex", alignItems: "center", color: "var(--primary, #0284c7)", flexShrink: 0 }}>
                                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                        </span>
                                        <span style={{ fontWeight: 600, color: "var(--text-main)", textDecoration: "underline", textDecorationColor: "transparent", transition: "text-decoration-color 0.15s" }}>
                                          {item.foodName}
                                        </span>
                                      </button>
                                      {item.servingDescription && (
                                        <span style={{ display: "block", fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 400, marginTop: "0.15rem", paddingLeft: "1.25rem" }}>
                                          {item.servingDescription}
                                        </span>
                                      )}
                                    </td>
                                    <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                                      {item.quantityG !== undefined && item.quantityG !== null && item.quantityG !== "" ? `${item.quantityG}g` : (item.portion || "1 portion")}
                                    </td>
                                    <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 700, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                                      {item.calories !== undefined && item.calories !== null && !isNaN(item.calories) ? `${Math.round(item.calories)} kcal` : "—"}
                                    </td>
                                    <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                                      {item.proteinG !== undefined && item.proteinG !== null && !isNaN(item.proteinG) ? `${item.proteinG}g` : "—"}
                                    </td>
                                    <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                                      {item.carbsG !== undefined && item.carbsG !== null && !isNaN(item.carbsG) ? `${item.carbsG}g` : "—"}
                                    </td>
                                    <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                                      {item.fatG !== undefined && item.fatG !== null && !isNaN(item.fatG) ? `${item.fatG}g` : "—"}
                                    </td>
                                  </tr>

                                  {isExpanded && (
                                    <tr style={{ background: "rgba(2, 132, 199, 0.02)", borderBottom: idx === meal.items.length - 1 ? "none" : "1px solid #f1f5f9" }}>
                                      <td colSpan={6} style={{ padding: "0.6rem 0.85rem 0.75rem 1.25rem" }}>
                                        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.65rem 0.85rem", maxWidth: "480px", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
                                          <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.03em", color: "var(--text-muted)", marginBottom: "0.4rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                                            <Utensils size={12} color="var(--primary)" /> Recipe Ingredients ({item.foodName})
                                          </div>
                                          {item.ingredients && Array.isArray(item.ingredients) && item.ingredients.length > 0 ? (
                                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.78rem" }}>
                                              <thead>
                                                <tr style={{ borderBottom: "1px solid #e2e8f0", color: "var(--text-muted)", textAlign: "left" }}>
                                                  <th style={{ padding: "0.35rem 0.45rem", fontWeight: 600 }}>Ingredient</th>
                                                  <th style={{ padding: "0.35rem 0.45rem", fontWeight: 600, textAlign: "right" }}>Quantity</th>
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {item.ingredients.map((ing, ingIdx) => (
                                                  <tr key={ingIdx} style={{ borderBottom: ingIdx === item.ingredients.length - 1 ? "none" : "1px solid #f8fafc" }}>
                                                    <td style={{ padding: "0.35rem 0.45rem", color: "var(--text-main)", fontWeight: 500 }}>{ing.name}</td>
                                                    <td style={{ padding: "0.35rem 0.45rem", color: "var(--primary, #0284c7)", fontWeight: 700, textAlign: "right", whiteSpace: "nowrap" }}>{ing.quantity}</td>
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          ) : (
                                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontStyle: "italic", padding: "0.25rem 0.15rem" }}>
                                              Ingredient details unavailable
                                            </div>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {meal.cookingInstructions && (
                      <div style={{ background: "rgba(2, 132, 199, 0.04)", border: "1px dashed rgba(2, 132, 199, 0.2)", padding: "0.55rem 0.75rem", borderRadius: "6px", fontSize: "0.8rem", color: "#334155" }}>
                        <strong style={{ color: "var(--primary)", fontSize: "0.72rem", textTransform: "uppercase" }}>Preparation: </strong>
                        {meal.cookingInstructions}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}

          {/* Extra Food & Snacks Consumed (Add Food feature) */}
          <Card style={{ padding: "1.25rem", background: "#ffffff", border: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.85rem" }}>
              <div>
                <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <Utensils size={16} color="var(--primary)" /> Record Non-Prescribed Foods Consumed
                </h3>
              </div>

              <button
                onClick={() => {
                  setEditingLogId(null);
                  setSelectedFoodItem(null);
                  setFoodSearchQuery("");
                  setAddFoodForm({ foodName: "", quantity: "", unit: "", mealType: "", logTime: "", notes: "" });
                  setAddFoodModalOpen(true);
                }}
                className="btn btn-outline"
                style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.82rem", borderColor: "var(--primary)", color: "var(--primary)" }}
              >
                <Plus size={15} /> Add Food
              </button>
            </div>

            {/* List of Extra Food Logs */}
            {dateFoodLogs.length === 0 ? (
              <div style={{ background: "#f8fafc", border: "1px dashed #cbd5e1", borderRadius: "8px", padding: "1.25rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem" }}>
                No extra snacks or foods logged for {formattedSelectedDate}. Click <strong>Add Food</strong> to log extra items like a handful of peanuts or seasonal fruits.
              </div>
            ) : (
              <div style={{ display: "grid", gap: "0.6rem" }}>
                {dateFoodLogs.map((log) => {
                  // Filter out notes if they only duplicate the quantity (e.g. "6 g", "6g", "(6 g)")
                  const isNoteOnlyQuantity = log.notes && /^\(?\d+(\.\d+)?\s*(g|ml|portion|serving|cup|tbsp|tsp)s?\)?$/i.test(log.notes.trim());
                  const cleanNote = log.notes && !isNoteOnlyQuantity
                    ? log.notes.replace(/\(\d+(\.\d+)?\s*(g|ml|portion|serving|cup|tbsp|tsp)s?\)$/i, "").trim()
                    : null;

                  return (
                    <div 
                      key={log.id} 
                      style={{ 
                        display: "flex", 
                        justifyContent: "space-between", 
                        alignItems: "center", 
                        padding: "0.85rem 1rem", 
                        background: "#f8fafc", 
                        borderRadius: "8px", 
                        border: "1px solid var(--border-color)",
                        flexWrap: "wrap",
                        gap: "0.75rem"
                      }}
                    >
                      <div style={{ display: "grid", gap: "0.35rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 700, fontSize: "1rem", color: "var(--text-main)" }}>
                            {log.foodName}
                          </span>
                          <span style={{ fontSize: "0.88rem", color: "#475569", fontWeight: 600 }}>
                            Quantity: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{log.quantityG ? `${log.quantityG} g` : `${log.quantity || 1} portion`}</strong>
                          </span>
                          <span style={{ fontSize: "0.82rem", color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>
                            {log.mealType?.replace(/_/g, " ")} • {log.logTime ? log.logTime.slice(0, 5) : ""}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", fontSize: "0.85rem", color: "#475569", flexWrap: "wrap" }}>
                          <span style={{ color: "var(--primary)", fontWeight: 700, fontSize: "0.92rem" }}>
                            {Math.round(log.calories || 0)} kcal
                          </span>
                          <span>Protein: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{log.proteinG || 0} g</strong></span>
                          <span>Carbohydrates: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{log.carbsG || 0} g</strong></span>
                          <span>Fats: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{log.fatG || 0} g</strong></span>
                          {cleanNote && <span style={{ color: "var(--text-muted)", fontStyle: "italic", fontSize: "0.82rem" }}>"{cleanNote}"</span>}
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                        <button
                          onClick={() => handleOpenEditFoodLog(log)}
                          className="btn btn-outline"
                          style={{ padding: "0.35rem 0.55rem", display: "inline-flex" }}
                          title="Edit Entry"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteFoodLog(log.id, log.foodName)}
                          className="btn btn-outline"
                          style={{ padding: "0.35rem 0.55rem", display: "inline-flex", color: "#ef4444" }}
                          title="Delete Entry"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

      {/* ============================================================== */}
      {/* MODAL 1: 30-DAY AI PLAN GENERATION MODAL */}
      {/* ============================================================== */}
      {genModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "520px", background: "#ffffff", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Sparkles size={20} color="var(--primary)" />
                <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--text-main)", margin: 0 }}>
                  Generate My 30-Day Diet Plan
                </h3>
              </div>
              <button 
                onClick={() => setGenModalOpen(false)} 
                className="btn btn-outline" 
                style={{ padding: "0.25rem", borderRadius: "50%" }}
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>
              Our clinical AI will synthesize your health biomarkers, dietary preferences, and Indian regional cuisine variety to formulate your complete 30-day nutrition calendar.
            </p>

            <div style={{ display: "grid", gap: "1rem" }}>
              {/* Start Date Picker */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.35rem" }}>
                  Calendar Start Date
                </label>
                <input
                  type="date"
                  className="input-field"
                  style={{ width: "100%" }}
                  value={genStartDate}
                  onChange={(e) => setGenStartDate(e.target.value)}
                  min={todayStr}
                  required
                />
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem", display: "block" }}>
                  A full 30-day calendar schedule will be created starting {genStartDate}.
                </span>
              </div>

              {/* Patient Profile Context Snapshot */}
              <div style={{ background: "#f8fafc", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)", fontSize: "0.8rem", color: "#475569" }}>
                <div style={{ fontWeight: 700, marginBottom: "0.3rem", color: "var(--text-main)" }}>
                  Verified Patient Context:
                </div>
                <div>• Dietary Preference: <strong>{profile?.dietaryPreference || "Vegetarian"}</strong></div>
                <div>• Health Conditions: <strong>{profile?.diagnosedConditions || "General Wellness"}</strong></div>
                <div>• Allergies: <strong>{profile?.allergies || "None reported"}</strong></div>
                <div>• Daily Energy Target: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{Math.round(targetCalories)} kcal</strong></div>
              </div>

              {/* Modal Actions */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setGenModalOpen(false)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleGenerate30DayPlan}
                  className="btn btn-primary"
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
                >
                  <Sparkles size={16} />
                  Start Real AI Generation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: ADD / EDIT EXTRA FOOD CONSUMPTION */}
      {/* ============================================================== */}
      {addFoodModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "520px", background: "#ffffff", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Utensils size={18} color="var(--primary)" />
                {editingLogId ? "Edit Food Entry" : "Add Food Entry"}
              </h3>
              <button 
                onClick={() => setAddFoodModalOpen(false)} 
                className="btn btn-outline" 
                style={{ padding: "0.25rem", borderRadius: "50%" }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveAddFood} style={{ display: "grid", gap: "0.85rem" }}>
              {/* Food Search Input */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                  Food Item Name
                </label>
                <div style={{ position: "relative" }}>
                  <Search size={15} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Almonds"
                    style={{ paddingLeft: "2.2rem", width: "100%" }}
                    value={foodSearchQuery}
                    onChange={(e) => {
                      setFoodSearchQuery(e.target.value);
                      setAddFoodForm(prev => ({ ...prev, foodName: e.target.value }));
                      setSelectedFoodItem(null);
                    }}
                    required
                  />
                </div>

                {/* Live Search Results Dropdown */}
                {searchingFoods && (
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                    Searching ICMR-NIN food database...
                  </div>
                )}
                {searchResults.length > 0 && (
                  <div style={{
                    marginTop: "0.35rem",
                    border: "1px solid var(--border-color)",
                    borderRadius: "6px",
                    maxHeight: "150px",
                    overflowY: "auto",
                    background: "#ffffff",
                    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)"
                  }}>
                    {searchResults.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          setSelectedFoodItem(item);
                          setFoodSearchQuery(item.name);
                          setAddFoodForm(prev => ({ ...prev, foodName: item.name }));
                          setSearchResults([]);
                        }}
                        style={{
                          padding: "0.5rem 0.75rem",
                          borderBottom: "1px solid #f1f5f9",
                          cursor: "pointer",
                          fontSize: "0.82rem",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center"
                        }}
                        className="hover:bg-slate-50"
                      >
                        <span style={{ fontWeight: 600, color: "var(--text-main)" }}>{item.name}</span>
                        <span style={{ fontSize: "0.72rem", color: item.caloriesPer100g ? "var(--primary)" : "var(--text-muted)", fontWeight: item.caloriesPer100g ? 700 : 400 }}>
                          {item.caloriesPer100g ? `${Math.round(item.caloriesPer100g)} kcal/100g` : item.category}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quantity and Serving Unit */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className="input-field"
                    placeholder="e.g. 25"
                    style={{ width: "100%" }}
                    value={addFoodForm.quantity}
                    onChange={(e) => setAddFoodForm(prev => ({ ...prev, quantity: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                    Serving Unit
                  </label>
                  <select
                    className="input-field"
                    style={{ width: "100%" }}
                    value={addFoodForm.unit}
                    onChange={(e) => setAddFoodForm(prev => ({ ...prev, unit: e.target.value }))}
                    required
                  >
                    <option value="" disabled>Select unit</option>
                    {SERVING_UNITS.map(u => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Category and Time */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                    Meal Category
                  </label>
                  <select
                    className="input-field"
                    style={{ width: "100%" }}
                    value={addFoodForm.mealType}
                    onChange={(e) => setAddFoodForm(prev => ({ ...prev, mealType: e.target.value }))}
                    required
                  >
                    <option value="" disabled>Select meal category</option>
                    {MEAL_CATEGORIES.map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                    Time of Intake
                  </label>
                  <input
                    type="time"
                    className="input-field"
                    style={{ width: "100%" }}
                    value={addFoodForm.logTime || ""}
                    onChange={(e) => setAddFoodForm(prev => ({ ...prev, logTime: e.target.value }))}
                  />
                </div>
              </div>

              {/* Live Nutrition Calculation Preview */}
              {calcPreview && (
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "0.65rem 0.85rem", borderRadius: "8px", fontSize: "0.8rem", color: "#166534" }}>
                  <div style={{ fontWeight: 700, marginBottom: "0.2rem", display: "flex", justifyContent: "space-between" }}>
                    <span>Calculated Nutrition (<strong style={{ color: "var(--primary)" }}>{calcPreview.calculatedGrams}g</strong>):</span>
                    <span style={{ color: "#15803d" }}>{calcPreview.unmatched ? "Estimated" : "ICMR-NIN Verified"}</span>
                  </div>
                  <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", fontWeight: 600 }}>
                    <span style={{ color: "var(--primary)", fontWeight: 700 }}>{Math.round(calcPreview.calories)} kcal</span>
                    <span>Protein: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{calcPreview.proteinG}g</strong></span>
                    <span>Carbs: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{calcPreview.carbsG}g</strong></span>
                    <span>Fat: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{calcPreview.fatG}g</strong></span>
                    <span>Fiber: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{calcPreview.fiberG}g</strong></span>
                  </div>
                </div>
              )}

              {/* Optional Notes */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. With evening tea"
                  className="input-field"
                  style={{ width: "100%" }}
                  value={addFoodForm.notes}
                  onChange={(e) => setAddFoodForm(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setAddFoodModalOpen(false)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddFood}
                  className="btn btn-primary"
                >
                  {savingAddFood ? "Saving..." : (editingLogId ? "Update Entry" : "Save Food Entry")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: MEAL REPLACEMENT / DEVIATION TRACKING */}
      {/* ============================================================== */}
      {replaceModalMeal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "480px", background: "#ffffff", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              Track Substituted / Replaced Meal
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Planned: <strong>{cleanMealName(replaceModalMeal.mealName)}</strong>. Log what you consumed instead.
            </p>

            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Actual Food Consumed
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ width: "100%" }}
                  placeholder="e.g. Besan Chilla with Curd / Paneer Bhurji with Roti"
                  value={replaceFoodName}
                  onChange={(e) => setReplaceFoodName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Reason for Substitution
                </label>
                <select
                  className="input-field"
                  style={{ width: "100%" }}
                  value={replaceReason}
                  onChange={(e) => setReplaceReason(e.target.value)}
                >
                  <option value="">Select reason...</option>
                  <option value="Ingredients unavailable at home">Ingredients unavailable at home</option>
                  <option value="Eating outside / Restaurant meal">Eating outside / Restaurant meal</option>
                  <option value="Cravings / Preferred alternate Indian regional meal">Cravings / Preferred alternate Indian regional meal</option>
                  <option value="Digestive comfort / Satiety adjustment">Digestive comfort / Satiety adjustment</option>
                  <option value="Time constraints during preparation">Time constraints during preparation</option>
                </select>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setReplaceModalMeal(null)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleTrackMeal(replaceModalMeal.id, "REPLACED", {
                    actualFood: replaceFoodName || "Substituted Meal",
                    deviationReason: replaceReason || "Patient dietary replacement"
                  })}
                  className="btn btn-primary"
                  disabled={!replaceFoodName.trim()}
                >
                  Log Replacement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: EDIT MEAL DETAILS */}
      {/* ============================================================== */}
      {editMealModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "520px", background: "#ffffff", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              Edit Prescribed Meal
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Update dish name, timing, or preparation notes for this session.
            </p>

            <form onSubmit={handleSaveMealEdit} style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Meal / Dish Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ width: "100%" }}
                  value={editMealForm.mealName}
                  onChange={(e) => setEditMealForm({ ...editMealForm, mealName: e.target.value })}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Scheduled Time
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ width: "100%" }}
                  placeholder="e.g. 08:30 AM"
                  value={editMealForm.scheduledTime}
                  onChange={(e) => setEditMealForm({ ...editMealForm, scheduledTime: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Preparation Tips & Cooking Instructions
                </label>
                <textarea
                  className="input-field"
                  rows={3}
                  style={{ width: "100%", resize: "none" }}
                  value={editMealForm.cookingInstructions}
                  onChange={(e) => setEditMealForm({ ...editMealForm, cookingInstructions: e.target.value })}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setEditMealModal(null)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMealEdit}
                  className="btn btn-primary"
                >
                  {savingMealEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: DIETITIAN APPROVAL */}
      {/* ============================================================== */}
      {approvalModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "480px", background: "#ffffff", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <ShieldCheck size={20} color="#10b981" />
              Dietitian Clinical Approval
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Authorize this 30-day AI-generated Indian diet calendar as the active prescribed plan for this patient.
            </p>

            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Clinical Notes / Prescription Guidance
                </label>
                <textarea
                  className="input-field"
                  rows={3}
                  style={{ width: "100%", resize: "none" }}
                  placeholder="e.g. Verified micronutrient distribution and glycemic index. Safe for active implementation."
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setApprovalModalOpen(false)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApprovePlan}
                  disabled={approving}
                  className="btn"
                  style={{ background: "#10b981", color: "#ffffff" }}
                >
                  {approving ? "Approving..." : "Approve & Activate"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: RESUBMIT PLAN FOR CLINICAL REVIEW */}
      {/* ============================================================== */}
      {resubmitModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "480px", background: "#ffffff", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "#c2410c" }}>
              <Repeat size={20} color="#ea580c" /> Resubmit Plan for Clinical Review
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Submit your modified diet schedule back to your attending clinician for review and formal authorization.
            </p>

            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Notes / Explanation of Adjustments (Optional)
                </label>
                <textarea
                  className="input-field"
                  rows={3}
                  style={{ width: "100%", resize: "none" }}
                  placeholder="e.g. Swapped high-sodium items and incorporated suggested adjustments as advised."
                  value={resubmitNotes}
                  onChange={(e) => setResubmitNotes(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setResubmitModalOpen(false)}
                  className="btn btn-outline"
                  disabled={resubmitting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleResubmitPlan}
                  disabled={resubmitting}
                  className="btn"
                  style={{ background: "#ea580c", color: "#ffffff", fontWeight: 700 }}
                >
                  {resubmitting ? "Resubmitting..." : "Resubmit Plan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: CLINICAL REVIEW AUDIT TRAIL */}
      {/* ============================================================== */}
      {auditModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "560px", background: "#ffffff", padding: "1.75rem", borderRadius: "var(--radius-lg)", maxHeight: "80vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <History size={20} color="var(--primary)" /> Clinical Review Audit Trail
              </h3>
              <button 
                onClick={() => setAuditModalOpen(false)}
                style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            {reviewLogs.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "1.5rem" }}>
                No review events recorded yet.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                {reviewLogs.map((log) => (
                  <div key={log.id} style={{
                    padding: "0.85rem 1rem",
                    borderRadius: "8px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>
                        {log.reviewerName} ({log.reviewerRole})
                      </span>
                      <span style={{
                        fontSize: "0.72rem",
                        fontWeight: 800,
                        padding: "0.15rem 0.5rem",
                        borderRadius: "4px",
                        background: log.reviewStatus === "APPROVED" ? "#dcfce7" : log.reviewStatus === "REJECTED" ? "#fee2e2" : "#fef3c7",
                        color: log.reviewStatus === "APPROVED" ? "#15803d" : log.reviewStatus === "REJECTED" ? "#b91c1c" : "#92400e"
                      }}>
                        {log.reviewStatus}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
                      {log.createdAt ? new Date(log.createdAt).toLocaleString("en-IN") : ""} • Version {log.planVersion || 1}
                    </div>
                    {log.comments && (
                      <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-main)", lineHeight: 1.4, background: "#ffffff", padding: "0.5rem", borderRadius: "6px", border: "1px solid #f1f5f9" }}>
                        "{log.comments}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
