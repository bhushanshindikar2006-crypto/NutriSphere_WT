import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import api from "../../services/api";
import { Users, Stethoscope, Clock, ArrowRight, ShieldCheck, Utensils, UserCheck } from "lucide-react";
import Loading from "../../components/common/Loading";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";
import StatusBadge from "../../components/common/StatusBadge";

export default function DoctorDashboard() {
  const [stats, setStats] = useState(null);
  const [patients, setPatients] = useState([]);
  const [pendingPlans, setPendingPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDoctorData = async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, patientsRes, pendingRes] = await Promise.allSettled([
        api.get("/doctors/dashboard"),
        api.get("/doctors/patients"),
        api.get("/nutrition/diet-plans/doctor/pending")
      ]);
      if (statsRes.status === "fulfilled" && statsRes.value.data?.success) setStats(statsRes.value.data.data);
      if (patientsRes.status === "fulfilled" && patientsRes.value.data?.success) setPatients(patientsRes.value.data.data || []);
      if (pendingRes.status === "fulfilled" && pendingRes.value.data) {
        const pList = pendingRes.value.data.data || pendingRes.value.data || [];
        setPendingPlans(Array.isArray(pList) ? pList : []);
      }
      if (statsRes.status === "rejected" && patientsRes.status === "rejected") {
        setError("Unable to load physician portal metrics.");
      }
    } catch {
      setError("Unable to load physician portal metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorData();
  }, []);

  if (loading) return <Loading message="Loading Physician Portal..." />;
  if (error) return <ErrorState title="Physician Portal Unavailable" message={error} onRetry={fetchDoctorData} />;

  const workloadChartData = [
    { name: "Assigned Patients", count: stats?.totalPatients ?? patients.length },
    { name: "Today's Consults", count: stats?.consultationsToday || 0 },
    { name: "Medical Records", count: stats?.pendingReports || 0 },
    { name: "Pending Reviews", count: pendingPlans.length }
  ];

  return (
    <div className="ns-page-stack">
      <div className="ns-page-head">
        <div>
          <h1 className="ns-page-title">Doctor Clinical Portal</h1>
          <p className="ns-page-sub">
            Welcome back, Dr. {stats?.doctorName || "Physician"}. Monitor patient biomarkers and clinical care.
          </p>
        </div>
        <div className="ns-action-row">
          <Link to="/doctor/consultations" className="btn btn-primary"><Stethoscope size={17} /> Consultations</Link>
          <Link to="/doctor/patients" className="btn btn-outline"><Users size={17} /> Patient Roster</Link>
        </div>
      </div>

      <div className="ns-stat-grid">
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Assigned Patients</p><h3 className="ns-stat-value">{stats?.totalPatients ?? patients.length}</h3></div>
            <div className="ns-stat-icon"><Users size={22} /></div>
          </div>
          <StatusBadge status="ACTIVE" size="sm">Active Care Panel</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Today's Consultations</p><h3 className="ns-stat-value">{stats?.consultationsToday || 0}</h3></div>
            <div className="ns-stat-icon"><Stethoscope size={22} /></div>
          </div>
          <StatusBadge variant="success" size="sm">Scheduled Queue</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Medical Records</p><h3 className="ns-stat-value">{stats?.pendingReports || 0}</h3></div>
            <div className="ns-stat-icon"><Clock size={22} /></div>
          </div>
          <StatusBadge variant="warning" size="sm">Clinical Telemetry</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Plans Awaiting Review</p><h3 className="ns-stat-value">{pendingPlans.length}</h3></div>
            <div className="ns-stat-icon"><ShieldCheck size={22} /></div>
          </div>
          <StatusBadge status={pendingPlans.length > 0 ? "PENDING_REVIEW" : "COMPLETED"} size="sm">
            {pendingPlans.length > 0 ? "Action Required" : "All Reviewed"}
          </StatusBadge>
        </div>
      </div>

      <div className="ns-dash-split">
        <div className="ns-card">
          <h3 style={{ margin: "0 0 1rem 0", fontSize: "1.1rem" }}>Clinical Workload Snapshot</h3>
          <div style={{ width: "100%", height: "230px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ns-border)" />
                <XAxis dataKey="name" tick={{ fill: "var(--ns-text-muted)", fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--ns-text-muted)", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="var(--ns-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ns-card">
          <div className="ns-card-header">
            <h3 className="ns-card-title"><Clock size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />Diet Plans Awaiting Review</h3>
            <StatusBadge status={pendingPlans.length > 0 ? "PENDING" : "COMPLETED"}>{pendingPlans.length} Pending</StatusBadge>
          </div>
          {pendingPlans.length === 0 ? (
            <EmptyState title="No Plans Awaiting Review" description="All assigned patient diet plans have been evaluated." />
          ) : (
            <div className="ns-page-stack" style={{ gap: "0.85rem" }}>
              {pendingPlans.slice(0, 4).map((plan) => (
                <div key={plan.id} className="ns-item-card">
                  <div className="ns-page-head">
                    <strong>{plan.title || "30-Day Indian Nutrition Protocol"}</strong>
                    <StatusBadge status={plan.status || "PENDING_REVIEW"} size="sm" />
                  </div>
                  <div className="ns-page-sub">
                    Patient: {plan.patientName || `#${plan.patientUserId}`} • {Math.round(plan.targetCalories || 0)} kcal
                  </div>
                  <Link to={`/doctor/patients/${plan.patientUserId}/diet-plan`} className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
                    <Utensils size={14} /> Review Plan
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="ns-card">
        <div className="ns-card-header">
          <h3 className="ns-card-title"><UserCheck size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />Clinical Patients ({patients.length})</h3>
          <Link to="/doctor/patients" className="link">Manage Roster <ArrowRight size={14} /></Link>
        </div>
        {patients.length === 0 ? (
          <EmptyState title="No Patients Assigned" description="Patients select you from their portal or you can admit them via Add Patient." />
        ) : (
          <div className="ns-dash-split">
            {patients.map((p) => (
              <div key={p.id || p.patientUserId} className="ns-item-card">
                <div className="ns-page-head">
                  <strong>{p.patientName || `Patient #${p.patientUserId}`}</strong>
                  <StatusBadge status="ACTIVE" size="sm" />
                </div>
                <p className="ns-page-sub">{p.patientEmail || "Patient User"} • Assigned: {p.assignedDate || "Active"}</p>
                <div className="ns-action-row">
                  <Link to={`/doctor/patients/${p.patientUserId || p.id}/diet-plan`} className="btn btn-outline">Diet Plan</Link>
                  <Link to={`/doctor/consultations?patientId=${p.patientUserId || p.id}`} className="btn btn-outline">Consult</Link>
                  <Link to={`/doctor/assign-dietitian?patientId=${p.patientUserId || p.id}`} className="btn btn-primary">Assign Dietitian</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
