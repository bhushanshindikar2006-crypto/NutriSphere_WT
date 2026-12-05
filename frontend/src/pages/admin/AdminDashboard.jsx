import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { ShieldCheck, Users, Stethoscope, Apple, Utensils, Clock, ArrowRight } from "lucide-react";
import api from "../../services/api";
import Loading from "../../components/common/Loading";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";
import StatusBadge from "../../components/common/StatusBadge";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    pendingVerifications: 0,
    activeDoctors: 0,
    activeDietitians: 0,
    activePatients: 0,
    activeKitchens: 0,
  });
  const [pendingList, setPendingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      setError("");
      const [statsRes, pendingRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/pending-verifications"),
      ]);
      setStats(statsRes.data?.data || statsRes.data || {});
      setPendingList(pendingRes.data?.data || pendingRes.data || []);
    } catch {
      setError("Unable to load governance metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  if (loading) return <Loading message="Loading Governance Console..." />;
  if (error) return <ErrorState title="Admin Console Unavailable" message={error} onRetry={fetchAdminData} />;

  const roleChartData = [
    { role: "Doctors", count: stats.activeDoctors || 0 },
    { role: "Dietitians", count: stats.activeDietitians || 0 },
    { role: "Patients", count: stats.activePatients || 0 },
    { role: "Kitchens", count: stats.activeKitchens || 0 },
  ];

  return (
    <div className="ns-page-stack">
      <div className="ns-page-head">
        <div>
          <h1 className="ns-page-title"><ShieldCheck size={24} style={{ verticalAlign: "middle", marginRight: 8 }} />System Administration & Governance</h1>
          <p className="ns-page-sub">Supervise professionals, verify credentials, audit user accounts, and enforce clinical safety.</p>
        </div>
        <div className="ns-action-row">
          <Link to="/admin/verifications" className="btn btn-primary">Verify Licenses <ArrowRight size={16} /></Link>
          <Link to="/admin/users" className="btn btn-outline">Users Directory ({stats.totalUsers})</Link>
        </div>
      </div>

      <div className="ns-stat-grid">
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Pending Licenses</p><h3 className="ns-stat-value">{stats.pendingVerifications}</h3></div>
            <div className="ns-stat-icon"><Clock size={20} /></div>
          </div>
          <StatusBadge status={stats.pendingVerifications > 0 ? "PENDING" : "COMPLETED"} size="sm" />
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Active Doctors</p><h3 className="ns-stat-value">{stats.activeDoctors}</h3></div>
            <div className="ns-stat-icon"><Stethoscope size={20} /></div>
          </div>
          <StatusBadge variant="info" size="sm">Physicians</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Active Dietitians</p><h3 className="ns-stat-value">{stats.activeDietitians}</h3></div>
            <div className="ns-stat-icon"><Apple size={20} /></div>
          </div>
          <StatusBadge variant="success" size="sm">Registered RD</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Active Patients</p><h3 className="ns-stat-value">{stats.activePatients}</h3></div>
            <div className="ns-stat-icon"><Users size={20} /></div>
          </div>
          <StatusBadge variant="info" size="sm">Enrolled</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Kitchens</p><h3 className="ns-stat-value">{stats.activeKitchens}</h3></div>
            <div className="ns-stat-icon"><Utensils size={20} /></div>
          </div>
          <StatusBadge variant="warning" size="sm">Culinary</StatusBadge>
        </div>
      </div>

      <div className="ns-dash-split">
        <div className="ns-card">
          <h3 style={{ margin: "0 0 1rem 0", fontSize: "1.1rem" }}>Active Accounts by Role</h3>
          <div style={{ width: "100%", height: "230px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roleChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ns-border)" />
                <XAxis dataKey="role" tick={{ fill: "var(--ns-text-muted)", fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--ns-text-muted)", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ns-card">
          <div className="ns-card-header">
            <h3 className="ns-card-title">Pending Professional Licenses</h3>
            <Link to="/admin/verifications" className="btn btn-outline">View Queue ({pendingList.length})</Link>
          </div>
          {pendingList.length === 0 ? (
            <EmptyState title="All Credentials Up To Date" description="No professional licenses currently awaiting administrative action." />
          ) : (
            <div className="ns-page-stack" style={{ gap: "0.75rem" }}>
              {pendingList.slice(0, 4).map((item) => (
                <div key={item.userId} className="ns-item-card">
                  <div className="ns-page-head">
                    <div>
                      <strong>{item.fullName}</strong>
                      <p className="ns-page-sub">{item.role} • License: {item.licenseNumber || "Attached"}</p>
                    </div>
                    <Link to="/admin/verifications" className="btn btn-primary">Review</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
