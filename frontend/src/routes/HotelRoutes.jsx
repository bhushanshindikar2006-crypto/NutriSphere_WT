import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Loading from "../components/common/Loading";

const HotelDashboard = lazy(() => import("../pages/hotel/HotelDashboard"));
const Menu = lazy(() => import("../pages/hotel/Menu"));
const AddMeal = lazy(() => import("../pages/hotel/AddMeal"));
const EditMeal = lazy(() => import("../pages/hotel/EditMeal"));
const Orders = lazy(() => import("../pages/hotel/Orders"));
const OrderDetails = lazy(() => import("../pages/hotel/OrderDetails"));
const ManageCategories = lazy(() => import("../pages/hotel/ManageCategories"));
const Profile = lazy(() => import("../pages/hotel/Profile"));
const Notifications = lazy(() => import("../pages/common/Notifications"));

export default function HotelRoutes() {
  return (
    <Suspense fallback={<Loading message="Loading kitchen portal..." />}>
      <Routes>
        <Route path="/" element={<HotelDashboard />} />
        <Route path="/dashboard" element={<HotelDashboard />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/manage-availability" element={<Navigate to="../menu" replace />} />
        <Route path="/add-meal" element={<AddMeal />} />
        <Route path="/edit-meal/:id" element={<EditMeal />} />
        <Route path="/meals/:id" element={<EditMeal />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/orders/:id" element={<OrderDetails />} />
        <Route path="/manage-orders" element={<Navigate to="../orders" replace />} />
        <Route path="/manage-categories" element={<ManageCategories />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/edit" element={<Navigate to="../profile?edit=true" replace />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="*" element={<Navigate to="/hotel" replace />} />
      </Routes>
    </Suspense>
  );
}
