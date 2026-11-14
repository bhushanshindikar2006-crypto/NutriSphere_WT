import { Routes, Route, Navigate } from "react-router-dom";
import DietitianDashboard from "../pages/dietitian/DietitianDashboard";
import Patients from "../pages/dietitian/Patients";
import PatientProfile from "../pages/dietitian/PatientProfile";
import DietPlans from "../pages/dietitian/DietPlans";
import PlanDetails from "../pages/dietitian/PlanDetails";
import EditDietPlan from "../pages/dietitian/EditDietPlan";
import DietPlanReview from "../pages/dietitian/DietPlanReview";
import CreateDietPlan from "../pages/dietitian/CreateDietPlan";
import PlanApproval from "../pages/dietitian/PlanApproval";
import RequirementCalculator from "../pages/dietitian/RequirementCalculator";
import Assessment from "../pages/dietitian/Assessment";
import NewAssessment from "../pages/dietitian/NewAssessment";
import RealityScore from "../pages/dietitian/RealityScore";
import BarrierAnalysis from "../pages/dietitian/BarrierAnalysis";
import AdaptiveEngine from "../pages/dietitian/AdaptiveEngine";
import DigitalTwin from "../pages/dietitian/DigitalTwin";
import PlannedVsActual from "../pages/dietitian/PlannedVsActual";
import Measurements from "../pages/dietitian/Measurements";
import FoodDatabase from "../pages/dietitian/FoodDatabase";
import FoodLogs from "../pages/dietitian/FoodLogs";
import Adherence from "../pages/dietitian/Adherence";
import Profile from "../pages/dietitian/Profile";
import Notifications from "../pages/dietitian/Notifications";

export default function DietitianRoutes() {
  return (
    <Routes>
      <Route path="/" element={<DietitianDashboard />} />
      <Route path="/dashboard" element={<DietitianDashboard />} />
      <Route path="/patients" element={<Patients />} />
      <Route path="/patients/:id" element={<PatientProfile />} />
      <Route path="/patients/:id/diet-plan" element={<DietPlanReview />} />
      <Route path="/plans" element={<DietPlans />} />
      <Route path="/plans/:id" element={<PlanDetails />} />
      <Route path="/plans/:id/edit" element={<EditDietPlan />} />
      <Route path="/plans/:id/review" element={<DietPlanReview />} />
      <Route path="/diet-plans/:planId" element={<DietPlanReview />} />
      <Route path="/create-plan" element={<CreateDietPlan />} />
      <Route path="/plan-approval" element={<PlanApproval />} />
      <Route path="/approvals" element={<PlanApproval />} />
      <Route path="/calculator" element={<RequirementCalculator />} />
      <Route path="/requirements" element={<Navigate to="../calculator" replace />} />
      <Route path="/assessment" element={<Assessment />} />
      <Route path="/new-assessment" element={<NewAssessment />} />
      <Route path="/assessment-history" element={<Navigate to="../assessment" replace />} />
      <Route path="/reassessment" element={<Navigate to="../new-assessment" replace />} />
      <Route path="/reality-score" element={<RealityScore />} />
      <Route path="/barriers" element={<BarrierAnalysis />} />
      <Route path="/adaptive-engine" element={<AdaptiveEngine />} />
      <Route path="/adaptive" element={<AdaptiveEngine />} />
      <Route path="/recommendation-review" element={<Navigate to="../adaptive" replace />} />
      <Route path="/digital-twin" element={<DigitalTwin />} />
      <Route path="/planned-vs-actual" element={<PlannedVsActual />} />
      <Route path="/measurements" element={<Measurements />} />
      <Route path="/food-database" element={<FoodDatabase />} />
      <Route path="/food-details/:id" element={<Navigate to="../food-database" replace />} />
      <Route path="/food-logs" element={<FoodLogs />} />
      <Route path="/adherence" element={<Adherence />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/profile/edit" element={<Navigate to="../profile?edit=true" replace />} />
      <Route path="/notifications" element={<Notifications />} />
    </Routes>
  );
}
