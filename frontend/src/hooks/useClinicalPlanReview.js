import { useState, useEffect, useMemo, useCallback } from "react";
import api from "../services/api";
import { getKolkataDate, cleanMealName } from "../utils/dietPlanFormatters";

export function useClinicalPlanReview({ patientParamId, directPlanId, initialOpenEdit }) {
  const todayStr = useMemo(() => getKolkataDate(), []);

  const currentUser = useMemo(() => {
    try {
      const s = localStorage.getItem("user");
      return s ? JSON.parse(s) : null;
    } catch (_e) {
      return null;
    }
  }, []);
  const isDoctor = currentUser?.role === "DOCTOR";
  const isDietitian = currentUser?.role === "DIETITIAN";
  const roleLabel = isDoctor ? "Doctor" : isDietitian ? "Dietitian" : "Clinician";

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [viewYear, setViewYear] = useState(() => Number(todayStr.split("-")[0]));
  const [viewMonth, setViewMonth] = useState(() => Number(todayStr.split("-")[1]));

  const [patient, setPatient] = useState(null);
  const [conditions, setConditions] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [nutritionReqs, setNutritionReqs] = useState(null);

  const [activePlan, setActivePlan] = useState(null);
  const [planVersions, setPlanVersions] = useState([]);
  const [dateMeals, setDateMeals] = useState([]);
  const [reviewLogs, setReviewLogs] = useState([]);

  const [assignedPatients, setAssignedPatients] = useState([]);
  const [dailyReview, setDailyReview] = useState(null);
  const [clinicalNotesInput, setClinicalNotesInput] = useState("");
  const [submittingDailyReview, setSubmittingDailyReview] = useState(false);
  const [dailyHistoryModalOpen, setDailyHistoryModalOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState({});

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMeals, setLoadingMeals] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [bannerMessage, setBannerMessage] = useState({ text: "", type: "" });

  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState("");
  const [changesModalOpen, setChangesModalOpen] = useState(false);
  const [changesComments, setChangesComments] = useState("");
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [clinicalNoteText, setClinicalNoteText] = useState("");
  const [auditModalOpen, setAuditModalOpen] = useState(false);

  const [editPlanModalOpen, setEditPlanModalOpen] = useState(Boolean(initialOpenEdit));
  const [editPlanForm, setEditPlanForm] = useState({
    title: "",
    targetCalories: "",
    targetProteinG: "",
    targetCarbsG: "",
    targetFatG: "",
    targetWaterMl: "",
    notes: "",
  });

  const [editMealModal, setEditMealModal] = useState(null);
  const [editMealForm, setEditMealForm] = useState({
    mealName: "",
    scheduledTime: "",
    cookingInstructions: "",
    notes: "",
    items: [],
  });
  const [savingMealEdit, setSavingMealEdit] = useState(false);

  const effectivePatientId = useMemo(() => {
    if (patientParamId) return Number(patientParamId);
    if (activePlan?.patientUserId) return activePlan.patientUserId;
    return null;
  }, [patientParamId, activePlan]);

  const patientAllergens = useMemo(() => {
    if (!patient?.allergies) return [];
    if (Array.isArray(patient.allergies)) return patient.allergies;
    return String(patient.allergies).split(/[,;\n]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  }, [patient]);

  const toggleItemExpand = useCallback((itemKey) => {
    setExpandedItems((prev) => ({ ...prev, [itemKey]: !prev[itemKey] }));
  }, []);

  const syncEditPlanForm = useCallback((plan) => {
    if (!plan) return;
    setEditPlanForm({
      title: plan.title ?? "",
      targetCalories: plan.targetCalories ?? "",
      targetProteinG: plan.targetProteinG ?? "",
      targetCarbsG: plan.targetCarbsG ?? "",
      targetFatG: plan.targetFatG ?? "",
      targetWaterMl: plan.targetWaterMl ?? "",
      notes: plan.notes ?? "",
    });
  }, []);

  const loadPatientContext = useCallback(async (patientId) => {
    if (!patientId) return;
    try {
      const [patRes, condRes, labRes, reqRes] = await Promise.allSettled([
        api.get(`/doctors/patients/${patientId}`).catch(() => api.get(`/dietitians/patients/${patientId}`)),
        api.get(`/medical/conditions/patient/${patientId}`),
        api.get(`/medical/laboratory/patient/${patientId}`),
        api.get(`/nutrition/requirements/patient/${patientId}/detailed`).catch(() => api.get(`/nutrition/requirements/patient/${patientId}`)),
      ]);
      if (patRes.status === "fulfilled" && patRes.value.data) {
        setPatient(patRes.value.data.data || patRes.value.data);
      }
      if (condRes.status === "fulfilled" && condRes.value.data) {
        const cList = condRes.value.data.data || condRes.value.data || [];
        setConditions(Array.isArray(cList) ? cList : []);
      }
      if (labRes.status === "fulfilled" && labRes.value.data) {
        const lList = labRes.value.data.data || labRes.value.data || [];
        setLabReports(Array.isArray(lList) ? lList : []);
      }
      if (reqRes.status === "fulfilled" && reqRes.value.data) {
        setNutritionReqs(reqRes.value.data.data || reqRes.value.data);
      }
    } catch (err) {
      console.error("Failed to load patient medical dossier", err);
    }
  }, []);

  const loadPlanMeta = useCallback(async (planId, patientId) => {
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

  const fetchCalendar = useCallback(async (patientId, year, month) => {
    if (!patientId) return;
    try {
      await api.get(`/nutrition/diet-plans/calendar?year=${year}&month=${month}&patientUserId=${patientId}`);
    } catch (err) {
      console.error("Failed to fetch calendar", err);
    }
  }, []);

  const fetchMealsForDate = useCallback(async (patientId, date, planIdOverride = null) => {
    if (!patientId || !date) return;
    setLoadingMeals(true);
    try {
      const targetPlanId = planIdOverride || directPlanId || activePlan?.id;
      const planParam = targetPlanId ? `&planId=${targetPlanId}` : "";
      const [mealsRes, reviewRes] = await Promise.allSettled([
        api.get(`/nutrition/diet-plans/date/${date}?patientUserId=${patientId}${planParam}`),
        api.get(`/nutrition/diet-plans/daily-review/${date}?patientUserId=${patientId}${planParam}`),
      ]);
      setDateMeals(mealsRes.status === "fulfilled" && Array.isArray(mealsRes.value.data?.data || mealsRes.value.data)
        ? (mealsRes.value.data?.data || mealsRes.value.data)
        : []);
      if (reviewRes.status === "fulfilled") {
        const rData = reviewRes.value.data?.data || reviewRes.value.data;
        setDailyReview(rData || null);
        setClinicalNotesInput(rData?.clinicalNotes || "");
      } else {
        setDailyReview(null);
        setClinicalNotesInput("");
      }
    } catch (_err) {
      setDateMeals([]);
    } finally {
      setLoadingMeals(false);
    }
  }, []);

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await api.get(isDoctor ? "/doctors/patients" : "/dietitians/patients");
        const list = res.data?.data || res.data || [];
        setAssignedPatients(Array.isArray(list) ? list : []);
      } catch (_e) {
        setAssignedPatients([]);
      }
    };
    fetchPatients();
  }, [isDoctor]);

  useEffect(() => {
    const init = async () => {
      setLoadingInitial(true);
      try {
        let loadedPlan = null;
        if (directPlanId) {
          const res = await api.get(`/nutrition/diet-plans/${directPlanId}`);
          loadedPlan = res.data?.data || res.data;
        } else if (patientParamId) {
          const res = await api.get(`/nutrition/diet-plans/active?patientUserId=${patientParamId}`);
          loadedPlan = res.data?.data || res.data;
        }
        if (loadedPlan) {
          setActivePlan(loadedPlan);
          syncEditPlanForm(loadedPlan);
          const patId = loadedPlan.patientUserId || Number(patientParamId);
          await loadPatientContext(patId);
          await loadPlanMeta(loadedPlan.id, patId);
        } else if (patientParamId) {
          await loadPatientContext(Number(patientParamId));
        }
      } catch (err) {
        setBannerMessage({ text: err.response?.data?.message || "Failed to load diet plan for review.", type: "error" });
      } finally {
        setLoadingInitial(false);
      }
    };
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientParamId, directPlanId]);

  useEffect(() => {
    if (effectivePatientId) {
      fetchCalendar(effectivePatientId, viewYear, viewMonth);
    }
  }, [effectivePatientId, viewYear, viewMonth, fetchCalendar]);

  useEffect(() => {
    if (effectivePatientId && selectedDate) {
      fetchMealsForDate(effectivePatientId, selectedDate);
    }
  }, [effectivePatientId, selectedDate, activePlan?.id, fetchMealsForDate]);

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((p) => p - 1);
      setViewMonth(12);
    } else {
      setViewMonth((p) => p - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((p) => p + 1);
      setViewMonth(1);
    } else {
      setViewMonth((p) => p + 1);
    }
  };

  const handleSwitchVersion = async (versionPlanId) => {
    try {
      setLoadingMeals(true);
      const res = await api.get(`/nutrition/diet-plans/${versionPlanId}`);
      const planData = res.data?.data || res.data;
      if (planData) {
        setActivePlan(planData);
        syncEditPlanForm(planData);
        await loadPlanMeta(planData.id, planData.patientUserId);
        if (planData.patientUserId) {
          await fetchCalendar(planData.patientUserId, viewYear, viewMonth);
          await fetchMealsForDate(planData.patientUserId, selectedDate);
        }
        setBannerMessage({ text: `Switched to viewing Plan Version ${planData.version || 1}.`, type: "success" });
      }
    } catch (err) {
      setBannerMessage({ text: err.response?.data?.message || "Failed to load selected plan version.", type: "error" });
    } finally {
      setLoadingMeals(false);
    }
  };

  const submitDailyAction = async (statusVal, successText) => {
    if (!effectivePatientId || !selectedDate) return;
    if (statusVal === "REJECTED" && (!clinicalNotesInput || !clinicalNotesInput.trim())) {
      setBannerMessage({ text: "Please provide the reason for rejection in the Clinical Notes field.", type: "error" });
      return;
    }
    setSubmittingDailyReview(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/daily-review/${selectedDate}?patientUserId=${effectivePatientId}`, {
        status: statusVal,
        clinicalNotes: clinicalNotesInput,
      });
      setDailyReview(res.data?.data || res.data);
      setBannerMessage({ text: successText, type: statusVal === "APPROVED" || statusVal === "SAVE" ? "success" : "warning" });
      fetchCalendar(effectivePatientId, viewYear, viewMonth);
    } catch (err) {
      setBannerMessage({ text: err.response?.data?.message || "Failed to update daily review", type: "error" });
    } finally {
      setSubmittingDailyReview(false);
    }
  };

  const handleApprove = async () => {
    if (!activePlan?.id) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/approve`, {
        approved: true,
        notes: approvalNotes || `Plan clinically verified and approved by ${roleLabel} ${currentUser?.name || ""}.`,
      });
      setActivePlan(res.data?.data || res.data);
      setApproveModalOpen(false);
      setBannerMessage({ text: `Diet Plan #${activePlan.id} has been formally APPROVED and activated for the patient!`, type: "success" });
      loadPlanMeta(activePlan.id, effectivePatientId);
    } catch (err) {
      setBannerMessage({ text: err.response?.data?.message || "Failed to approve diet plan.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkUnderReview = async () => {
    if (!activePlan?.id) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/under-review`);
      const updated = res.data?.data || res.data;
      if (updated) setActivePlan(updated);
      setBannerMessage({ text: `Plan #${activePlan.id} marked as Under Review.`, type: "info" });
      loadPlanMeta(activePlan.id, effectivePatientId);
    } catch (err) {
      setBannerMessage({ text: err.response?.data?.message || "Failed to mark plan under review.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestChanges = async () => {
    if (!activePlan?.id || !changesComments.trim()) {
      setBannerMessage({ text: "Please enter the specific clinical changes or revisions required.", type: "error" });
      return;
    }
    setActionLoading(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/request-changes`, {
        action: "REQUEST_CHANGES",
        comments: changesComments.trim(),
      });
      setActivePlan(res.data?.data || res.data);
      setChangesModalOpen(false);
      setBannerMessage({ text: "Revision comments transmitted. The patient and care team have been notified.", type: "warning" });
      loadPlanMeta(activePlan.id, effectivePatientId);
    } catch (err) {
      setBannerMessage({ text: err.response?.data?.message || "Failed to request changes.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!activePlan?.id || !rejectReason.trim()) {
      setBannerMessage({ text: "A mandatory clinical reason is required to reject a diet plan.", type: "error" });
      return;
    }
    setActionLoading(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/reject`, {
        action: "REJECT",
        comments: rejectReason.trim(),
      });
      setActivePlan(res.data?.data || res.data);
      setRejectModalOpen(false);
      setBannerMessage({ text: `Diet Plan #${activePlan.id} has been REJECTED. Clinical rationale saved.`, type: "error" });
      loadPlanMeta(activePlan.id, effectivePatientId);
    } catch (err) {
      setBannerMessage({ text: err.response?.data?.message || "Failed to reject plan.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddNotes = async () => {
    if (!activePlan?.id || !clinicalNoteText.trim()) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/notes`, {
        action: "ADD_NOTE",
        comments: clinicalNoteText.trim(),
      });
      setActivePlan(res.data?.data || res.data);
      setNotesModalOpen(false);
      setBannerMessage({ text: "Clinical observations recorded successfully.", type: "success" });
      loadPlanMeta(activePlan.id, effectivePatientId);
    } catch (err) {
      setBannerMessage({ text: err.response?.data?.message || "Failed to add clinical notes.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSavePlanTargets = async (e) => {
    e.preventDefault();
    if (!activePlan?.id) return;
    setActionLoading(true);
    const num = (v) => (v === "" || v == null ? null : Number(v));
    try {
      const res = await api.put(`/nutrition/diet-plans/${activePlan.id}`, {
        title: editPlanForm.title,
        targetCalories: num(editPlanForm.targetCalories),
        targetProteinG: num(editPlanForm.targetProteinG),
        targetCarbsG: num(editPlanForm.targetCarbsG),
        targetFatG: num(editPlanForm.targetFatG),
        targetWaterMl: num(editPlanForm.targetWaterMl),
        notes: editPlanForm.notes,
      });
      const updated = res.data?.data || res.data;
      setActivePlan(updated);
      syncEditPlanForm(updated);
      setEditPlanModalOpen(false);
      setBannerMessage({ text: "Diet plan targets updated.", type: "success" });
    } catch (err) {
      setBannerMessage({ text: err.response?.data?.message || "Failed to update diet plan targets.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateNewVersion = async () => {
    if (!activePlan?.id) return;
    setActionLoading(true);
    try {
      const reasonText = `Version ${(activePlan.version || 1) + 1} initiated by ${roleLabel} for clinical customization.`;
      const res = await api.post(
        `/nutrition/diet-plans/${activePlan.id}/new-version?reason=${encodeURIComponent(reasonText)}`
      );
      const newPlan = res.data?.data || res.data;
      setActivePlan(newPlan);
      syncEditPlanForm(newPlan);
      setBannerMessage({ text: `Version ${newPlan.version || 2} created in PENDING_REVIEW state. You can now edit meals safely.`, type: "success" });
      if (effectivePatientId) {
        loadPlanMeta(newPlan.id, effectivePatientId);
        fetchCalendar(effectivePatientId, viewYear, viewMonth);
        fetchMealsForDate(effectivePatientId, selectedDate);
      }
    } catch (err) {
      setBannerMessage({ text: err.response?.data?.message || "Failed to create new plan version.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenEditMeal = (meal) => {
    setEditMealModal(meal);
    setEditMealForm({
      mealName: cleanMealName(meal.mealName || ""),
      scheduledTime: meal.scheduledTime || "08:00",
      cookingInstructions: meal.cookingInstructions || "",
      notes: meal.notes || "",
      items:
        meal.items && meal.items.length > 0
          ? meal.items.map((it) => ({
              foodName: it.foodName || "",
              quantityG: it.quantityG || 100,
              servingUnit: it.servingUnit || "g",
            }))
          : [{ foodName: meal.mealName || "Main Meal Item", quantityG: 150, servingUnit: "g" }],
    });
  };

  const handleSaveMealIngredients = async (e) => {
    e.preventDefault();
    if (!activePlan?.id || !editMealModal?.id) return;
    setSavingMealEdit(true);
    try {
      const res = await api.put(`/nutrition/diet-plans/${activePlan.id}/meals/${editMealModal.id}/ingredients`, {
        mealName: editMealForm.mealName,
        scheduledTime: editMealForm.scheduledTime,
        cookingInstructions: editMealForm.cookingInstructions,
        notes: editMealForm.notes,
        items: editMealForm.items.map((it) => ({
          foodName: it.foodName,
          quantityG: it.quantityG !== "" && it.quantityG != null ? Number(it.quantityG) : 50,
          servingUnit: it.servingUnit || "g",
        })),
      });
      const updatedMeal = res.data?.data || res.data;
      setDateMeals((prev) => prev.map((m) => (m.id === updatedMeal.id ? updatedMeal : m)));
      setEditMealModal(null);
      setBannerMessage({ text: `Meal "${updatedMeal.mealName}" and ingredients updated! Nutritional totals recalculated.`, type: "success" });
      if (effectivePatientId) fetchCalendar(effectivePatientId, viewYear, viewMonth);
    } catch (err) {
      setBannerMessage({ text: err.response?.data?.message || "Failed to update meal ingredients.", type: "error" });
    } finally {
      setSavingMealEdit(false);
    }
  };

  const calendarGrid = useMemo(() => {
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const firstDayIndex = new Date(viewYear, viewMonth - 1, 1).getDay();
    const offset = (firstDayIndex + 6) % 7;
    const cells = [];
    for (let p = 0; p < offset; p++) cells.push({ isPadding: true, key: `pad-${p}` });
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        isPadding: false,
        key: `day-${d}`,
        dayNumber: d,
        dateStr,
        isSelected: dateStr === selectedDate,
        isToday: dateStr === todayStr,
      });
    }
    return cells;
  }, [viewYear, viewMonth, selectedDate, todayStr]);

  const dailyTotals = useMemo(() => {
    let cal = 0, pro = 0, carb = 0, fat = 0, fib = 0;
    dateMeals.forEach((m) => {
      cal += Number(m.totalCalories ?? m.calories) || 0;
      pro += Number(m.totalProteinG ?? m.proteinG) || 0;
      carb += Number(m.totalCarbsG ?? m.carbsG) || 0;
      fat += Number(m.totalFatG ?? m.fatG) || 0;
      fib += Number(m.totalFiberG ?? m.fiberG) || 0;
    });
    return {
      calories: Math.round(cal),
      protein: Math.round(pro * 10) / 10,
      carbs: Math.round(carb * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      fiber: Math.round(fib * 10) / 10,
    };
  }, [dateMeals]);

  return {
    todayStr,
    currentUser,
    isDoctor,
    isDietitian,
    roleLabel,
    selectedDate,
    setSelectedDate,
    viewYear,
    viewMonth,
    patient,
    conditions,
    labReports,
    nutritionReqs,
    activePlan,
    planVersions,
    dateMeals,
    reviewLogs,
    assignedPatients,
    dailyReview,
    clinicalNotesInput,
    setClinicalNotesInput,
    submittingDailyReview,
    dailyHistoryModalOpen,
    setDailyHistoryModalOpen,
    expandedItems,
    toggleItemExpand,
    loadingInitial,
    loadingMeals,
    actionLoading,
    bannerMessage,
    setBannerMessage,
    approveModalOpen,
    setApproveModalOpen,
    approvalNotes,
    setApprovalNotes,
    changesModalOpen,
    setChangesModalOpen,
    changesComments,
    setChangesComments,
    rejectModalOpen,
    setRejectModalOpen,
    rejectReason,
    setRejectReason,
    notesModalOpen,
    setNotesModalOpen,
    clinicalNoteText,
    setClinicalNoteText,
    auditModalOpen,
    setAuditModalOpen,
    editPlanModalOpen,
    setEditPlanModalOpen,
    editPlanForm,
    setEditPlanForm,
    editMealModal,
    setEditMealModal,
    editMealForm,
    setEditMealForm,
    savingMealEdit,
    effectivePatientId,
    patientAllergens,
    calendarGrid,
    dailyTotals,
    fetchMealsForDate,
    handlePrevMonth,
    handleNextMonth,
    handleSwitchVersion,
    handleApproveDailyMeals: () => submitDailyAction("APPROVED", `Day's meals for ${selectedDate} approved successfully!`),
    handleRequestChangesDailyMeals: () => submitDailyAction("CHANGES_REQUESTED", `Changes requested for ${selectedDate} meals. Clinical instructions saved.`),
    handleRejectDailyMeals: () => submitDailyAction("REJECTED", `Day's meals for ${selectedDate} marked as Rejected. Feedback recorded.`),
    handleSaveClinicalNotes: () => submitDailyAction(dailyReview?.status || "PENDING", `Clinical notes saved for ${selectedDate}.`),
    handleApprove,
    handleMarkUnderReview,
    handleRequestChanges,
    handleReject,
    handleAddNotes,
    handleSavePlanTargets,
    handleCreateNewVersion,
    handleOpenEditMeal,
    handleSaveMealIngredients,
  };
}
