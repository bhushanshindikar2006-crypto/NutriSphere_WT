import { useContext, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import api from "../services/api";
import { formatISODate } from "../utils/dateUtils";

export const DIETARY_OPTIONS = [
  { value: "VEGETARIAN", label: "Vegetarian" },
  { value: "VEGAN", label: "Vegan" },
  { value: "NON_VEGETARIAN", label: "Non-Vegetarian" },
  { value: "EGGETARIAN", label: "Eggetarian" },
  { value: "JAIN", label: "Jain Vegetarian" },
  { value: "PESCATARIAN", label: "Pescatarian" },
];

export const ACTIVITY_OPTIONS = [
  { value: "SEDENTARY", label: "Sedentary (Desk job, little to no regular exercise)" },
  { value: "LIGHTLY_ACTIVE", label: "Lightly Active (Light exercise / walks 1-3 days/week)" },
  { value: "MODERATELY_ACTIVE", label: "Moderately Active (Moderate workouts / jogging 3-5 days/week)" },
  { value: "VERY_ACTIVE", label: "Very Active (Intense sports / gym training 6-7 days/week)" },
  { value: "EXTRA_ACTIVE", label: "Extra Active (Strenuous physical labor / 2x daily training)" },
];

export default function usePatientProfile() {
  const { user } = useContext(AuthContext);
  const [searchParams, setSearchParams] = useSearchParams();

  // Active tab state: "overview" | "medical-history" | "blood-reports" | "longitudinal"
  const activeTab = searchParams.get("tab") || "overview";
  const handleTabChange = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  const [profileData, setProfileData] = useState(null);
  const [medicalHistory, setMedicalHistory] = useState([]);
  const [bloodReports, setBloodReports] = useState([]);
  const [longitudinalData, setLongitudinalData] = useState(null);
  const [loading, setLoading] = useState(true);

  const isEditing = searchParams.get("edit") === "true";
  const toggleEdit = (mode) => {
    const params = new URLSearchParams(searchParams);
    if (mode) {
      params.set("edit", "true");
      params.set("tab", "overview");
    } else {
      params.delete("edit");
    }
    setSearchParams(params);
  };

  const [editFormData, setEditFormData] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "",
    bloodType: "",
    phoneNumber: "",
    occupation: "",
    address: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    heightCm: "",
    weightKg: "",
    bloodPressure: "",
    restingHeartRate: "",
    activityLevel: "SEDENTARY",
    exerciseType: "",
    exerciseFrequencyDuration: "",
    sleepRoutine: "",
    workSchedule: "",
    smokingTobacco: "Non-smoker",
    alcoholConsumption: "Non-drinker",
    dietaryPreference: "VEGETARIAN",
    regionalFoodPreferences: "",
    currentWaterIntakeLiters: "2.5",
    foodIntolerances: "",
    dietaryRestrictions: "",
    foodsLiked: "",
    foodsDisliked: "",
    cookingPreferences: "",
    mealsPerDay: "3 meals, 1 snack",
    mealTimings: "",
    typicalFoodIntake: "",
    allergies: "",
    diagnosedConditions: "",
    diabetesType: "",
    currentSymptoms: "",
    previousSurgeries: "",
    familyMedicalHistory: "",
    currentMedications: "",
    vitaminsSupplements: "",
    healthGoals: "",
    nutritionalRequirements: "",
    targetDailyCalories: "",
    targetDailyWaterMl: "",
  });

  const [profileSaving, setProfileSaving] = useState(false);
  const [saveProfileError, setSaveProfileError] = useState("");

  useEffect(() => {
    if (profileData && Object.keys(profileData).length > 0) {
      setEditFormData({
        firstName: profileData.firstName || user?.firstName || "",
        lastName: profileData.lastName || user?.lastName || "",
        dateOfBirth: profileData.dateOfBirth || "",
        gender: profileData.gender || "",
        bloodType: profileData.bloodType || "",
        phoneNumber: profileData.phoneNumber || user?.phoneNumber || "",
        occupation: profileData.occupation || "",
        address: profileData.address || "",
        emergencyContactName: profileData.emergencyContactName || "",
        emergencyContactPhone: profileData.emergencyContactPhone || "",
        heightCm: profileData.heightCm != null ? String(profileData.heightCm) : "",
        weightKg: profileData.weightKg != null ? String(profileData.weightKg) : "",
        bloodPressure: profileData.bloodPressure || "",
        restingHeartRate: profileData.restingHeartRate != null ? String(profileData.restingHeartRate) : "",
        activityLevel: profileData.activityLevel || "SEDENTARY",
        exerciseType: profileData.exerciseType || "",
        exerciseFrequencyDuration: profileData.exerciseFrequencyDuration || "",
        sleepRoutine: profileData.sleepRoutine || "",
        workSchedule: profileData.workSchedule || "",
        smokingTobacco: profileData.smokingTobacco || "Non-smoker",
        alcoholConsumption: profileData.alcoholConsumption || "Non-drinker",
        dietaryPreference: profileData.dietaryPreference || "VEGETARIAN",
        regionalFoodPreferences: profileData.regionalFoodPreferences || "",
        currentWaterIntakeLiters: profileData.currentWaterIntakeLiters != null ? String(profileData.currentWaterIntakeLiters) : "2.5",
        foodIntolerances: profileData.foodIntolerances || "",
        dietaryRestrictions: profileData.dietaryRestrictions || "",
        foodsLiked: profileData.foodsLiked || "",
        foodsDisliked: profileData.foodsDisliked || "",
        cookingPreferences: profileData.cookingPreferences || "",
        mealsPerDay: profileData.mealsPerDay || "3 meals, 1 snack",
        mealTimings: profileData.mealTimings || "",
        typicalFoodIntake: profileData.typicalFoodIntake || "",
        allergies: profileData.allergies || "",
        diagnosedConditions: profileData.diagnosedConditions || "",
        diabetesType: profileData.diabetesType || "",
        currentSymptoms: profileData.currentSymptoms || "",
        previousSurgeries: profileData.previousSurgeries || "",
        familyMedicalHistory: profileData.familyMedicalHistory || "",
        currentMedications: profileData.currentMedications || "",
        vitaminsSupplements: profileData.vitaminsSupplements || "",
        healthGoals: profileData.healthGoals || "",
        nutritionalRequirements: profileData.nutritionalRequirements || "",
        targetDailyCalories: profileData.targetDailyCalories != null ? String(profileData.targetDailyCalories) : "",
        targetDailyWaterMl: profileData.targetDailyWaterMl != null ? String(profileData.targetDailyWaterMl) : "",
      });
    }
  }, [profileData, user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setSaveProfileError("");
    const payload = {
      ...editFormData,
      heightCm: editFormData.heightCm ? Number(editFormData.heightCm) : null,
      weightKg: editFormData.weightKg ? Number(editFormData.weightKg) : null,
      restingHeartRate: editFormData.restingHeartRate ? Number(editFormData.restingHeartRate) : null,
      currentWaterIntakeLiters: editFormData.currentWaterIntakeLiters ? Number(editFormData.currentWaterIntakeLiters) : null,
      targetDailyCalories: editFormData.targetDailyCalories ? Number(editFormData.targetDailyCalories) : null,
      targetDailyWaterMl: editFormData.targetDailyWaterMl ? Number(editFormData.targetDailyWaterMl) : null,
    };
    try {
      const res = await api.put("/patients/profile", payload);
      const updated = res.data?.data || res.data || payload;
      setProfileData((prev) => ({ ...prev, ...updated }));
      setHistorySuccessMsg("Patient profile updated successfully!");
      toggleEdit(false);
    } catch (err) {
      setSaveProfileError(err.response?.data?.message || "Failed to update profile. Please try again.");
    } finally {
      setProfileSaving(false);
    }
  };



  // Blood report upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [analyzingReportId, setAnalyzingReportId] = useState(null);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);

  // Expanded report biomarker values
  const [expandedReportId, setExpandedReportId] = useState(null);
  const [reportValues, setReportValues] = useState({});
  const [loadingValuesId, setLoadingValuesId] = useState(null);

  // New report form state
  const [reportTitle, setReportTitle] = useState("");
  const [reportType, setReportType] = useState("LAB_REPORT");
  const [reportDate, setReportDate] = useState(formatISODate(new Date()));
  const [reportNotes, setReportNotes] = useState("");
  const [reportFile, setReportFile] = useState(null);
  const [biomarkers, setBiomarkers] = useState({
    fastingGlucose: "",
    hba1c: "",
    vitaminD: "",
    vitaminB12: "",
    ldlCholesterol: "",
    ferritin: "",
    hemoglobin: "",
  });

  // Medical History add/edit modal state
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [editingHistoryId, setEditingHistoryId] = useState(null);
  const [historySuccessMsg, setHistorySuccessMsg] = useState("");
  const [historyForm, setHistoryForm] = useState({
    conditionName: "",
    diagnosisDate: formatISODate(new Date()),
    severity: "MODERATE",
    status: "ACTIVE",
    relevantSymptoms: "",
    medications: "",
    ongoingTreatments: "",
    pastSurgeries: "",
    familyMembersAffected: "",
    hereditaryRiskFactors: "",
    familyHistoryDetails: "",
    description: "",
  });

  const fetchData = async () => {
    try {
      const [profRes, medRes, labRes, longRes] = await Promise.allSettled([
        api.get("/patients/profile"),
        api.get("/medical/history/my"),
        api.get("/medical/laboratory/my"),
        api.get("/medical/laboratory/my/longitudinal")
      ]);

      if (profRes.status === "fulfilled") {
        setProfileData(profRes.value.data?.data || profRes.value.data || {});
      } else {
        setProfileData({});
      }

      if (medRes.status === "fulfilled") {
        const hist = medRes.value.data?.data || medRes.value.data || [];
        setMedicalHistory(Array.isArray(hist) ? hist : []);
      } else {
        setMedicalHistory([]);
      }

      if (labRes.status === "fulfilled") {
        const labs = labRes.value.data?.data || labRes.value.data || [];
        setBloodReports(Array.isArray(labs) ? labs : []);
      } else {
        setBloodReports([]);
      }

      if (longRes.status === "fulfilled") {
        setLongitudinalData(longRes.value.data?.data || longRes.value.data || null);
      } else {
        setLongitudinalData(null);
      }
    } catch (_err) {
      setProfileData({});
      setMedicalHistory([]);
      setBloodReports([]);
      setLongitudinalData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Handle lab report values toggle
  const handleToggleValues = async (reportId) => {
    if (expandedReportId === reportId) {
      setExpandedReportId(null);
      return;
    }
    setExpandedReportId(reportId);
    if (!reportValues[reportId]) {
      try {
        setLoadingValuesId(reportId);
        const res = await api.get(`/medical/laboratory/${reportId}/values`);
        const valuesList = res.data?.data || res.data || [];
        setReportValues(prev => ({ ...prev, [reportId]: valuesList }));
      } catch (err) {
        console.error("Failed to load lab values", err);
      } finally {
        setLoadingValuesId(null);
      }
    }
  };

  const handleRunAiAnalysis = async (reportId) => {
    setAnalyzingReportId(reportId);
    try {
      const res = await api.post(`/medical/laboratory/${reportId}/analyze`);
      const analysis = res.data?.data || res.data;
      setSelectedAnalysis(analysis);
      // Refresh reports and longitudinal comparison to pick up updated AI summary
      const [repRes, longRes] = await Promise.allSettled([
        api.get("/medical/laboratory/my"),
        api.get("/medical/laboratory/my/longitudinal")
      ]);
      if (repRes.status === "fulfilled") {
        const updatedList = repRes.value.data?.data || repRes.value.data || [];
        if (Array.isArray(updatedList)) setBloodReports(updatedList);
      }
      if (longRes.status === "fulfilled") {
        setLongitudinalData(longRes.value.data?.data || longRes.value.data || null);
      }
    } catch (err) {
      setUploadError(err.response?.data?.message || "Failed to run deficiency analysis. Please try again.");
    } finally {
      setAnalyzingReportId(null);
    }
  };

  const handleUploadReport = async (e) => {
    e.preventDefault();
    setUploadLoading(true);
    setUploadError("");
    setUploadSuccess("");

    if (!reportTitle.trim()) {
      setUploadError("Please provide a report title.");
      setUploadLoading(false);
      return;
    }

    try {
      // 1. Create laboratory report entry
      const repRes = await api.post("/medical/laboratory", {
        title: reportTitle.trim(),
        reportType,
        reportDate,
        notes: reportNotes || "Uploaded via Patient Profile Portal",
        fileName: reportFile ? reportFile.name : null,
        status: "COMPLETED",
      });

      const reportId = repRes.data?.data?.id || repRes.data?.id;

      // 2. Add laboratory values if entered
      if (reportId) {
        const valEntries = [
          { parameterName: "Fasting Blood Glucose", value: biomarkers.fastingGlucose, unit: "mg/dL", normalRange: "70 - 99" },
          { parameterName: "HbA1c", value: biomarkers.hba1c, unit: "%", normalRange: "< 5.7" },
          { parameterName: "Vitamin D3 (25-OH)", value: biomarkers.vitaminD, unit: "ng/mL", normalRange: "30.0 - 100.0" },
          { parameterName: "Vitamin B12", value: biomarkers.vitaminB12, unit: "pg/mL", normalRange: "200 - 900" },
          { parameterName: "LDL Cholesterol", value: biomarkers.ldlCholesterol, unit: "mg/dL", normalRange: "< 100" },
          { parameterName: "Serum Ferritin", value: biomarkers.ferritin, unit: "ng/mL", normalRange: "30 - 200" },
          { parameterName: "Hemoglobin", value: biomarkers.hemoglobin, unit: "g/dL", normalRange: "12.0 - 16.0" },
        ];

        for (const v of valEntries) {
          if (v.value && v.value.trim()) {
            await api.post(`/medical/laboratory/${reportId}/values`, v).catch(() => {});
          }
        }

        // Trigger AI analysis automatically on new upload
        try {
          await api.post(`/medical/laboratory/${reportId}/analyze`);
        } catch (_aiErr) {
          // AI analysis is optional; the report upload already succeeded.
        }
      }

      setUploadSuccess("Blood report uploaded and AI analysis initiated successfully!");
      setTimeout(() => {
        setShowUploadModal(false);
        setUploadSuccess("");
        setReportTitle("");
        setReportNotes("");
        setReportFile(null);
        setBiomarkers({
          fastingGlucose: "",
          hba1c: "",
          vitaminD: "",
          vitaminB12: "",
          ldlCholesterol: "",
          ferritin: "",
          hemoglobin: "",
        });
        fetchData();
      }, 1200);
    } catch (err) {
      setUploadError(err.response?.data?.message || err.message || "Failed to upload blood report.");
    } finally {
      setUploadLoading(false);
    }
  };

  // Medical History modal handlers
  const handleOpenCreateHistory = () => {
    setEditingHistoryId(null);
    setHistoryForm({
      conditionName: "",
      diagnosisDate: formatISODate(new Date()),
      severity: "MODERATE",
      status: "ACTIVE",
      relevantSymptoms: "",
      medications: "",
      ongoingTreatments: "",
      pastSurgeries: "",
      familyMembersAffected: "",
      hereditaryRiskFactors: "",
      familyHistoryDetails: "",
      description: "",
    });
    setShowHistoryModal(true);
  };

  const handleOpenEditHistory = (item) => {
    setEditingHistoryId(item.id);
    setHistoryForm({
      conditionName: item.conditionName || "",
      diagnosisDate: item.diagnosisDate ? item.diagnosisDate.toString().slice(0, 10) : formatISODate(new Date()),
      severity: item.severity || "MODERATE",
      status: item.status || "ACTIVE",
      relevantSymptoms: item.relevantSymptoms || "",
      medications: item.medications || "",
      ongoingTreatments: item.ongoingTreatments || "",
      pastSurgeries: item.pastSurgeries || "",
      familyMembersAffected: item.familyMembersAffected || "",
      hereditaryRiskFactors: item.hereditaryRiskFactors || "",
      familyHistoryDetails: item.familyHistoryDetails || "",
      description: item.description || "",
    });
    setShowHistoryModal(true);
  };

  const handleSubmitHistory = async (e) => {
    e.preventDefault();
    try {
      if (editingHistoryId) {
        await api.put(`/medical/history/${editingHistoryId}`, historyForm);
        setHistorySuccessMsg("Medical history record updated successfully!");
      } else {
        await api.post("/medical/history", historyForm);
        setHistorySuccessMsg("New medical & hereditary history record saved!");
      }
      setShowHistoryModal(false);
      const res = await api.get("/medical/history/my");
      const list = res.data?.data || res.data || [];
      if (Array.isArray(list)) setMedicalHistory(list);
      setTimeout(() => setHistorySuccessMsg(""), 3500);
    } catch (err) {
      setSaveProfileError(err.response?.data?.message || "Failed to save medical history record. Please try again.");
    }
  };

  const handleDeleteHistory = async (id) => {
    if (!window.confirm("Archive this medical history entry?")) return;
    try {
      await api.delete(`/medical/history/${id}`);
      const res = await api.get("/medical/history/my");
      const list = res.data?.data || res.data || [];
      if (Array.isArray(list)) setMedicalHistory(list);
    } catch (err) {
      setSaveProfileError(err.response?.data?.message || "Failed to delete medical history entry.");
    }
  };

  const allergyList = typeof profileData?.allergies === "string"
    ? profileData.allergies.split(",").map((s) => s.trim()).filter(Boolean)
    : (Array.isArray(profileData?.allergies) ? profileData.allergies : []);

  const intoleranceList = typeof profileData?.foodIntolerances === "string"
    ? profileData.foodIntolerances.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const initialLetter = (user?.email || profileData?.email || user?.firstName || "U").charAt(0).toUpperCase();


  const improvedCount = longitudinalData?.comparisons?.filter((c) => c.changeStatus === "IMPROVED").length || 0;


  return {
    DIETARY_OPTIONS, ACTIVITY_OPTIONS, activeTab, handleTabChange, profileData, setProfileData, medicalHistory, setMedicalHistory, bloodReports, setBloodReports, longitudinalData, setLongitudinalData, loading, setLoading, isEditing, toggleEdit, editFormData, setEditFormData, profileSaving, setProfileSaving, saveProfileError, setSaveProfileError, handleSaveProfile, showUploadModal, setShowUploadModal, uploadLoading, setUploadLoading, uploadError, setUploadError, uploadSuccess, setUploadSuccess, analyzingReportId, setAnalyzingReportId, selectedAnalysis, setSelectedAnalysis, expandedReportId, setExpandedReportId, reportValues, setReportValues, loadingValuesId, setLoadingValuesId, reportTitle, setReportTitle, reportType, setReportType, reportDate, setReportDate, reportNotes, setReportNotes, reportFile, setReportFile, biomarkers, setBiomarkers, showHistoryModal, setShowHistoryModal, editingHistoryId, setEditingHistoryId, historySuccessMsg, setHistorySuccessMsg, historyForm, setHistoryForm, fetchData, handleToggleValues, handleRunAiAnalysis, handleUploadReport, handleOpenCreateHistory, handleOpenEditHistory, handleSubmitHistory, handleDeleteHistory, allergyList, intoleranceList, initialLetter, improvedCount
  };
}
