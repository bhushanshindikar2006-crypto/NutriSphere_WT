import { useState, useEffect, useMemo, useCallback, Fragment } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown,
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Activity, 
  FileText, 
  Utensils, 
  Edit3, 
  Plus, 
  Trash2, 
  User, 
  History, 
  Save, 
  Copy,
  ClipboardCheck,
  AlertCircle
} from "lucide-react";
import api from "../../services/api";
import Card from "../../components/common/Card";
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

export default function DietPlanReview() {
  const { id: patientParamId, planId: directPlanId } = useParams();
  const navigate = useNavigate();
  const todayStr = useMemo(() => getKolkataDate(), []);

  // Determine user role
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

  // Navigation & Calendar state
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [viewYear, setViewYear] = useState(() => Number(todayStr.split("-")[0]));
  const [viewMonth, setViewMonth] = useState(() => Number(todayStr.split("-")[1]));

  // Clinical & Plan Data
  const [patient, setPatient] = useState(null);
  const [conditions, setConditions] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [nutritionReqs, setNutritionReqs] = useState(null);

  const [activePlan, setActivePlan] = useState(null);
  const [planVersions, setPlanVersions] = useState([]);
  const [_calendarMonth, setCalendarMonth] = useState(null);
  const [dateMeals, setDateMeals] = useState([]);
  const [reviewLogs, setReviewLogs] = useState([]);

  // Daily Meal Review States
  const [assignedPatients, setAssignedPatients] = useState([]);
  const [dailyReview, setDailyReview] = useState(null);
  const [clinicalNotesInput, setClinicalNotesInput] = useState("");
  const [_loadingDailyReview, setLoadingDailyReview] = useState(false);
  const [submittingDailyReview, setSubmittingDailyReview] = useState(false);
  const [dailyHistoryModalOpen, setDailyHistoryModalOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState({});

  const toggleItemExpand = useCallback((itemKey) => {
    setExpandedItems(prev => ({
      ...prev,
      [itemKey]: !prev[itemKey]
    }));
  }, []);

  // Loading States
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMeals, setLoadingMeals] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [bannerMessage, setBannerMessage] = useState({ text: "", type: "" });

  // Clinician Action Modals
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState("");

  const [changesModalOpen, setChangesModalOpen] = useState(false);
  const [changesComments, setChangesComments] = useState("");

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [clinicalNoteText, setClinicalNoteText] = useState("");

  const [auditModalOpen, setAuditModalOpen] = useState(false);

  // Meal & Ingredient Edit Modal
  const [editMealModal, setEditMealModal] = useState(null);
  const [editMealForm, setEditMealForm] = useState({
    mealName: "",
    scheduledTime: "",
    cookingInstructions: "",
    notes: "",
    items: []
  });
  const [savingMealEdit, setSavingMealEdit] = useState(false);

  // Derive target patient ID
  const effectivePatientId = useMemo(() => {
    if (patientParamId) return Number(patientParamId);
    if (activePlan?.patientUserId) return activePlan.patientUserId;
    return null;
  }, [patientParamId, activePlan]);

  // Patient Allergies List
  const patientAllergens = useMemo(() => {
    if (!patient?.allergies) return [];
    if (Array.isArray(patient.allergies)) return patient.allergies;
    return String(patient.allergies).split(/[,;\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
  }, [patient]);

  // Load Patient Medical Context
  const loadPatientContext = useCallback(async (patientId) => {
    if (!patientId) return;
    try {
      const [patRes, condRes, labRes, reqRes] = await Promise.allSettled([
        api.get(`/doctors/patients/${patientId}`).catch(() => api.get(`/dietitians/patients/${patientId}`)),
        api.get(`/medical/conditions?patientId=${patientId}`),
        api.get(`/medical/laboratory?patientId=${patientId}`),
        api.get(`/nutrition/requirements/patient/${patientId}`).catch(() => api.get("/nutrition/requirements/my"))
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

  // Load Plan Versions & Review Logs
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

  // Fetch Calendar Month for patient
  const fetchCalendar = useCallback(async (patientId, year, month) => {
    if (!patientId) return;
    try {
      const res = await api.get(`/nutrition/diet-plans/calendar?year=${year}&month=${month}&patientUserId=${patientId}`);
      setCalendarMonth(res.data?.data || res.data || null);
    } catch (err) {
      console.error("Failed to fetch calendar", err);
    }
  }, []);

  // Fetch Meals & Daily Review for Selected Date
  const fetchMealsForDate = useCallback(async (patientId, date) => {
    if (!patientId || !date) return;
    setLoadingMeals(true);
    setLoadingDailyReview(true);
    try {
      const [mealsRes, reviewRes] = await Promise.allSettled([
        api.get(`/nutrition/diet-plans/date/${date}?patientUserId=${patientId}`),
        api.get(`/nutrition/diet-plans/daily-review/${date}?patientUserId=${patientId}`)
      ]);

      if (mealsRes.status === "fulfilled") {
        const mList = mealsRes.value.data?.data || mealsRes.value.data || [];
        setDateMeals(Array.isArray(mList) ? mList : []);
      } else {
        setDateMeals([]);
      }

      if (reviewRes.status === "fulfilled") {
        const rData = reviewRes.value.data?.data || reviewRes.value.data;
        setDailyReview(rData || null);
        setClinicalNotesInput(rData?.clinicalNotes || "");
      } else {
        setDailyReview(null);
        setClinicalNotesInput("");
      }
    } catch (err) {
      console.error("Failed to fetch meals for date", err);
      setDateMeals([]);
    } finally {
      setLoadingMeals(false);
      setLoadingDailyReview(false);
    }
  }, []);

  // Fetch Assigned Patients for Quick Switching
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

  // Initial Load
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
          const patId = loadedPlan.patientUserId || Number(patientParamId);
          await loadPatientContext(patId);
          await loadPlanMeta(loadedPlan.id, patId);
          await fetchCalendar(patId, viewYear, viewMonth);
          await fetchMealsForDate(patId, selectedDate);

          // If plan is PENDING_REVIEW, automatically flag as UNDER_REVIEW for this clinician
          if (loadedPlan.status === "PENDING_REVIEW" || loadedPlan.status === "SUBMITTED") {
            try {
              const reviewRes = await api.post(`/nutrition/diet-plans/${loadedPlan.id}/under-review`);
              const updated = reviewRes.data?.data || reviewRes.data;
              if (updated) setActivePlan(updated);
            } catch (_e) {
              /* ignore under-review auto-flag error */
            }
          }
        } else if (patientParamId) {
          await loadPatientContext(Number(patientParamId));
        }
      } catch (err) {
        console.error("Failed initial review setup", err);
        setBannerMessage({ text: err.response?.data?.message || "Failed to load diet plan for review.", type: "error" });
      } finally {
        setLoadingInitial(false);
      }
    };
    init();
  }, [patientParamId, directPlanId, loadPatientContext, loadPlanMeta, fetchCalendar, fetchMealsForDate, viewYear, viewMonth, selectedDate]);

  // Calendar Navigation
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

  // Switch Plan Version
  const handleSwitchVersion = async (versionPlanId) => {
    try {
      setLoadingMeals(true);
      const res = await api.get(`/nutrition/diet-plans/${versionPlanId}`);
      const planData = res.data?.data || res.data;
      if (planData) {
        setActivePlan(planData);
        await loadPlanMeta(planData.id, planData.patientUserId);
        if (planData.patientUserId) {
          await fetchCalendar(planData.patientUserId, viewYear, viewMonth);
          await fetchMealsForDate(planData.patientUserId, selectedDate);
        }
        setBannerMessage({ text: `Switched to viewing Plan Version ${planData.version || 1}.`, type: "success" });
      }
    } catch (err) {
      console.error("Failed to switch version", err);
      alert("Failed to load selected plan version.");
    } finally {
      setLoadingMeals(false);
    }
  };

  // Action: Approve Day's Meals
  const handleApproveDailyMeals = async () => {
    if (!effectivePatientId || !selectedDate) return;
    setSubmittingDailyReview(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/daily-review/${selectedDate}?patientUserId=${effectivePatientId}`, {
        status: "APPROVED",
        clinicalNotes: clinicalNotesInput
      });
      const updated = res.data?.data || res.data;
      setDailyReview(updated);
      setBannerMessage({ text: `Day's meals for ${selectedDate} approved successfully!`, type: "success" });
      fetchCalendar(effectivePatientId, viewYear, viewMonth);
    } catch (err) {
      console.error("Daily approval failed", err);
      setBannerMessage({ text: err.response?.data?.message || "Failed to approve day's meals", type: "error" });
    } finally {
      setSubmittingDailyReview(false);
    }
  };

  // Action: Request Changes for Day
  const handleRequestChangesDailyMeals = async () => {
    if (!effectivePatientId || !selectedDate) return;
    setSubmittingDailyReview(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/daily-review/${selectedDate}?patientUserId=${effectivePatientId}`, {
        status: "CHANGES_REQUESTED",
        clinicalNotes: clinicalNotesInput
      });
      const updated = res.data?.data || res.data;
      setDailyReview(updated);
      setBannerMessage({ text: `Changes requested for ${selectedDate} meals. Clinical instructions saved.`, type: "warning" });
      fetchCalendar(effectivePatientId, viewYear, viewMonth);
    } catch (err) {
      console.error("Daily changes request failed", err);
      setBannerMessage({ text: err.response?.data?.message || "Failed to request changes", type: "error" });
    } finally {
      setSubmittingDailyReview(false);
    }
  };

  // Action: Reject Day's Meals
  const handleRejectDailyMeals = async () => {
    if (!effectivePatientId || !selectedDate) return;
    if (!clinicalNotesInput || !clinicalNotesInput.trim()) {
      alert("Please provide the reason for rejection in the Clinical Notes field.");
      return;
    }
    setSubmittingDailyReview(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/daily-review/${selectedDate}?patientUserId=${effectivePatientId}`, {
        status: "REJECTED",
        clinicalNotes: clinicalNotesInput
      });
      const updated = res.data?.data || res.data;
      setDailyReview(updated);
      setBannerMessage({ text: `Day's meals for ${selectedDate} marked as Rejected. Feedback recorded.`, type: "warning" });
      fetchCalendar(effectivePatientId, viewYear, viewMonth);
    } catch (err) {
      console.error("Daily rejection failed", err);
      setBannerMessage({ text: err.response?.data?.message || "Failed to reject day's meals", type: "error" });
    } finally {
      setSubmittingDailyReview(false);
    }
  };

  // Action: Save Clinical Notes
  const handleSaveClinicalNotes = async () => {
    if (!effectivePatientId || !selectedDate) return;
    setSubmittingDailyReview(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/daily-review/${selectedDate}?patientUserId=${effectivePatientId}`, {
        status: dailyReview?.status || "PENDING",
        clinicalNotes: clinicalNotesInput
      });
      const updated = res.data?.data || res.data;
      setDailyReview(updated);
      setBannerMessage({ text: `Clinical notes saved for ${selectedDate}.`, type: "success" });
    } catch (err) {
      console.error("Failed to save clinical notes", err);
      setBannerMessage({ text: err.response?.data?.message || "Failed to save clinical notes", type: "error" });
    } finally {
      setSubmittingDailyReview(false);
    }
  };

  // Action: Approve Plan
  const handleApprove = async () => {
    if (!activePlan?.id) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/approve`, {
        approved: true,
        notes: approvalNotes || `Plan clinically verified and approved by ${roleLabel} ${currentUser?.name || ""}.`
      });
      const updated = res.data?.data || res.data;
      setActivePlan(updated);
      setApproveModalOpen(false);
      setBannerMessage({ 
        text: `Diet Plan #${activePlan.id} has been formally APPROVED and activated for the patient!`, 
        type: "success" 
      });
      loadPlanMeta(activePlan.id, effectivePatientId);
    } catch (err) {
      console.error("Approval failed", err);
      alert(err.response?.data?.message || "Failed to approve diet plan.");
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Request Changes
  const handleRequestChanges = async () => {
    if (!activePlan?.id) return;
    if (!changesComments.trim()) {
      alert("Please enter the specific clinical changes or revisions required.");
      return;
    }
    setActionLoading(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/request-changes`, {
        comments: changesComments.trim()
      });
      const updated = res.data?.data || res.data;
      setActivePlan(updated);
      setChangesModalOpen(false);
      setBannerMessage({ 
        text: "Revision comments transmitted. The patient and care team have been notified.", 
        type: "warning" 
      });
      loadPlanMeta(activePlan.id, effectivePatientId);
    } catch (err) {
      console.error("Request changes failed", err);
      alert(err.response?.data?.message || "Failed to request changes.");
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Reject Plan
  const handleReject = async () => {
    if (!activePlan?.id) return;
    if (!rejectReason.trim()) {
      alert("A mandatory clinical reason is required to reject a diet plan.");
      return;
    }
    setActionLoading(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/reject`, {
        reason: rejectReason.trim()
      });
      const updated = res.data?.data || res.data;
      setActivePlan(updated);
      setRejectModalOpen(false);
      setBannerMessage({ 
        text: `Diet Plan #${activePlan.id} has been REJECTED. Clinical rationale saved.`, 
        type: "error" 
      });
      loadPlanMeta(activePlan.id, effectivePatientId);
    } catch (err) {
      console.error("Rejection failed", err);
      alert(err.response?.data?.message || "Failed to reject plan.");
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Add Clinical Notes
  const handleAddNotes = async () => {
    if (!activePlan?.id) return;
    if (!clinicalNoteText.trim()) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/notes`, {
        notes: clinicalNoteText.trim()
      });
      const updated = res.data?.data || res.data;
      setActivePlan(updated);
      setNotesModalOpen(false);
      setBannerMessage({ text: "Clinical observations recorded successfully.", type: "success" });
      loadPlanMeta(activePlan.id, effectivePatientId);
    } catch (err) {
      console.error("Failed to add notes", err);
      alert(err.response?.data?.message || "Failed to add clinical notes.");
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Create New Version for Modification
  const handleCreateNewVersion = async () => {
    if (!activePlan?.id) return;
    const confirmCreate = window.confirm(
      "Create a new plan version (Version " + ((activePlan.version || 1) + 1) + ")?\nThis allows you to customize meals while keeping the active plan running until new revisions are approved."
    );
    if (!confirmCreate) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/nutrition/diet-plans/${activePlan.id}/new-version`, {
        notes: `Version ${(activePlan.version || 1) + 1} initiated by ${roleLabel} for clinical customization.`
      });
      const newPlan = res.data?.data || res.data;
      setActivePlan(newPlan);
      setBannerMessage({ 
        text: `Version ${newPlan.version || 2} created in PENDING_REVIEW state. You can now edit meals safely.`, 
        type: "success" 
      });
      if (effectivePatientId) {
        loadPlanMeta(newPlan.id, effectivePatientId);
        fetchCalendar(effectivePatientId, viewYear, viewMonth);
        fetchMealsForDate(effectivePatientId, selectedDate);
      }
    } catch (err) {
      console.error("Failed to create new version", err);
      alert(err.response?.data?.message || "Failed to create new plan version.");
    } finally {
      setActionLoading(false);
    }
  };

  // Open Edit Meal / Ingredients Modal
  const handleOpenEditMeal = (meal) => {
    setEditMealModal(meal);
    setEditMealForm({
      mealName: cleanMealName(meal.mealName || ""),
      scheduledTime: meal.scheduledTime || "08:00",
      cookingInstructions: meal.cookingInstructions || "",
      notes: meal.notes || "",
      items: (meal.items && meal.items.length > 0) ? meal.items.map(it => ({
        foodName: it.foodName || "",
        quantityG: it.quantityG || 100,
        servingUnit: it.servingUnit || "g",
        calories: it.calories || 0,
        proteinG: it.proteinG || 0,
        carbsG: it.carbsG || 0,
        fatG: it.fatG || 0
      })) : [
        {
          foodName: meal.mealName || "Main Meal Item",
          quantityG: 150,
          servingUnit: "g",
          calories: meal.calories || 200,
          proteinG: meal.proteinG || 8,
          carbsG: meal.carbsG || 25,
          fatG: meal.fatG || 5
        }
      ]
    });
  };

  // Save Meal & Ingredients with Automatic Macro Recalculation
  const handleSaveMealIngredients = async (e) => {
    e.preventDefault();
    if (!activePlan?.id || !editMealModal?.id) return;
    setSavingMealEdit(true);
    try {
      const payload = {
        mealName: editMealForm.mealName,
        scheduledTime: editMealForm.scheduledTime,
        cookingInstructions: editMealForm.cookingInstructions,
        notes: editMealForm.notes,
        items: editMealForm.items.map(it => ({
          foodName: it.foodName,
          quantityG: Number(it.quantityG) || 50,
          servingUnit: it.servingUnit || "g"
        }))
      };

      const res = await api.post(
        `/nutrition/diet-plans/${activePlan.id}/meals/${editMealModal.id}/ingredients`,
        payload
      );
      const updatedMeal = res.data?.data || res.data;

      // Update date meals list with recalculated meal
      setDateMeals(prev => prev.map(m => m.id === updatedMeal.id ? updatedMeal : m));
      setEditMealModal(null);
      setBannerMessage({ 
        text: `Meal "${updatedMeal.mealName}" and ingredients updated! Nutritional totals recalculated.`, 
        type: "success" 
      });

      // Refresh calendar & totals
      if (effectivePatientId) {
        fetchCalendar(effectivePatientId, viewYear, viewMonth);
      }
    } catch (err) {
      console.error("Failed to update meal ingredients", err);
      alert(err.response?.data?.message || "Failed to update meal ingredients.");
    } finally {
      setSavingMealEdit(false);
    }
  };

  // Add ingredient row in modal
  const handleAddIngredientRow = () => {
    setEditMealForm(prev => ({
      ...prev,
      items: [
        ...prev.items,
        { foodName: "", quantityG: 50, servingUnit: "g", calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
      ]
    }));
  };

  // Remove ingredient row in modal
  const handleRemoveIngredientRow = (idx) => {
    setEditMealForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx)
    }));
  };

  // Update ingredient field
  const handleUpdateIngredientField = (idx, field, value) => {
    setEditMealForm(prev => {
      const updated = [...prev.items];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, items: updated };
    });
  };

  // Calendar Grid Calculation
  const calendarGrid = useMemo(() => {
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const firstDayIndex = new Date(viewYear, viewMonth - 1, 1).getDay();
    const offset = (firstDayIndex + 6) % 7; // Monday = 0
    const cells = [];

    for (let p = 0; p < offset; p++) {
      cells.push({ isPadding: true, key: `pad-${p}` });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const isSelected = dateStr === selectedDate;
      const isToday = dateStr === todayStr;
      cells.push({
        isPadding: false,
        key: `day-${d}`,
        dayNumber: d,
        dateStr,
        isSelected,
        isToday
      });
    }
    return cells;
  }, [viewYear, viewMonth, selectedDate, todayStr]);

  // Daily Planned Totals
  const dailyTotals = useMemo(() => {
    let cal = 0, pro = 0, carb = 0, fat = 0, fib = 0;
    dateMeals.forEach(m => {
      cal += Number(m.calories) || 0;
      pro += Number(m.proteinG) || 0;
      carb += Number(m.carbsG) || 0;
      fat += Number(m.fatG) || 0;
      fib += Number(m.fiberG) || 0;
    });
    return {
      calories: Math.round(cal),
      protein: Math.round(pro * 10) / 10,
      carbs: Math.round(carb * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      fiber: Math.round(fib * 10) / 10
    };
  }, [dateMeals]);

  // Nutritional Targets
  const targetCalories = activePlan?.targetCalories || nutritionReqs?.targetCalories || 2000;
  const targetProtein = activePlan?.targetProteinG || nutritionReqs?.proteinG || 65;
  const targetCarbs = activePlan?.targetCarbsG || nutritionReqs?.carbsG || 250;
  const targetFat = activePlan?.targetFatG || nutritionReqs?.fatG || 55;
  const targetFiber = activePlan?.targetFiberG || nutritionReqs?.fiberG || 30;
  const targetWaterMl = activePlan?.targetWaterMl || nutritionReqs?.waterMl || 2500;

  if (loadingInitial) {
    return (
      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "2rem 1rem" }}>
        <LoadingSkeleton count={8} />
      </div>
    );
  }

  const status = activePlan?.status || "PENDING_REVIEW";
  const isApproved = status === "APPROVED";
  const isChangesReq = status === "CHANGES_REQUESTED";
  const isRejected = status === "REJECTED";
  const isPending = status === "PENDING_REVIEW" || status === "SUBMITTED";
  const isUnderReview = status === "UNDER_REVIEW";

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", display: "grid", gap: "1.5rem", paddingBottom: "5rem" }}>
      
      {/* Top Header & Breadcrumb */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <button
            onClick={() => navigate(isDoctor ? "/doctor/patients" : "/dietitian/patients")}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.85rem" }}
          >
            <ArrowLeft size={16} /> Back to Patients
          </button>
          <div>
            <h1 style={{ fontSize: "1.65rem", fontWeight: 800, margin: 0, color: "var(--text-main)", letterSpacing: "-0.02em" }}>
              Clinical Diet Plan Review & Verification
            </h1>
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flexWrap: "wrap", marginTop: "0.25rem" }}>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-muted)" }}>
                Attending Clinician: <strong>{currentUser?.name || "Healthcare Specialist"}</strong> ({roleLabel})
              </p>
              {assignedPatients.length > 0 && (
                <div style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", background: "#f8fafc", padding: "0.2rem 0.55rem", borderRadius: "6px", border: "1px solid var(--border-color)" }}>
                  <User size={13} color="var(--primary)" />
                  <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-muted)" }}>Switch Patient:</span>
                  <select
                    value={effectivePatientId || ""}
                    onChange={(e) => {
                      const newPatId = e.target.value;
                      if (newPatId) {
                        navigate(isDoctor ? `/doctor/patients/${newPatId}/diet-plan` : `/dietitian/patients/${newPatId}/diet-plan`);
                      }
                    }}
                    style={{
                      padding: "0.2rem 0.4rem",
                      borderRadius: "4px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      color: "var(--text-main)",
                      cursor: "pointer"
                    }}
                  >
                    {assignedPatients.map(p => {
                      const pId = p.patientUserId || p.userId || p.id;
                      const pName = p.fullName || p.name || `Patient #${pId}`;
                      return (
                        <option key={pId} value={pId}>
                          {pName} {p.primaryCondition ? `(${p.primaryCondition})` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action Toolbar Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            onClick={() => setAuditModalOpen(true)}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem" }}
          >
            <History size={15} /> Review Trail ({reviewLogs.length})
          </button>
          
          <button
            onClick={handleCreateNewVersion}
            disabled={actionLoading}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem" }}
            title="Create a new version to modify meals while keeping active plan intact"
          >
            <Copy size={15} /> Create New Version
          </button>

          <button
            onClick={() => setNotesModalOpen(true)}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem" }}
          >
            <FileText size={15} /> Add Notes
          </button>

          {!isApproved && (
            <button
              onClick={() => {
                setChangesComments("");
                setChangesModalOpen(true);
              }}
              disabled={actionLoading}
              className="btn btn-outline"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem", borderColor: "#f97316", color: "#c2410c" }}
            >
              <AlertTriangle size={15} /> Request Changes
            </button>
          )}

          {!isRejected && (
            <button
              onClick={() => {
                setRejectReason("");
                setRejectModalOpen(true);
              }}
              disabled={actionLoading}
              className="btn btn-outline"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem", borderColor: "#ef4444", color: "#b91c1c" }}
            >
              <XCircle size={15} /> Reject
            </button>
          )}

          {!isApproved && (
            <button
              onClick={() => {
                setApprovalNotes("");
                setApproveModalOpen(true);
              }}
              disabled={actionLoading}
              className="btn btn-primary"
              style={{ 
                display: "inline-flex", 
                alignItems: "center", 
                gap: "0.35rem", 
                fontSize: "0.85rem",
                background: "#10b981",
                borderColor: "#10b981"
              }}
            >
              <ShieldCheck size={16} /> Approve 30-Day Plan
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {bannerMessage.text && (
        <div style={{
          padding: "0.85rem 1.25rem",
          borderRadius: "var(--radius-md)",
          fontWeight: 600,
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          background: bannerMessage.type === "success" ? "#ecfdf5" : bannerMessage.type === "warning" ? "#fff7ed" : "#fef2f2",
          border: `1.5px solid ${bannerMessage.type === "success" ? "#a7f3d0" : bannerMessage.type === "warning" ? "#fed7aa" : "#fecaca"}`,
          color: bannerMessage.type === "success" ? "#065f46" : bannerMessage.type === "warning" ? "#9a3412" : "#991b1b"
        }}>
          {bannerMessage.type === "success" && <CheckCircle2 size={18} />}
          {bannerMessage.type === "warning" && <AlertTriangle size={18} />}
          {bannerMessage.type === "error" && <XCircle size={18} />}
          <span style={{ flex: 1 }}>{bannerMessage.text}</span>
          <button 
            onClick={() => setBannerMessage({ text: "", type: "" })}
            style={{ background: "transparent", border: "none", cursor: "pointer", color: "inherit", fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Patient Dossier & Medical Context Strip */}
      <Card style={{ padding: "1.25rem 1.5rem", background: "#ffffff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#e0f2fe", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <User size={24} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 800, color: "var(--text-main)" }}>
                  {patient?.fullName || `${patient?.firstName || ""} ${patient?.lastName || ""}`.trim() || `Patient #${effectivePatientId}`}
                </h3>
                <span className="badge" style={{ background: "#f1f5f9", color: "#475569", fontSize: "0.75rem" }}>
                  ID #{effectivePatientId}
                </span>
              </div>
              <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "0.2rem", flexWrap: "wrap" }}>
                <span>{patient?.age ? `${patient.age} yrs` : "Age: N/A"} • {patient?.gender || "Gender: N/A"}</span>
                <span>•</span>
                <span>Weight: {patient?.weightKg ? `${patient.weightKg} kg` : "N/A"}</span>
                <span>•</span>
                <span>Blood: {patient?.bloodGroup || patient?.bloodType || "N/A"}</span>
                <span>•</span>
                <span>Doctor: <strong>{patient?.assignedDoctor || "Assigned"}</strong></span>
                <span>•</span>
                <span>Dietitian: <strong>{patient?.assignedDietitian || "Assigned"}</strong></span>
              </div>
            </div>
          </div>

          {/* Active Diagnosed Conditions */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", maxWidth: "450px" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
              Clinical Conditions ({conditions.length})
            </div>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {conditions.length === 0 ? (
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>None diagnosed</span>
              ) : (
                conditions.map(c => (
                  <span key={c.id} style={{
                    background: "#fef3c7",
                    color: "#92400e",
                    border: "1px solid #fde68a",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "6px",
                    fontSize: "0.75rem",
                    fontWeight: 600
                  }}>
                    {c.conditionName} {c.icdCode ? `(${c.icdCode})` : ""}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Known Allergies Highlight */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
              Food Allergies ({patientAllergens.length})
            </div>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {patientAllergens.length === 0 ? (
                <span style={{ fontSize: "0.8rem", color: "#10b981", fontWeight: 600 }}>No known allergies</span>
              ) : (
                patientAllergens.map((al, idx) => (
                  <span key={idx} style={{
                    background: "#fee2e2",
                    color: "#991b1b",
                    border: "1px solid #fecaca",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "6px",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    textTransform: "capitalize"
                  }}>
                    ⚠️ {al}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Diagnostic Lab Highlights */}
          {labReports.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                Laboratory Reports ({labReports.length})
              </div>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                {labReports.slice(0, 3).map((r, rIdx) => (
                  <span key={r.id || rIdx} style={{
                    background: "#f0fdf4",
                    color: "#166534",
                    border: "1px solid #bbf7d0",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "6px",
                    fontSize: "0.75rem",
                    fontWeight: 600
                  }}>
                    {r.testName || "CMP Panel"}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Plan Status & Multi-Clinician Review Status Card */}
      <Card style={{ padding: "1.25rem 1.5rem", background: "#ffffff", border: isApproved ? "1.5px solid #86efac" : isChangesReq ? "1.5px solid #fed7aa" : isRejected ? "1.5px solid #fecaca" : "1.5px solid #bfdbfe" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.35rem", flexWrap: "wrap" }}>
              <span style={{
                background: isApproved ? "#dcfce7" : isChangesReq ? "#ffedd5" : isRejected ? "#fee2e2" : "#e0f2fe",
                color: isApproved ? "#15803d" : isChangesReq ? "#c2410c" : isRejected ? "#b91c1c" : "#0369a1",
                padding: "0.25rem 0.65rem",
                borderRadius: "8px",
                fontSize: "0.8rem",
                fontWeight: 800,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem"
              }}>
                {isApproved && <ShieldCheck size={14} />}
                {isPending && <Clock size={14} />}
                {isUnderReview && <Activity size={14} />}
                {isChangesReq && <AlertTriangle size={14} />}
                {isRejected && <XCircle size={14} />}
                STATUS: {status.replace(/_/g, " ")}
              </span>

              {/* Version Selector Dropdown */}
              {planVersions.length > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 600 }}>Plan Version:</span>
                  <select
                    value={activePlan?.id}
                    onChange={(e) => handleSwitchVersion(e.target.value)}
                    style={{
                      padding: "0.2rem 0.6rem",
                      borderRadius: "6px",
                      border: "1px solid var(--border-color)",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      background: "#ffffff"
                    }}
                  >
                    {planVersions.map(v => (
                      <option key={v.id} value={v.id}>
                        Version {v.version} — {v.status} ({v.createdAt ? new Date(v.createdAt).toLocaleDateString() : ""})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <h3 style={{ margin: "0.4rem 0 0.2rem 0", fontSize: "1.2rem", fontWeight: 800, color: "var(--text-main)" }}>
              {activePlan?.title || "30-Day Personalized Indian Diet Plan"}
            </h3>
            <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-muted)" }}>
              Plan ID #{activePlan?.id} • Version {activePlan?.version || 1} • Engine: {activePlan?.generationModel || "ICMR-NIN Clinical AI"}
            </p>
          </div>

          {/* Multi-Clinician Review Box (Doctor + Dietitian) */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", minWidth: "320px" }}>
            
            {/* Doctor Review Block */}
            <div style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "0.75rem 1rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.25rem"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Doctor Review</span>
                <span style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: activePlan?.doctorReviewStatus === "APPROVED" ? "#15803d" : activePlan?.doctorReviewStatus === "CHANGES_REQUESTED" ? "#c2410c" : "#64748b"
                }}>
                  {activePlan?.doctorReviewStatus || "Pending"}
                </span>
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-main)", fontWeight: 500 }}>
                {activePlan?.doctorNotes ? (
                  <span style={{ fontStyle: "italic" }}>"{activePlan.doctorNotes.slice(0, 90)}..."</span>
                ) : (
                  <span style={{ color: "var(--text-muted)" }}>Awaiting physician review</span>
                )}
              </div>
            </div>

            {/* Dietitian Review Block */}
            <div style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "0.75rem 1rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.25rem"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Dietitian Review</span>
                <span style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: activePlan?.dietitianReviewStatus === "APPROVED" ? "#15803d" : activePlan?.dietitianReviewStatus === "CHANGES_REQUESTED" ? "#c2410c" : "#64748b"
                }}>
                  {activePlan?.dietitianReviewStatus || "Pending"}
                </span>
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-main)", fontWeight: 500 }}>
                {activePlan?.dietitianNotes ? (
                  <span style={{ fontStyle: "italic" }}>"{activePlan.dietitianNotes.slice(0, 90)}..."</span>
                ) : (
                  <span style={{ color: "var(--text-muted)" }}>Awaiting dietitian review</span>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* Prescription Guidance / Rejection Comments callout */}
        {(activePlan?.reviewComments || activePlan?.notes) && (
          <div style={{
            marginTop: "1rem",
            padding: "0.85rem 1rem",
            background: isApproved ? "#f0fdf4" : isChangesReq ? "#fff7ed" : isRejected ? "#fef2f2" : "#f8fafc",
            borderRadius: "8px",
            borderLeft: `4px solid ${isApproved ? "#10b981" : isChangesReq ? "#f97316" : isRejected ? "#ef4444" : "#0284c7"}`,
            fontSize: "0.85rem",
            color: "var(--text-main)"
          }}>
            <strong>Clinician Comments & Prescription Instructions:</strong>
            <p style={{ margin: "0.25rem 0 0 0", lineHeight: 1.5 }}>
              {activePlan?.reviewComments || activePlan?.notes}
            </p>
            {activePlan?.approvedByName && (
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.4rem" }}>
                Signed by: <strong>{activePlan.approvedByName}</strong> ({activePlan.approvedByRole || "Clinician"}) on {activePlan.approvedAt ? new Date(activePlan.approvedAt).toLocaleString() : ""}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* 12 Nutritional Target Cards (6x2 Grid on Desktop) */}
      <Card style={{ padding: "1rem 1.25rem", background: "#ffffff" }}>
        <div className="nutritional-targets-grid">
          {/* Row 1 */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Target Calories</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetCalories)} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>kcal</span>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Protein</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetProtein)} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>g</span>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Carbohydrates</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetCarbs)} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>g</span>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Fats</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetFat)} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>g</span>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Fibre</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetFiber)} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>g</span>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Water</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {Math.round(targetWaterMl / 1000 * 10) / 10} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>L</span>
            </div>
          </div>

          {/* Row 2 */}
          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Iron</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.iron ?? 19} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>mg</span>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Calcium</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.calcium ?? 1000} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>mg</span>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Vitamin B12</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.vitaminB12 ?? 2.5} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>mcg</span>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Vitamin D</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.vitaminD ?? 15} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>mcg</span>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Zinc</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              {nutritionReqs?.zinc ?? 17} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>mg</span>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "0.75rem 0.5rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "72px" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>Sodium Limit</div>
            <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--primary)", marginTop: "0.2rem", whiteSpace: "nowrap" }}>
              ≤ {nutritionReqs?.sodium ?? 2000} <span style={{ fontSize: "0.72rem", fontWeight: 600 }}>mg</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Two-Column Row: Calendar (Left) | Daily Nutrition Summary (Right) */}
      <div className="calendar-nutrition-row">
        
        {/* Left Panel: 30-Day Calendar Grid */}
        <Card style={{ padding: "1.15rem 1.25rem", background: "#ffffff", height: "100%", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
              {MONTH_NAMES[viewMonth - 1]} {viewYear}
            </h2>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <button
                onClick={() => setSelectedDate(todayStr)}
                className="btn btn-outline"
                style={{ padding: "0.25rem 0.65rem", fontSize: "0.78rem", fontWeight: 600 }}
              >
                Today
              </button>
              <button
                onClick={handlePrevMonth}
                className="btn btn-outline"
                style={{ padding: "0.35rem", display: "inline-flex" }}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={handleNextMonth}
                className="btn btn-outline"
                style={{ padding: "0.35rem", display: "inline-flex" }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.25rem", marginBottom: "0.35rem", textAlign: "center" }}>
            {WEEKDAY_NAMES.map(w => (
              <div key={w} style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                {w}
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.2rem 0.25rem" }}>
            {calendarGrid.map(cell => {
              if (cell.isPadding) {
                return <div key={cell.key} style={{ height: "38px" }} />;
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
                    onClick={() => {
                      setSelectedDate(cell.dateStr);
                      if (effectivePatientId) fetchMealsForDate(effectivePatientId, cell.dateStr);
                    }}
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
        </Card>

        {/* Right Panel: Daily Nutrition Summary Table */}
        <Card style={{ padding: "1.15rem 1.25rem", background: "#ffffff", height: "100%", display: "flex", flexDirection: "column" }}>
          <div style={{ marginBottom: "0.65rem" }}>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
              Daily Nutrition Summary
            </h4>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
              <thead>
                <tr style={{ background: "#f8fafc", color: "var(--text-muted)", borderBottom: "1px solid var(--border-color)", textAlign: "left" }}>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Nutrient</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Daily Target</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Planned Total</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700 }}>Variance</th>
                  <th style={{ padding: "0.55rem 0.75rem", fontWeight: 700, minWidth: "120px" }}>Target Alignment</th>
                </tr>
              </thead>
              <tbody>
                {/* Calories */}
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Calories</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{Math.round(targetCalories)} kcal</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{dailyTotals.calories} kcal</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>
                    {dailyTotals.calories - Math.round(targetCalories) > 0 ? `+${dailyTotals.calories - Math.round(targetCalories)}` : `${dailyTotals.calories - Math.round(targetCalories)}`} kcal
                  </td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, Math.round((dailyTotals.calories / (targetCalories || 2000)) * 100))}%`, background: "var(--primary)" }} />
                      </div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                        {Math.round((dailyTotals.calories / (targetCalories || 2000)) * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>

                {/* Protein */}
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Protein</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetProtein}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{dailyTotals.protein}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>
                    {Math.round((dailyTotals.protein - targetProtein) * 10) / 10 > 0 ? `+${Math.round((dailyTotals.protein - targetProtein) * 10) / 10}` : `${Math.round((dailyTotals.protein - targetProtein) * 10) / 10}`}g
                  </td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, Math.round((dailyTotals.protein / (targetProtein || 65)) * 100))}%`, background: "var(--primary)" }} />
                      </div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                        {Math.round((dailyTotals.protein / (targetProtein || 65)) * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>

                {/* Carbohydrates */}
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Carbohydrates</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetCarbs}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{dailyTotals.carbs}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>
                    {Math.round((dailyTotals.carbs - targetCarbs) * 10) / 10 > 0 ? `+${Math.round((dailyTotals.carbs - targetCarbs) * 10) / 10}` : `${Math.round((dailyTotals.carbs - targetCarbs) * 10) / 10}`}g
                  </td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, Math.round((dailyTotals.carbs / (targetCarbs || 250)) * 100))}%`, background: "var(--primary)" }} />
                      </div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                        {Math.round((dailyTotals.carbs / (targetCarbs || 250)) * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>

                {/* Fats */}
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Fats</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetFat}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{dailyTotals.fat}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>
                    {Math.round((dailyTotals.fat - targetFat) * 10) / 10 > 0 ? `+${Math.round((dailyTotals.fat - targetFat) * 10) / 10}` : `${Math.round((dailyTotals.fat - targetFat) * 10) / 10}`}g
                  </td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, Math.round((dailyTotals.fat / (targetFat || 55)) * 100))}%`, background: "var(--primary)" }} />
                      </div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                        {Math.round((dailyTotals.fat / (targetFat || 55)) * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>

                {/* Fibre */}
                <tr>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--text-main)" }}>Fibre</td>
                  <td style={{ padding: "0.55rem 0.75rem", color: "var(--primary)", fontWeight: 600 }}>{targetFiber}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 800, color: "var(--primary)" }}>{dailyTotals.fiber}g</td>
                  <td style={{ padding: "0.55rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>
                    {Math.round((dailyTotals.fiber - targetFiber) * 10) / 10 > 0 ? `+${Math.round((dailyTotals.fiber - targetFiber) * 10) / 10}` : `${Math.round((dailyTotals.fiber - targetFiber) * 10) / 10}`}g
                  </td>
                  <td style={{ padding: "0.55rem 0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, Math.round((dailyTotals.fiber / (targetFiber || 30)) * 100))}%`, background: "var(--primary)" }} />
                      </div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary)", width: "32px" }}>
                        {Math.round((dailyTotals.fiber / (targetFiber || 30)) * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Daily Clinical Review & Notes for Selected Date */}
      <Card style={{
        padding: "1.25rem 1.5rem",
        background: "#ffffff",
        border: "1px solid var(--border-color)",
        borderRadius: "12px",
        marginBottom: "1.25rem"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginBottom: "0.85rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.35rem" }}>
              <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <ClipboardCheck size={20} color="var(--primary)" /> Daily Clinical Review
              </h3>
              <span style={{ fontSize: "0.88rem", color: "var(--text-muted)", fontWeight: 500 }}>
                • {formatDateDisplay(selectedDate)}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", fontSize: "0.82rem", marginTop: "0.35rem" }}>
              {/* Daily Approval Status Badge */}
              <span style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                padding: "0.25rem 0.65rem",
                borderRadius: "9999px",
                fontSize: "0.75rem",
                fontWeight: 700,
                background: (dailyReview?.status === "APPROVED") ? "#ecfdf5" : (dailyReview?.status === "CHANGES_REQUESTED") ? "#fffbeb" : (dailyReview?.status === "REJECTED") ? "#fef2f2" : "#f1f5f9",
                color: (dailyReview?.status === "APPROVED") ? "#059669" : (dailyReview?.status === "CHANGES_REQUESTED") ? "#d97706" : (dailyReview?.status === "REJECTED") ? "#dc2626" : "#64748b",
                border: `1px solid ${(dailyReview?.status === "APPROVED") ? "#a7f3d0" : (dailyReview?.status === "CHANGES_REQUESTED") ? "#fde68a" : (dailyReview?.status === "REJECTED") ? "#fecaca" : "#cbd5e1"}`
              }}>
                {dailyReview?.status === "APPROVED" && <CheckCircle2 size={13} />}
                {dailyReview?.status === "CHANGES_REQUESTED" && <AlertCircle size={13} />}
                {dailyReview?.status === "REJECTED" && <XCircle size={13} />}
                {(!dailyReview?.status || dailyReview?.status === "PENDING") && <Clock size={13} />}
                {dailyReview?.status === "APPROVED" ? "Approved" : dailyReview?.status === "CHANGES_REQUESTED" ? "Changes Requested" : dailyReview?.status === "REJECTED" ? "Rejected" : "Pending Review"}
              </span>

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

              {dailyReview?.history && dailyReview.history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDailyHistoryModalOpen(true)}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "var(--primary)",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    padding: 0
                  }}
                >
                  <History size={12} /> Decision Trail ({dailyReview.history.length})
                </button>
              )}
            </div>
          </div>

          {/* Action Buttons for this date */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            {/* Approve Day's Meals */}
            <button
              type="button"
              onClick={handleApproveDailyMeals}
              disabled={submittingDailyReview}
              className="btn btn-primary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontSize: "0.82rem",
                padding: "0.45rem 0.85rem",
                background: "#059669",
                borderColor: "#059669"
              }}
            >
              <CheckCircle2 size={15} /> Approve Day's Meals
            </button>

            {/* Request Changes for Day */}
            <button
              type="button"
              onClick={handleRequestChangesDailyMeals}
              disabled={submittingDailyReview}
              className="btn btn-outline"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontSize: "0.82rem",
                padding: "0.45rem 0.85rem",
                color: "#d97706",
                borderColor: "#d97706"
              }}
            >
              <AlertCircle size={15} /> Request Changes
            </button>

            {/* Reject Day's Meals */}
            <button
              type="button"
              onClick={handleRejectDailyMeals}
              disabled={submittingDailyReview}
              className="btn btn-outline"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontSize: "0.82rem",
                padding: "0.45rem 0.85rem",
                color: "#dc2626",
                borderColor: "#dc2626"
              }}
            >
              <XCircle size={15} /> Reject
            </button>

            {/* Save Clinical Notes */}
            <button
              type="button"
              onClick={handleSaveClinicalNotes}
              disabled={submittingDailyReview}
              className="btn btn-outline"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontSize: "0.82rem",
                padding: "0.45rem 0.85rem"
              }}
            >
              <Save size={15} /> Save Notes
            </button>
          </div>
        </div>

        {/* Clinical Notes Input Field */}
        <div>
          <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "0.35rem" }}>
            Clinical Notes for Today
          </label>
          <textarea
            rows={3}
            value={clinicalNotesInput}
            onChange={(e) => setClinicalNotesInput(e.target.value)}
            placeholder="Enter clinical instructions, dietary precautions, recommended food substitutions, specific meal instructions, foods to avoid, or nutritional advice for this day's meal schedule..."
            style={{
              width: "100%",
              padding: "0.65rem 0.85rem",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              fontSize: "0.85rem",
              lineHeight: 1.5,
              resize: "vertical",
              fontFamily: "inherit",
              boxSizing: "border-box"
            }}
          />
        </div>
      </Card>

      {/* Selected Date Meals Schedule */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800, margin: 0, color: "var(--text-main)" }}>
              Prescribed Meals for {selectedDate}
            </h3>
            <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
              Inspect ingredients, quantities, and macronutrient balance. Use "Edit Ingredients" to modify quantities with automated nutritional recalculation.
            </p>
          </div>
          <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--primary)" }}>
            {dateMeals.length} Structured Meals
          </span>
        </div>

        {loadingMeals ? (
          <LoadingSkeleton count={4} />
        ) : dateMeals.length === 0 ? (
          <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)", borderRadius: "14px", background: "#ffffff" }}>
            <Utensils size={40} style={{ color: "#94a3b8", opacity: 0.6, marginBottom: "0.75rem" }} />
            <h4 style={{ margin: 0, color: "#0f172a", fontWeight: 700 }}>No meals generated for {selectedDate}</h4>
            <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem" }}>
              This date is outside the active plan's 30-day scheduled window.
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "1.25rem" }}>
            {dateMeals.map(meal => {
              const allergenDetected = patientAllergens.find(al => 
                (meal.mealName || "").toLowerCase().includes(al) ||
                (meal.items || []).some(it => (it.foodName || "").toLowerCase().includes(al))
              );

              return (
                <Card key={meal.id} style={{ padding: "1.25rem 1.5rem", background: "#ffffff" }}>
                  
                  {/* Meal Header Row: Category | Time | Calories */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
                    <div>
                      {/* Plain text inline info */}
                      <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "0.25rem" }}>
                        {formatMealType(meal.mealType)} | {formatScheduledTime(meal.scheduledTime)} | <span style={{ color: "var(--primary)" }}>{meal.calories || 0} kcal</span>
                      </div>
                      
                      <h4 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)" }}>
                        {cleanMealName(meal.mealName)}
                      </h4>

                      {allergenDetected && (
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", color: "#b91c1c", background: "#fef2f2", padding: "0.2rem 0.5rem", borderRadius: "4px", marginTop: "0.35rem" }}>
                          <ShieldAlert size={14} />
                          <span>Allergen Caution: Contains patient allergen '{allergenDetected}'. Modify ingredients accordingly.</span>
                        </div>
                      )}
                    </div>

                    {/* Edit Meal / Ingredients Action */}
                    <button
                      onClick={() => handleOpenEditMeal(meal)}
                      className="btn btn-outline"
                      style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.8rem", padding: "0.35rem 0.75rem" }}
                    >
                      <Edit3 size={14} /> Edit Ingredients
                    </button>
                  </div>

                  {/* Meal Nutrition Line (All Blue Values) */}
                  <div style={{ display: "flex", gap: "1.25rem", fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "0.75rem", flexWrap: "wrap" }}>
                    <span>Protein: <strong style={{ color: "var(--primary)" }}>{meal.proteinG || 0}g</strong></span>
                    <span>•</span>
                    <span>Carbs: <strong style={{ color: "var(--primary)" }}>{meal.carbsG || 0}g</strong></span>
                    <span>•</span>
                    <span>Fats: <strong style={{ color: "var(--primary)" }}>{meal.fatG || 0}g</strong></span>
                    <span>•</span>
                    <span>Fibre: <strong style={{ color: "var(--primary)" }}>{meal.fiberG || 0}g</strong></span>
                  </div>

                  {/* Ingredients Table */}
                  {meal.items && meal.items.length > 0 && (
                    <div style={{ background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0", overflowX: "auto" }}>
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
                          <tr style={{ background: "#f1f5f9", borderBottom: "1px solid #e2e8f0", color: "var(--text-muted)" }}>
                            <th style={{ padding: "0.5rem 0.75rem", fontWeight: 600, textAlign: "left", width: "40%" }}>Food Item</th>
                            <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Quantity</th>
                            <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Calories</th>
                            <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Protein</th>
                            <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Carbs</th>
                            <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Fat</th>
                          </tr>
                        </thead>
                        <tbody>
                          {meal.items.map((it, idx) => {
                            const itemKey = `${meal.id || meal.mealType}-${it.id || idx}`;
                            const isExpanded = Boolean(expandedItems[itemKey]);

                            return (
                              <Fragment key={it.id || idx}>
                                <tr style={{ borderBottom: (!isExpanded && idx === meal.items.length - 1) ? "none" : "1px solid #e2e8f0" }}>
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
                                      <span style={{ fontWeight: 600, color: "var(--text-main)" }}>
                                        {it.foodName}
                                      </span>
                                    </button>
                                  </td>
                                  <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>{it.quantityG}g</td>
                                  <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 700, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>{it.calories ? `${Math.round(it.calories)} kcal` : "—"}</td>
                                  <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>{it.proteinG ? `${it.proteinG}g` : "—"}</td>
                                  <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>{it.carbsG ? `${it.carbsG}g` : "—"}</td>
                                  <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>{it.fatG ? `${it.fatG}g` : "—"}</td>
                                </tr>

                                {isExpanded && (
                                  <tr style={{ background: "rgba(2, 132, 199, 0.02)", borderBottom: idx === meal.items.length - 1 ? "none" : "1px solid #e2e8f0" }}>
                                    <td colSpan={6} style={{ padding: "0.6rem 0.85rem 0.75rem 1.25rem" }}>
                                      <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.65rem 0.85rem", maxWidth: "480px", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
                                        <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.03em", color: "var(--text-muted)", marginBottom: "0.4rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                                          <Utensils size={12} color="var(--primary)" /> Recipe Ingredients ({it.foodName})
                                        </div>
                                        {it.ingredients && Array.isArray(it.ingredients) && it.ingredients.length > 0 ? (
                                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.78rem" }}>
                                            <thead>
                                              <tr style={{ borderBottom: "1px solid #e2e8f0", color: "var(--text-muted)", textAlign: "left" }}>
                                                <th style={{ padding: "0.35rem 0.45rem", fontWeight: 600 }}>Ingredient</th>
                                                <th style={{ padding: "0.35rem 0.45rem", fontWeight: 600, textAlign: "right" }}>Quantity</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {it.ingredients.map((ing, ingIdx) => (
                                                <tr key={ingIdx} style={{ borderBottom: ingIdx === it.ingredients.length - 1 ? "none" : "1px solid #f8fafc" }}>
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
                    <div style={{ marginTop: "0.6rem", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      <strong>Culinary Note:</strong> {meal.cookingInstructions}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL 1: Approve Plan */}
      {approveModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "500px", background: "#ffffff", padding: "1.75rem", borderRadius: "14px" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "#15803d" }}>
              <ShieldCheck size={22} color="#16a34a" /> Formal Clinical Approval & Activation
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Authorize this 30-day diet schedule as the active clinical guideline for <strong>{patient?.fullName || "Patient"}</strong>. This will enable patient meal adherence tracking.
            </p>

            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Clinical Prescription Notes / Guidance (Optional)
                </label>
                <textarea
                  className="input-field"
                  rows={3}
                  style={{ width: "100%", resize: "none" }}
                  placeholder="e.g. Plan verified against metabolic targets. Caloric deficit calibrated for safe weight reduction. Reassess fasting glucose after 14 days."
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setApproveModalOpen(false)}
                  className="btn btn-outline"
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={actionLoading}
                  className="btn"
                  style={{ background: "#10b981", color: "#ffffff", fontWeight: 700 }}
                >
                  {actionLoading ? "Approving..." : "Approve & Activate Plan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Request Changes */}
      {changesModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "500px", background: "#ffffff", padding: "1.75rem", borderRadius: "14px" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "#c2410c" }}>
              <AlertTriangle size={22} color="#f97316" /> Request Dietary Revisions
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Specify the clinical adjustments needed. The plan status will transition to <strong>Changes Requested</strong>.
            </p>

            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Required Revisions & Comments <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <textarea
                  className="input-field"
                  rows={4}
                  style={{ width: "100%", resize: "none" }}
                  placeholder="e.g. Reduce sodium in evening meals to under 400 mg. Replace whole milk with toned milk due to elevated LDL cholesterol."
                  value={changesComments}
                  onChange={(e) => setChangesComments(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setChangesModalOpen(false)}
                  className="btn btn-outline"
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRequestChanges}
                  disabled={actionLoading || !changesComments.trim()}
                  className="btn"
                  style={{ background: "#f97316", color: "#ffffff", fontWeight: 700 }}
                >
                  {actionLoading ? "Submitting..." : "Send Revision Request"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Reject Plan */}
      {rejectModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "500px", background: "#ffffff", padding: "1.75rem", borderRadius: "14px" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "#b91c1c" }}>
              <XCircle size={22} color="#ef4444" /> Reject Diet Plan
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Reject this meal plan. A mandatory clinical reason must be provided for clinical governance and patient safety.
            </p>

            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Clinical Rationale for Rejection <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <textarea
                  className="input-field"
                  rows={4}
                  style={{ width: "100%", resize: "none" }}
                  placeholder="e.g. Plan includes high potassium ingredients contraindicated with stage 3 CKD and elevated serum potassium (5.6 mEq/L)."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="btn btn-outline"
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleReject}
                  disabled={actionLoading || !rejectReason.trim()}
                  className="btn"
                  style={{ background: "#ef4444", color: "#ffffff", fontWeight: 700 }}
                >
                  {actionLoading ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Add Clinical Notes */}
      {notesModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "500px", background: "#ffffff", padding: "1.75rem", borderRadius: "14px" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <FileText size={20} color="var(--primary)" /> Add Clinical Observation
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Attach clinical notes or dietary advice without altering the plan approval status.
            </p>

            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Clinical Note
                </label>
                <textarea
                  className="input-field"
                  rows={4}
                  style={{ width: "100%", resize: "none" }}
                  placeholder="e.g. Patient advised to ensure adequate hydration of 2.5L daily. Monitor postprandial blood glucose twice weekly."
                  value={clinicalNoteText}
                  onChange={(e) => setClinicalNoteText(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setNotesModalOpen(false)}
                  className="btn btn-outline"
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddNotes}
                  disabled={actionLoading || !clinicalNoteText.trim()}
                  className="btn btn-primary"
                >
                  {actionLoading ? "Saving..." : "Save Note"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Review Audit Trail */}
      {auditModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "600px", background: "#ffffff", padding: "1.75rem", borderRadius: "14px", maxHeight: "80vh", overflowY: "auto" }}>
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
                No clinical review records logged yet for this diet plan.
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
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : ""} • Plan Version {log.planVersion || 1}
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

      {/* MODAL 6: Edit Meal & Ingredients Modal */}
      {editMealModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "680px", background: "#ffffff", padding: "1.75rem", borderRadius: "14px", maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Edit3 size={18} color="var(--primary)" /> Edit Meal & Ingredients
              </h3>
              <button 
                onClick={() => setEditMealModal(null)}
                style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Adjust meal details and ingredient quantities. Nutritional totals (calories, protein, carbs, fats) will automatically be recalculated from ICMR-NIN nutritional standards upon saving.
            </p>

            <form onSubmit={handleSaveMealIngredients} style={{ display: "grid", gap: "1rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                    Meal Name
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    style={{ width: "100%" }}
                    value={editMealForm.mealName}
                    onChange={(e) => setEditMealForm(prev => ({ ...prev, mealName: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                    Scheduled Time (24h)
                  </label>
                  <input
                    type="time"
                    className="input-field"
                    style={{ width: "100%" }}
                    value={editMealForm.scheduledTime}
                    onChange={(e) => setEditMealForm(prev => ({ ...prev, scheduledTime: e.target.value }))}
                    required
                  />
                </div>
              </div>

              {/* Ingredients List */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                  <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-main)" }}>
                    Ingredients & Quantities (g)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddIngredientRow}
                    className="btn btn-sm btn-outline"
                    style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", fontSize: "0.75rem" }}
                  >
                    <Plus size={13} /> Add Ingredient
                  </button>
                </div>

                <div style={{ display: "grid", gap: "0.5rem" }}>
                  {editMealForm.items.map((it, idx) => (
                    <div key={idx} style={{ display: "grid", gridTemplateColumns: "3fr 1.5fr 36px", gap: "0.5rem", alignItems: "center" }}>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Ingredient name (e.g. Rolled Oats)"
                        value={it.foodName}
                        onChange={(e) => handleUpdateIngredientField(idx, "foodName", e.target.value)}
                        required
                      />
                      <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                        <input
                          type="number"
                          className="input-field"
                          placeholder="Grams"
                          min="1"
                          max="2000"
                          value={it.quantityG}
                          onChange={(e) => handleUpdateIngredientField(idx, "quantityG", e.target.value)}
                          required
                        />
                        <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>g</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveIngredientRow(idx)}
                        disabled={editMealForm.items.length <= 1}
                        style={{
                          background: "#fee2e2",
                          border: "none",
                          color: "#b91c1c",
                          borderRadius: "6px",
                          width: "32px",
                          height: "32px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: editMealForm.items.length <= 1 ? "not-allowed" : "pointer"
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Culinary Instructions / Notes (Optional)
                </label>
                <textarea
                  className="input-field"
                  rows={2}
                  style={{ width: "100%", resize: "none" }}
                  placeholder="e.g. Cook with minimal oil; garnish with fresh coriander."
                  value={editMealForm.cookingInstructions}
                  onChange={(e) => setEditMealForm(prev => ({ ...prev, cookingInstructions: e.target.value }))}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setEditMealModal(null)}
                  className="btn btn-outline"
                  disabled={savingMealEdit}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMealEdit}
                  className="btn btn-primary"
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
                >
                  <Save size={15} /> {savingMealEdit ? "Recalculating & Saving..." : "Save & Recalculate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 7: Daily Meal Review Decision History */}
      {dailyHistoryModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "600px", background: "#ffffff", padding: "1.75rem", borderRadius: "14px", maxHeight: "80vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <History size={20} color="var(--primary)" /> Decision Trail for {formatDateDisplay(selectedDate)}
              </h3>
              <button 
                onClick={() => setDailyHistoryModalOpen(false)}
                style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            {(!dailyReview?.history || dailyReview.history.length === 0) ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "1.5rem" }}>
                No prior clinical review records logged for this date.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                {dailyReview.history.map((h) => (
                  <div key={h.id} style={{
                    padding: "0.85rem 1rem",
                    borderRadius: "8px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>
                        {formatClinicianDisplay(h.reviewerName, h.reviewerRole)}
                      </span>
                      <span style={{
                        fontSize: "0.72rem",
                        fontWeight: 800,
                        padding: "0.15rem 0.5rem",
                        borderRadius: "4px",
                        background: h.status === "APPROVED" ? "#dcfce7" : h.status === "CHANGES_REQUESTED" ? "#fef3c7" : h.status === "REJECTED" ? "#fee2e2" : "#f1f5f9",
                        color: h.status === "APPROVED" ? "#15803d" : h.status === "CHANGES_REQUESTED" ? "#92400e" : h.status === "REJECTED" ? "#b91c1c" : "#64748b"
                      }}>
                        {h.status}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
                      {formatReviewDateTime(h.createdAt)} • Action: {h.action}
                    </div>
                    {h.clinicalNotes && (
                      <div style={{ fontSize: "0.82rem", color: "#334155", background: "#ffffff", padding: "0.45rem 0.65rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                        <strong>Instructions:</strong> {h.clinicalNotes}
                      </div>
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
