import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Loading from "../components/common/Loading";

const DoctorDashboard = lazy(() => import("../pages/doctor/DoctorDashboard"));
const Patients = lazy(() => import("../pages/doctor/Patients"));
const AddPatient = lazy(() => import("../pages/doctor/AddPatient"));
const AssignDietitian = lazy(() => import("../pages/doctor/AssignDietitian"));
const PatientProfile = lazy(() => import("../pages/doctor/PatientProfile"));
const PatientProgress = lazy(() => import("../pages/doctor/PatientProgress"));
const DietPlanReview = lazy(() => import("../pages/doctor/DietPlanReview"));
const Consultations = lazy(() => import("../pages/doctor/Consultations"));
const AddConsultation = lazy(() => import("../pages/doctor/AddConsultation"));
const ConsultationDetails = lazy(() => import("../pages/doctor/ConsultationDetails"));
const HealthConditions = lazy(() => import("../pages/doctor/HealthConditions"));
const MedicalHistory = lazy(() => import("../pages/doctor/MedicalHistory"));
const Reports = lazy(() => import("../pages/doctor/Reports"));
const Profile = lazy(() => import("../pages/doctor/Profile"));
const ClinicalCareTeam = lazy(() => import("../pages/clinical/ClinicalCareTeam"));
const Notifications = lazy(() => import("../pages/common/Notifications"));

export default function DoctorRoutes() {
  return (
    <Suspense fallback={<Loading message="Loading physician workspace..." />}>
      <Routes>
        <Route path="/" element={<DoctorDashboard />} />
        <Route path="/dashboard" element={<DoctorDashboard />} />
        <Route path="/patients" element={<Patients />} />
        <Route path="/add-patient" element={<AddPatient />} />
        <Route path="/assign-dietitian" element={<AssignDietitian />} />
        <Route path="/patients/:id" element={<PatientProfile />} />
        <Route path="/patients/:id/progress" element={<PatientProgress />} />
        <Route path="/patients/:id/diet-plan" element={<DietPlanReview />} />
        <Route path="/diet-plans/:planId" element={<DietPlanReview />} />
        <Route path="/consultations" element={<Consultations />} />
        <Route path="/add-consultation" element={<AddConsultation />} />
        <Route path="/consultations/:id" element={<ConsultationDetails />} />
        <Route path="/conditions" element={<HealthConditions />} />
        <Route path="/medical-history" element={<MedicalHistory />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/medical-reports" element={<Navigate to="../reports?tab=medical" replace />} />
        <Route path="/upload-report" element={<Navigate to="../reports?tab=upload-medical" replace />} />
        <Route path="/laboratory-reports" element={<Navigate to="../reports?tab=lab" replace />} />
        <Route path="/add-laboratory" element={<Navigate to="../reports?tab=add-lab" replace />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/edit" element={<Navigate to="../profile?edit=true" replace />} />
        <Route path="/care-team" element={<ClinicalCareTeam />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="*" element={<Navigate to="/doctor" replace />} />
      </Routes>
    </Suspense>
  );
}
