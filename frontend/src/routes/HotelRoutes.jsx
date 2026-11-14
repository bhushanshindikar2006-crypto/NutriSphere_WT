import { Routes, Route, Navigate } from "react-router-dom";
import HotelDashboard from "../pages/hotel/HotelDashboard";
import Menu from "../pages/hotel/Menu";
import AddMeal from "../pages/hotel/AddMeal";
import EditMeal from "../pages/hotel/EditMeal";
import Orders from "../pages/hotel/Orders";
import OrderDetails from "../pages/hotel/OrderDetails";
import ManageCategories from "../pages/hotel/ManageCategories";
import Profile from "../pages/hotel/Profile";
import Notifications from "../pages/hotel/Notifications";

export default function HotelRoutes() {
  return (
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
    </Routes>
  );
}
