import { useState, useEffect, useMemo, useCallback } from "react";
import api from "../services/api";
import {
  getKolkataDate, MONTH_NAMES, WEEKDAY_NAMES, SERVING_UNITS, MEAL_CATEGORIES,
  formatMealType, cleanMealName, formatScheduledTime, formatReviewDateTime, formatDateDisplay, formatClinicianDisplay
} from "../utils/dietPlanPatientHelpers";

export default function usePatientDietPlan() {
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
  const [resumingGeneration, setResumingGeneration] = useState(false);
  const [regeneratingDate, setRegeneratingDate] = useState(false);
  const [trackingLoading, setTrackingLoading] = useState({});
  const [pageError, setPageError] = useState("");
  const [successBanner, setSuccessBanner] = useState("");

  // Modals State
  const [genModalOpen, setGenModalOpen] = useState(false);
  const [genStartDate, setGenStartDate] = useState(todayStr);
  const [genMode, setGenMode] = useState("AI"); // "AI" (strict 30-day batched AI) or "RULE_BASED"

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
      const noteText = resubmitNotes || "Plan updated and resubmitted for clinical approval";
      const res = await api.post(
        `/nutrition/diet-plans/${activePlan.id}/resubmit?notes=${encodeURIComponent(noteText)}`
      );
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
      setPageError(err.response?.data?.message || "Failed to resubmit plan.");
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

  // Poll async AI generation progress until terminal state
  const pollGenerationStatus = useCallback(async (planId, targetDateStr) => {
    const [startY, startM] = (targetDateStr || todayStr).split("-").map(Number);
    for (let attempt = 0; attempt < 90; attempt++) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const res = await api.get(`/nutrition/diet-plans/${planId}/generation-status`);
        const st = res.data?.data || res.data;
        if (!st) break;

        setActivePlan((prev) =>
          prev && Number(prev.id) === Number(planId)
            ? {
                ...prev,
                batchStatus: st.batchStatus,
                daysGenerated: st.daysGenerated,
                totalDays: st.totalDays,
                currentBatch: st.currentBatch,
                failedDates: st.failedDates,
                lastGenerationError: st.lastGenerationError,
              }
            : prev
        );

        await fetchCalendarData(startY, startM);
        await fetchMealsForDate(targetDateStr || todayStr);

        if (!["PENDING", "IN_PROGRESS"].includes(st.batchStatus)) {
          try {
            const fullRes = await api.get(`/nutrition/diet-plans/${planId}`);
            const fullPlan = fullRes.data?.data || fullRes.data;
            if (fullPlan) setActivePlan(fullPlan);
          } catch (_e) { /* keep polled state */ }
          return st;
        }
      } catch (_err) {
        break;
      }
    }
    return null;
  }, [fetchCalendarData, fetchMealsForDate, todayStr]);

  // Resume Missing Dates on Partial/Failed AI Plan
  const handleResumeGeneration = async (planIdParam = null) => {
    const targetId = planIdParam || activePlan?.id;
    if (!targetId) return;
    setResumingGeneration(true);
    setPageError("");
    setSuccessBanner("");
    try {
      const res = await api.post(`/nutrition/diet-plans/${targetId}/resume`);
      const updated = res.data?.data || res.data;
      if (updated) {
        setActivePlan(updated);
        const startAnchor = updated.startDate || selectedDate || todayStr;
        const [sy, sm] = startAnchor.split("-").map(Number);
        setViewYear(sy);
        setViewMonth(sm);
        await fetchCalendarData(sy, sm);
        await fetchMealsForDate(selectedDate || startAnchor);
        if (updated.batchStatus === "COMPLETED") {
          setSuccessBanner(`Resumed and completed all ${updated.daysGenerated || 30}/${updated.totalDays || 30} days.`);
        } else {
          setPageError(updated.lastGenerationError || `Resume finished with status ${updated.batchStatus} (${updated.daysGenerated || 0}/${updated.totalDays || 30} days).`);
        }
      }
    } catch (err) {
      setPageError(err.response?.data?.message || "Failed to resume missing dates.");
    } finally {
      setResumingGeneration(false);
    }
  };

  // Generate 30-Day Plan (Strict batched AI OR Explicit Rule-Based Catalog)
  const handleGenerate30DayPlan = async () => {
    if (profile && profile.profileComplete === false && Array.isArray(profile.missingCriticalFields) && profile.missingCriticalFields.length > 0) {
      setPageError(`Complete your profile before generating a personalized plan. Missing: ${profile.missingCriticalFields.join(", ")}.`);
      setGenModalOpen(false);
      return;
    }

    setGeneratingAi(true);
    setGenModalOpen(false);
    setSuccessBanner("");
    setPageError("");

    try {
      const isAiMode = genMode !== "RULE_BASED";
      const endpoint = isAiMode
        ? `/nutrition/diet-plans/generate-ai?durationDays=30&startDate=${genStartDate}&async=true`
        : `/nutrition/diet-plans/generate-rule-based?durationDays=30&startDate=${genStartDate}`;
      const res = await api.post(endpoint);
      const generated = res.data?.data || res.data;
      if (generated) {
        setActivePlan(generated);
        const [startY, startM] = genStartDate.split("-").map(Number);
        setViewYear(startY);
        setViewMonth(startM);
        setSelectedDate(genStartDate);

        if (isAiMode && ["PENDING", "IN_PROGRESS"].includes(generated.batchStatus)) {
          setSuccessBanner(`AI 30-day batched generation started (${generated.daysGenerated || 0}/${generated.totalDays || 30} days)...`);
          const finalSt = await pollGenerationStatus(generated.id, genStartDate);
          if (finalSt?.batchStatus === "COMPLETED") {
            setSuccessBanner(`Generated complete ${finalSt.daysGenerated}/${finalSt.totalDays} AI-personalized 30-day calendar starting ${genStartDate}. Pending clinical approval.`);
          } else if (finalSt) {
            setSuccessBanner("");
            setPageError(
              finalSt.lastGenerationError ||
              `AI generation ended with status ${finalSt.batchStatus} (${finalSt.daysGenerated || 0}/${finalSt.totalDays || 30} days saved). Click "Resume Missing Dates" to complete remaining days.`
            );
          }
        } else {
          const sourceLabel = generated.generationSource === "AI" ? "AI Personalized Engine" : "ICMR-NIN Rule-Based Catalog";
          setSuccessBanner(
            `Generated 30-day Indian diet calendar via ${sourceLabel} starting ${genStartDate}. Pending clinical review.`
          );
          await fetchCalendarData(startY, startM);
          await fetchMealsForDate(genStartDate);
        }
      }
    } catch (err) {
      console.error("Plan Generation failed", err);
      const msg = err.response?.data?.message || err.message || "Failed to generate diet plan.";
      setPageError(`Plan Generation Error: ${msg}`);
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
            isEaten: status === "COMPLETED",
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
      setPageError(err.response?.data?.message || "Failed to update meal tracking.");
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
      setPageError(err.response?.data?.message || "Failed to update meal details.");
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
        const q = Number(addFoodForm.quantity) || 0;
        if (q > 0) {
          setCalcPreview({
            calculatedGrams: q,
            calories: null,
            proteinG: null,
            carbsG: null,
            fatG: null,
            fiberG: null,
            sodiumMg: null,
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
        setPageError("Please select or enter a food name.");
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
        calories: calcPreview?.calories ?? null,
        proteinG: calcPreview?.proteinG ?? null,
        carbsG: calcPreview?.carbsG ?? null,
        fatG: calcPreview?.fatG ?? null,
        fiberG: calcPreview?.fiberG ?? null,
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
      setPageError(err.response?.data?.message || "Failed to save food entry.");
    } finally {
      setSavingAddFood(false);
    }
  };

  // Delete Extra Food Entry
  const handleDeleteFoodLog = async (logId, _name) => {
    try {
      await api.delete(`/food-logs/${logId}`);
      setDateFoodLogs(prev => prev.filter(l => l.id !== logId));
      fetchCalendarData(viewYear, viewMonth);
      setSuccessBanner(`Removed extra food entry.`);
      setTimeout(() => setSuccessBanner(""), 3000);
    } catch (err) {
      console.error("Failed to delete food log", err);
      setPageError("Failed to delete food entry.");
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
      setPageError(err.response?.data?.message || "Failed to approve plan.");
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

  // Target Nutrition dynamically from approved requirements or active plan (never fabricate defaults)
  const targetCalories = nutritionReqs?.caloriesTarget ?? activePlan?.targetCalories ?? profile?.targetDailyCalories ?? null;
  const targetProtein = nutritionReqs?.proteinGTarget ?? activePlan?.targetProteinG ?? null;
  const targetCarbs = nutritionReqs?.carbsGTarget ?? activePlan?.targetCarbsG ?? null;
  const targetFat = nutritionReqs?.fatGTarget ?? activePlan?.targetFatG ?? null;
  const targetFiber = nutritionReqs?.fiberGTarget ?? activePlan?.targetFiberG ?? null;
  const targetWaterMl = nutritionReqs?.waterMlTarget ?? activePlan?.targetWaterMl ?? profile?.targetDailyWaterMl ?? null;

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
    const completedMealIds = new Set();

    dateMeals.forEach(meal => {
      const status = meal.trackingStatus || "PENDING";
      if (status === "COMPLETED") {
        if (meal.id) completedMealIds.add(meal.id);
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
      if (l.dietPlanMealId && completedMealIds.has(l.dietPlanMealId)) {
        return;
      }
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

  return {
    todayStr, toggleItemExpand, currentUser, isDietitian, isAdmin, patientAllergens, fetchCalendarData, fetchPlanMeta, fetchMealsForDate, fetchProfile, handleResubmitPlan, handlePrevMonth, handleNextMonth, handleJumpToToday, handleGenerate30DayPlan, handleResumeGeneration, handleRegenerateDate, handleTrackMeal, handleSaveMealEdit, handleSaveAddFood, handleDeleteFoodLog, handleOpenEditFoodLog, handleApprovePlan, calendarGrid, targetCalories, targetProtein, targetCarbs, targetFat, targetFiber, targetWaterMl, plannedNutrition, actualNutrition, formattedSelectedDate, selectedDate, setSelectedDate, viewYear, setViewYear, viewMonth, setViewMonth, calendarMonth, setCalendarMonth, dateMeals, setDateMeals, dateFoodLogs, setDateFoodLogs, activePlan, setActivePlan, profile, setProfile, nutritionReqs, setNutritionReqs, loadingMonth, setLoadingMonth, loadingDateMeals, setLoadingDateMeals, dailyReview, setDailyReview, showDailyHistory, setShowDailyHistory, expandedItems, setExpandedItems, generatingAi, setGeneratingAi, resumingGeneration, regeneratingDate, setRegeneratingDate, trackingLoading, setTrackingLoading, pageError, setPageError, successBanner, setSuccessBanner, genModalOpen, setGenModalOpen, genStartDate, setGenStartDate, genMode, setGenMode, replaceModalMeal, setReplaceModalMeal, replaceFoodName, setReplaceFoodName, replaceReason, setReplaceReason, editMealModal, setEditMealModal, editMealForm, setEditMealForm, savingMealEdit, setSavingMealEdit, addFoodModalOpen, setAddFoodModalOpen, editingLogId, setEditingLogId, foodSearchQuery, setFoodSearchQuery, searchResults, setSearchResults, searchingFoods, setSearchingFoods, selectedFoodItem, setSelectedFoodItem, addFoodForm, setAddFoodForm, calcPreview, setCalcPreview, savingAddFood, setSavingAddFood, approvalModalOpen, setApprovalModalOpen, approvalNotes, setApprovalNotes, approving, setApproving, setPlanVersions, reviewLogs, setReviewLogs, auditModalOpen, setAuditModalOpen, resubmitModalOpen, setResubmitModalOpen, resubmitNotes, setResubmitNotes, resubmitting, setResubmitting,
    MONTH_NAMES, WEEKDAY_NAMES, SERVING_UNITS, MEAL_CATEGORIES,
    formatMealType, cleanMealName, formatScheduledTime, formatReviewDateTime, formatDateDisplay, formatClinicianDisplay
  };
}
