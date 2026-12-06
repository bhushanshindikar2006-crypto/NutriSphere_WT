import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Loading from "../components/common/Loading";

const AdminDashboard = lazy(() => import("../pages/admin/AdminDashboard"));
const AdminVerifications = lazy(() => import("../pages/admin/AdminVerifications"));
const AdminUsers = lazy(() => import("../pages/admin/AdminUsers"));
const AdminAuditLogs = lazy(() => import("../pages/admin/AdminAuditLogs"));
const AdminSystemHealth = lazy(() => import("../pages/admin/AdminSystemHealth"));
const AdminConfig = lazy(() => import("../pages/admin/AdminConfig"));
const FoodDatabase = lazy(() => import("../pages/dietitian/FoodDatabase"));
const Notifications = lazy(() => import("../pages/common/Notifications"));

export default function AdminRoutes() {
  return (
    <Suspense fallback={<Loading message="Loading admin panel..." />}>
      <Routes>
        <Route path="/" element={<AdminDashboard />} />
        <Route path="/verifications" element={<AdminVerifications />} />
        <Route path="/users" element={<AdminUsers />} />
        <Route path="/audit-logs" element={<AdminAuditLogs />} />
        <Route path="/food-database" element={<FoodDatabase />} />
        <Route path="/system-health" element={<AdminSystemHealth />} />
        <Route path="/config" element={<AdminConfig />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </Suspense>
  );
}
