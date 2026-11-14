import { Routes, Route, Navigate } from "react-router-dom";
import DoctorDashboard from "../pages/doctor/DoctorDashboard";
import Patients from "../pages/doctor/Patients";
import AddPatient from "../pages/doctor/AddPatient";
import AssignDietitian from "../pages/doctor/AssignDietitian";
import PatientProfile from "../pages/doctor/PatientProfile";
import PatientProgress from "../pages/doctor/PatientProgress";
import DietPlanReview from "../pages/doctor/DietPlanReview";
import Consultations from "../pages/doctor/Consultations";
import AddConsultation from "../pages/doctor/AddConsultation";
import ConsultationDetails from "../pages/doctor/ConsultationDetails";
import HealthConditions from "../pages/doctor/HealthConditions";
import MedicalHistory from "../pages/doctor/MedicalHistory";
import MedicalReports from "../pages/doctor/MedicalReports";
import UploadMedicalReport from "../pages/doctor/UploadMedicalReport";
import LaboratoryReports from "../pages/doctor/LaboratoryReports";
import AddLaboratoryReport from "../pages/doctor/AddLaboratoryReport";
import Profile from "../pages/doctor/Profile";
import Notifications from "../pages/doctor/Notifications";

export default function DoctorRoutes() {
  return (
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
      <Route path="/medical-reports" element={<MedicalReports />} />
      <Route path="/upload-report" element={<UploadMedicalReport />} />
      <Route path="/laboratory-reports" element={<LaboratoryReports />} />
      <Route path="/add-laboratory" element={<AddLaboratoryReport />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/profile/edit" element={<Navigate to="../profile?edit=true" replace />} />
      <Route path="/notifications" element={<Notifications />} />
    </Routes>
  );
}
