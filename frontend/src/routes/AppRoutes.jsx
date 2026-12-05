import { lazy, Suspense, useContext } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "../components/common/ProtectedRoute";
import Loading from "../components/common/Loading";

const Home = lazy(() => import("../pages/public/Home"));
const PublicRoutes = lazy(() => import("./PublicRoutes"));
const Login = lazy(() => import("../pages/auth/Login"));
const Register = lazy(() => import("../pages/auth/Register"));
const ForgotPassword = lazy(() => import("../pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("../pages/auth/ResetPassword"));
const VerifyEmail = lazy(() => import("../pages/auth/VerifyEmail"));
const PatientRoutes = lazy(() => import("./PatientRoutes"));
const DietitianRoutes = lazy(() => import("./DietitianRoutes"));
const DoctorRoutes = lazy(() => import("./DoctorRoutes"));
const HotelRoutes = lazy(() => import("./HotelRoutes"));
const AdminRoutes = lazy(() => import("./AdminRoutes"));
const Settings = lazy(() => import("../pages/common/Settings"));

const RoleBasedRedirect = () => {
  const { user, loading } = useContext(AuthContext);

  if (loading) return <div className="loading-screen">Authenticating Session...</div>;
  if (!user) return <Home />;

  switch (user.role) {
    case "PATIENT": return <Navigate to="/patient" replace />;
    case "DIETITIAN": return <Navigate to="/dietitian" replace />;
    case "DOCTOR": return <Navigate to="/doctor" replace />;
    case "HOTEL": return <Navigate to="/hotel" replace />;
    case "ADMIN": return <Navigate to="/admin" replace />;
    default: return <Navigate to="/unauthorized" replace />;
  }
};

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loading message="Loading workspace..." fullScreen />}>
      <Routes>
        <Route path="/" element={<RoleBasedRedirect />} />
        <Route path="/home" element={<Home />} />
        <Route path="/public/*" element={<PublicRoutes />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        <Route
          path="/unauthorized"
          element={
            <div className="page-container" style={{ padding: "3rem", textAlign: "center" }}>
              <h2>Unauthorized Access</h2>
              <p className="text-muted">You do not possess clinical credentials to access this department.</p>
            </div>
          }
        />

        <Route element={<MainLayout />}>
          <Route path="/patient/*" element={<ProtectedRoute roles={["PATIENT"]}><PatientRoutes /></ProtectedRoute>} />
          <Route path="/dietitian/*" element={<ProtectedRoute roles={["DIETITIAN"]}><DietitianRoutes /></ProtectedRoute>} />
          <Route path="/doctor/*" element={<ProtectedRoute roles={["DOCTOR"]}><DoctorRoutes /></ProtectedRoute>} />
          <Route path="/hotel/*" element={<ProtectedRoute roles={["HOTEL"]}><HotelRoutes /></ProtectedRoute>} />
          <Route path="/admin/*" element={<ProtectedRoute roles={["ADMIN"]}><AdminRoutes /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute roles={["PATIENT", "DOCTOR", "DIETITIAN", "HOTEL", "ADMIN"]}><Settings /></ProtectedRoute>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
