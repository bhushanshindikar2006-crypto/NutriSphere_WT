import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import api from "../../services/api";
import careTeamService from "../../services/careTeamService";
import { Users, FileText, Activity, Clock, CheckCircle2, Plus, ArrowRight, UserCheck, MessageSquare } from "lucide-react";
import Loading from "../../components/common/Loading";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";
import StatusBadge from "../../components/common/StatusBadge";

export default function DietitianDashboard() {
  const [stats, setStats] = useState(null);
  const [patients, setPatients] = useState([]);
  const [pendingPlans, setPendingPlans] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const fetchDashboardData = async () => {
    setLoading(true);
    setError("");
    setActionError("");
    try {
      const [statsRes, patientsRes, plansRes, inboxRes] = await Promise.allSettled([
        api.get("/dietitians/dashboard"),
        api.get("/dietitians/patients"),
        api.get("/nutrition/diet-plans/pending"),
        careTeamService.getInbox()
      ]);
      if (statsRes.status === "fulfilled" && statsRes.value.data?.success) setStats(statsRes.value.data.data);
      if (patientsRes.status === "fulfilled" && patientsRes.value.data?.success) setPatients(patientsRes.value.data.data || []);
      if (plansRes.status === "fulfilled" && plansRes.value.data?.success) setPendingPlans(plansRes.value.data.data || []);
      if (inboxRes.status === "fulfilled") setInbox(Array.isArray(inboxRes.value) ? inboxRes.value : []);
      if (statsRes.status === "rejected" && patientsRes.status === "rejected") setError("Unable to load dietitian workspace.");
    } catch {
      setError("Unable to load dietitian workspace.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleApprovePlan = async (planId) => {
    setActionError("");
    try {
      await api.post(`/nutrition/diet-plans/${planId}/approve`, {
        approved: true,
        notes: "Clinically approved from Dietitian Dashboard",
      });
      fetchDashboardData();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to approve diet plan.");
    }
  };

  if (loading) return <Loading message="Loading Dietitian Workspace..." />;
  if (error) return <ErrorState title="Workspace Unavailable" message={error} onRetry={fetchDashboardData} />;

  const overviewChartData = [
    { name: "Patients", value: stats?.totalPatients ?? patients.length },
    { name: "Active Plans", value: stats?.activeDietPlans || 0 },
    { name: "Pending Approvals", value: stats?.pendingReviews ?? pendingPlans.length },
    { name: "Alerts", value: stats?.unreadNotifications || 0 }
  ];

  return (
    <div className="ns-page-stack">
      <div className="ns-page-head">
        <div>
          <h1 className="ns-page-title">Dietitian Clinical Workspace</h1>
          <p className="ns-page-sub">
            Welcome back, {stats?.dietitianName || "Dietitian"}. Review pending nutrition protocols and manage patients.
          </p>
        </div>
        <div className="ns-action-row">
          <Link to="/dietitian/care-team" className="btn btn-outline">
            <MessageSquare size={17} /> Inbox ({inbox.reduce((s, c) => s + Number(c.unreadCount || 0), 0)} Unread)
          </Link>
          <Link to="/dietitian/create-plan" className="btn btn-primary"><Plus size={17} /> Create Diet Plan</Link>
          <Link to="/dietitian/plans?tab=pending" className="btn btn-outline"><Clock size={17} /> Approvals ({pendingPlans.length})</Link>
        </div>
      </div>

      {actionError && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "8px", fontSize: "0.875rem" }}>
          {actionError}
        </div>
      )}

      <div className="ns-stat-grid">
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Assigned Patients</p><h3 className="ns-stat-value">{stats?.totalPatients ?? patients.length}</h3></div>
            <div className="ns-stat-icon"><Users size={22} /></div>
          </div>
          <StatusBadge status="ACTIVE" size="sm">Active Roster</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Active Diet Plans</p><h3 className="ns-stat-value">{stats?.activeDietPlans || 0}</h3></div>
            <div className="ns-stat-icon"><FileText size={22} /></div>
          </div>
          <StatusBadge variant="success" size="sm">Approved Protocols</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Pending Approvals</p><h3 className="ns-stat-value">{stats?.pendingReviews ?? pendingPlans.length}</h3></div>
            <div className="ns-stat-icon"><Clock size={22} /></div>
          </div>
          <StatusBadge status={pendingPlans.length > 0 ? "PENDING_REVIEW" : "COMPLETED"} size="sm">Mandatory Review</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Clinical Alerts</p><h3 className="ns-stat-value">{stats?.unreadNotifications || 0}</h3></div>
            <div className="ns-stat-icon"><Activity size={22} /></div>
          </div>
          <StatusBadge variant="info" size="sm">Notifications</StatusBadge>
        </div>
      </div>

      <div className="ns-card">
        <h3 style={{ margin: "0 0 1rem 0", fontSize: "1.1rem" }}>Caseload & Plan Review Breakdown</h3>
        <div style={{ width: "100%", height: "210px" }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={overviewChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--ns-border)" />
              <XAxis dataKey="name" tick={{ fill: "var(--ns-text-muted)", fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: "var(--ns-text-muted)", fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="var(--ns-success)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="ns-dash-split">
        <div className="ns-card">
          <div className="ns-card-header">
            <h3 className="ns-card-title"><UserCheck size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />Assigned Patients ({patients.length})</h3>
            <Link to="/dietitian/patients" className="link">All Patients <ArrowRight size={14} /></Link>
          </div>
          {patients.length === 0 ? (
            <EmptyState title="No Patients Assigned Yet" description="Patients select you from the Care Team Directory." />
          ) : (
            <div className="ns-page-stack" style={{ gap: "0.75rem" }}>
              {patients.map((p) => (
                <div key={p.id || p.patientUserId} className="ns-item-card">
                  <div className="ns-page-head">
                    <div>
                      <strong>{p.patientName || `Patient #${p.patientUserId}`}</strong>
                      <p className="ns-page-sub">{p.patientEmail || "Patient User"} • Assigned: {p.assignedDate || "Active"}</p>
                    </div>
                    <Link to={`/dietitian/create-plan?patientId=${p.patientUserId}`} className="btn btn-outline">New Plan</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ns-card">
          <div className="ns-card-header">
            <h3 className="ns-card-title"><Clock size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />Pending Approvals ({pendingPlans.length})</h3>
            <Link to="/dietitian/plans?tab=pending" className="link">Review Queue <ArrowRight size={14} /></Link>
          </div>
          {pendingPlans.length === 0 ? (
            <EmptyState title="All Diet Plans Reviewed" description="No plans currently awaiting dietitian clinical approval." />
          ) : (
            <div className="ns-page-stack" style={{ gap: "0.75rem" }}>
              {pendingPlans.slice(0, 4).map((plan) => (
                <div key={plan.id} className="ns-item-card">
                  <div className="ns-page-head">
                    <div>
                      <strong>{plan.title || "Custom Plan"}</strong>
                      <p className="ns-page-sub">Patient #{plan.patientUserId} • {plan.targetCalories} kcal • {plan.targetProteinG}g P</p>
                    </div>
                    <div className="ns-action-row">
                      <Link to={`/dietitian/plans/${plan.id}`} className="btn btn-outline">Inspect</Link>
                      <button type="button" onClick={() => handleApprovePlan(plan.id)} className="btn btn-primary">
                        <CheckCircle2 size={15} /> Approve
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="ns-card" data-testid="dietitian-patient-inbox">
        <div className="ns-card-header">
          <h3 className="ns-card-title"><MessageSquare size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />Patient Messages / Inbox ({inbox.length})</h3>
          <Link to="/dietitian/care-team" className="link">Open Care Team <ArrowRight size={14} /></Link>
        </div>
        {inbox.length === 0 ? (
          <EmptyState title="No Patient Messages Yet" description="Direct messages from assigned patients appear here." />
        ) : (
          <div className="ns-dash-split">
            {inbox.map((conv) => (
              <div key={conv.patientUserId} className="ns-item-card">
                <div className="ns-page-head">
                  <strong>{conv.patientName || `Patient #${conv.patientUserId}`}</strong>
                  <StatusBadge status={conv.unreadCount > 0 ? "PENDING" : "COMPLETED"} size="sm">
                    {conv.unreadCount > 0 ? `${conv.unreadCount} Unread` : `${conv.totalMessages || 0} msgs`}
                  </StatusBadge>
                </div>
                <p className="ns-page-sub">{conv.lastMessage || "No messages yet"}</p>
                <div className="ns-page-head">
                  <span className="ns-page-sub">{conv.lastSentAt ? new Date(conv.lastSentAt).toLocaleString() : ""}</span>
                  <Link to={`/dietitian/care-team?patientId=${conv.patientUserId}`} className="btn btn-outline">Open Chat</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
