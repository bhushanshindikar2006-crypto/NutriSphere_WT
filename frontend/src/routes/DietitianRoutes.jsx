import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ParamRedirect from "../components/common/ParamRedirect";
import Loading from "../components/common/Loading";

const DietitianDashboard = lazy(() => import("../pages/dietitian/DietitianDashboard"));
const Patients = lazy(() => import("../pages/dietitian/Patients"));
const PatientProfile = lazy(() => import("../pages/dietitian/PatientProfile"));
const DietPlans = lazy(() => import("../pages/dietitian/DietPlans"));
const DietPlanReview = lazy(() => import("../pages/doctor/DietPlanReview"));
const CreateDietPlan = lazy(() => import("../pages/dietitian/CreateDietPlan"));
const RequirementCalculator = lazy(() => import("../pages/dietitian/RequirementCalculator"));
const Assessment = lazy(() => import("../pages/dietitian/Assessment"));
const NewAssessment = lazy(() => import("../pages/dietitian/NewAssessment"));
const RealityScore = lazy(() => import("../pages/dietitian/RealityScore"));
const BarrierAnalysis = lazy(() => import("../pages/dietitian/BarrierAnalysis"));
const AdaptiveEngine = lazy(() => import("../pages/dietitian/AdaptiveEngine"));
const DigitalTwin = lazy(() => import("../pages/dietitian/DigitalTwin"));
const PlannedVsActual = lazy(() => import("../pages/dietitian/PlannedVsActual"));
const Measurements = lazy(() => import("../pages/dietitian/Measurements"));
const FoodDatabase = lazy(() => import("../pages/dietitian/FoodDatabase"));
const FoodLogs = lazy(() => import("../pages/dietitian/FoodLogs"));
const Adherence = lazy(() => import("../pages/dietitian/Adherence"));
const Profile = lazy(() => import("../pages/dietitian/Profile"));
const ClinicalCareTeam = lazy(() => import("../pages/clinical/ClinicalCareTeam"));
const Notifications = lazy(() => import("../pages/common/Notifications"));

export default function DietitianRoutes() {
  return (
    <Suspense fallback={<Loading message="Loading dietitian workspace..." />}>
      <Routes>
        <Route path="/" element={<DietitianDashboard />} />
        <Route path="/dashboard" element={<DietitianDashboard />} />
        <Route path="/patients" element={<Patients />} />
        <Route path="/patients/:id" element={<PatientProfile />} />
        <Route path="/patients/:id/diet-plan" element={<DietPlanReview />} />
        <Route path="/plans" element={<DietPlans />} />
        <Route path="/plans/:planId" element={<DietPlanReview />} />
        <Route path="/plans/:id/edit" element={<ParamRedirect buildPath={(p) => `/dietitian/plans/${p.id}?edit=true`} />} />
        <Route path="/plans/:id/review" element={<ParamRedirect buildPath={(p) => `/dietitian/plans/${p.id}`} />} />
        <Route path="/diet-plans/:planId" element={<DietPlanReview />} />
        <Route path="/create-plan" element={<CreateDietPlan />} />
        <Route path="/plan-approval" element={<Navigate to="../plans?tab=pending" replace />} />
        <Route path="/approvals" element={<Navigate to="../plans?tab=pending" replace />} />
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
        <Route path="/care-team" element={<ClinicalCareTeam />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="*" element={<Navigate to="/dietitian" replace />} />
      </Routes>
    </Suspense>
  );
}
