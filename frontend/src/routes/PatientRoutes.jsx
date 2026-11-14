import { Routes, Route, Navigate } from "react-router-dom";
import PatientDashboard from "../pages/patient/PatientDashboard";
import DietPlan from "../pages/patient/DietPlan";
import NutritionalRequirements from "../pages/patient/NutritionalRequirements";
import HealthRecords from "../pages/patient/HealthRecords";
import Progress from "../pages/patient/Progress";
import WaterLogging from "../pages/patient/WaterLogging";
import MealDetails from "../pages/patient/MealDetails";
import DigitalTwin from "../pages/patient/DigitalTwin";
import NutritionAnalysis from "../pages/patient/NutritionAnalysis";
import FoodAlternatives from "../pages/patient/FoodAlternatives";
import HomeFoodMode from "../pages/patient/HomeFoodMode";
import MyDietitian from "../pages/patient/MyDietitian";
import MyDoctor from "../pages/patient/MyDoctor";
import Directory from "../pages/patient/Directory";
import Profile from "../pages/patient/Profile";
import Settings from "../pages/common/Settings";
import Notifications from "../pages/patient/Notifications";
import PatientConsultations from "../pages/patient/Consultations";
import HealthcareTeam from "../pages/patient/HealthcareTeam";

// Patient Hotel & Therapeutic Meal Delivery
import HotelMenu from "../pages/patient/hotel/Menu";
import HotelMealDetails from "../pages/patient/hotel/MealDetails";
import HotelCart from "../pages/patient/hotel/Cart";
import HotelCheckout from "../pages/patient/hotel/Checkout";
import HotelOrders from "../pages/patient/hotel/Orders";
import HotelOrderDetails from "../pages/patient/hotel/OrderDetails";
import KitchenProfile from "../pages/patient/hotel/KitchenProfile";
import CustomMealRequest from "../pages/patient/hotel/CustomMealRequest";

export default function PatientRoutes() {
  return (
    <Routes>
      {/* 1. Core Patient Dashboard */}
      <Route path="/" element={<PatientDashboard />} />
      <Route path="/dashboard" element={<PatientDashboard />} />

      {/* 2. Nutrition Plan (30-Day Plan, Daily Meals, Add Food, Tracking, Planned vs Actual) */}
      <Route path="/diet-plan" element={<DietPlan />} />
      <Route path="/my-diet-plan" element={<Navigate to="../diet-plan" replace />} />
      <Route path="/log-food" element={<Navigate to="../diet-plan" replace />} />
      <Route path="/food-logging" element={<Navigate to="../diet-plan" replace />} />
      <Route path="/daily-report" element={<Navigate to="../diet-plan" replace />} />
      <Route path="/planned-vs-actual" element={<Navigate to="../diet-plan" replace />} />
      <Route path="/barriers" element={<Navigate to="../diet-plan" replace />} />
      <Route path="/meal-deviation" element={<Navigate to="../diet-plan" replace />} />
      <Route path="/meals/:id" element={<MealDetails />} />

      {/* 3. My Nutritional Requirements */}
      <Route path="/nutritional-requirements" element={<NutritionalRequirements />} />
      <Route path="/my-requirements" element={<Navigate to="../nutritional-requirements" replace />} />
      <Route path="/nutrition-calculator" element={<Navigate to="../nutritional-requirements" replace />} />
      <Route path="/calculator" element={<Navigate to="../nutritional-requirements" replace />} />

      {/* 4. My Health Records (Conditions, Restrictions, Medical History, Lab Reports) */}
      <Route path="/health-records" element={<HealthRecords />} />
      <Route path="/food-restrictions" element={<Navigate to="../health-records?tab=conditions" replace />} />
      <Route path="/conditions" element={<Navigate to="../health-records?tab=conditions" replace />} />
      <Route path="/medical-history" element={<Navigate to="../health-records?tab=history" replace />} />
      <Route path="/reports" element={<Navigate to="../health-records?tab=reports" replace />} />
      <Route path="/reports/upload" element={<Navigate to="../health-records?tab=reports" replace />} />
      <Route path="/lab-progress" element={<Navigate to="../health-records?tab=reports" replace />} />

      {/* 5. My Progress (Trends, Adherence & Weight Analytics) */}
      <Route path="/progress" element={<Progress />} />

      {/* 6. My Healthcare Team (Doctor, Dietitian, Private Messaging, Appointments, Instructions) */}
      <Route path="/healthcare-team" element={<HealthcareTeam />} />
      <Route path="/care-team" element={<HealthcareTeam />} />
      <Route path="/my-team" element={<HealthcareTeam />} />

      {/* Consultations, Care Team & Settings */}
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

      {/* Complementary Tools */}
      <Route path="/water-logging" element={<WaterLogging />} />
      <Route path="/food-alternatives" element={<FoodAlternatives />} />
      <Route path="/home-food" element={<HomeFoodMode />} />
      <Route path="/home-food/inventory" element={<Navigate to="../home-food" replace />} />
      <Route path="/digital-twin" element={<DigitalTwin />} />
      <Route path="/nutrition-analysis" element={<NutritionAnalysis />} />

      {/* Hotel & Meal Delivery */}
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
    </Routes>
  );
}
