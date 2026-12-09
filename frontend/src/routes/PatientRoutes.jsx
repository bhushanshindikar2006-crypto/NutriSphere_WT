import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Loading from "../components/common/Loading";

const PatientDashboard = lazy(() => import("../pages/patient/PatientDashboard"));
const DietPlan = lazy(() => import("../pages/patient/DietPlan"));
const NutritionTargets = lazy(() => import("../pages/patient/NutritionTargets"));
const HealthRecords = lazy(() => import("../pages/patient/HealthRecords"));
const Progress = lazy(() => import("../pages/patient/Progress"));
const WaterLogging = lazy(() => import("../pages/patient/WaterLogging"));
const FoodAndWaterLogging = lazy(() => import("../pages/patient/FoodAndWaterLogging"));
const MealDetails = lazy(() => import("../pages/patient/MealDetails"));
const DigitalTwin = lazy(() => import("../pages/patient/DigitalTwin"));
const FoodAlternatives = lazy(() => import("../pages/patient/FoodAlternatives"));
const HomeFoodMode = lazy(() => import("../pages/patient/HomeFoodMode"));
const MyDietitian = lazy(() => import("../pages/patient/MyDietitian"));
const MyDoctor = lazy(() => import("../pages/patient/MyDoctor"));
const Directory = lazy(() => import("../pages/patient/Directory"));
const Profile = lazy(() => import("../pages/patient/Profile"));
const Settings = lazy(() => import("../pages/common/Settings"));
const Notifications = lazy(() => import("../pages/common/Notifications"));
const PatientConsultations = lazy(() => import("../pages/patient/Consultations"));
const HealthcareTeam = lazy(() => import("../pages/patient/HealthcareTeam"));

const HotelMenu = lazy(() => import("../pages/patient/hotel/Menu"));
const HotelMealDetails = lazy(() => import("../pages/patient/hotel/MealDetails"));
const HotelCart = lazy(() => import("../pages/patient/hotel/Cart"));
const HotelCheckout = lazy(() => import("../pages/patient/hotel/Checkout"));
const HotelOrders = lazy(() => import("../pages/patient/hotel/Orders"));
const HotelOrderDetails = lazy(() => import("../pages/patient/hotel/OrderDetails"));
const KitchenProfile = lazy(() => import("../pages/patient/hotel/KitchenProfile"));
const CustomMealRequest = lazy(() => import("../pages/patient/hotel/CustomMealRequest"));

export default function PatientRoutes() {
  return (
    <Suspense fallback={<Loading message="Loading patient workspace..." />}>
      <Routes>
        <Route path="/" element={<PatientDashboard />} />
        <Route path="/dashboard" element={<PatientDashboard />} />

        <Route path="/diet-plan" element={<DietPlan />} />
        <Route path="/my-diet-plan" element={<Navigate to="../diet-plan" replace />} />
        <Route path="/log-food" element={<Navigate to="../diet-plan" replace />} />
        <Route path="/food-logging" element={<FoodAndWaterLogging />} />
        <Route path="/barriers" element={<Navigate to="../diet-plan" replace />} />
        <Route path="/meal-deviation" element={<Navigate to="../diet-plan" replace />} />
        <Route path="/meals/:id" element={<MealDetails />} />

        <Route path="/nutrition-targets" element={<NutritionTargets />} />
        <Route path="/nutritional-requirements" element={<Navigate to="../nutrition-targets?tab=requirements" replace />} />
        <Route path="/my-requirements" element={<Navigate to="../nutrition-targets?tab=requirements" replace />} />
        <Route path="/nutrition-calculator" element={<Navigate to="../nutrition-targets?tab=calculator" replace />} />
        <Route path="/calculator" element={<Navigate to="../nutrition-targets?tab=calculator" replace />} />
        <Route path="/nutrition-analysis" element={<Navigate to="../nutrition-targets?tab=analysis" replace />} />

        <Route path="/health-records" element={<HealthRecords />} />
        <Route path="/food-restrictions" element={<Navigate to="../health-records?tab=conditions" replace />} />
        <Route path="/conditions" element={<Navigate to="../health-records?tab=conditions" replace />} />
        <Route path="/medical-conditions" element={<Navigate to="../health-records?tab=conditions" replace />} />
        <Route path="/medical-history" element={<Navigate to="../health-records?tab=history" replace />} />
        <Route path="/reports" element={<Navigate to="../health-records?tab=reports" replace />} />
        <Route path="/reports/upload" element={<Navigate to="../health-records?tab=reports" replace />} />
        <Route path="/upload-report" element={<Navigate to="../health-records?tab=reports" replace />} />
        <Route path="/lab-progress" element={<Navigate to="../health-records?tab=reports" replace />} />

        <Route path="/progress" element={<Progress />} />
        <Route path="/daily-report" element={<Navigate to="../progress?tab=daily" replace />} />
        <Route path="/planned-vs-actual" element={<Navigate to="../progress?tab=planned-vs-actual" replace />} />

        <Route path="/healthcare-team" element={<HealthcareTeam />} />
        <Route path="/care-team" element={<HealthcareTeam />} />
        <Route path="/my-team" element={<HealthcareTeam />} />

        <Route path="/consultations" element={<PatientConsultations />} />
        <Route path="/directory" element={<Directory />} />
        <Route path="/my-dietitian" element={<MyDietitian />} />
        <Route path="/dietitian" element={<MyDietitian />} />
        <Route path="/my-doctor" element={<MyDoctor />} />
        <Route path="/doctor" element={<MyDoctor />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/edit" element={<Navigate to="../profile?edit=true" replace />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/notifications" element={<Notifications />} />

        <Route path="/water-logging" element={<WaterLogging />} />
        <Route path="/food-alternatives" element={<FoodAlternatives />} />
        <Route path="/home-food" element={<HomeFoodMode />} />
        <Route path="/home-food/inventory" element={<Navigate to="../home-food" replace />} />
        <Route path="/digital-twin" element={<DigitalTwin />} />

        <Route path="/hotel" element={<HotelMenu />} />
        <Route path="/hotel/menu" element={<HotelMenu />} />
        <Route path="/hotel/meals/:id" element={<HotelMealDetails />} />
        <Route path="/hotel/cart" element={<HotelCart />} />
        <Route path="/hotel/checkout" element={<HotelCheckout />} />
        <Route path="/hotel/orders" element={<HotelOrders />} />
        <Route path="/hotel/orders/:id" element={<HotelOrderDetails />} />
        <Route path="/hotel/order-history" element={<Navigate to="../hotel/orders" replace />} />
        <Route path="/hotel/kitchen-profile" element={<KitchenProfile />} />
        <Route path="/hotel/custom-request" element={<CustomMealRequest />} />
        <Route path="*" element={<Navigate to="/patient" replace />} />
      </Routes>
    </Suspense>
  );
}
