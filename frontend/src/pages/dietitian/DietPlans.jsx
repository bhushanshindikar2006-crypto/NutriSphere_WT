import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, Search, Calendar, User, ArrowRight, ShieldCheck, CheckCircle2, XCircle, Clock } from "lucide-react";
import { formatDate } from "../../utils/dateUtils";
import Badge from "../../components/common/Badge";
import api from "../../services/api";
import PlanValidationReportCard, { GenerationSourceBadge } from "../../components/nutrition/PlanValidationReportCard";

export default function DietPlans() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") === "pending" ? "pending" : "all";

  const [allPlans, setAllPlans] = useState([]);
  const [pendingPlans, setPendingPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [reviewNotes, setReviewNotes] = useState({});
  const [processingId, setProcessingId] = useState(null);
  const [actionBanner, setActionBanner] = useState("");
  const [errorBanner, setErrorBanner] = useState("");

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const [allRes, pendingRes] = await Promise.allSettled([
        api.get("/nutrition/diet-plans/dietitian"),
        api.get("/nutrition/diet-plans/pending"),
      ]);
      setAllPlans(allRes.status === "fulfilled" ? allRes.value.data?.data || allRes.value.data || [] : []);
      setPendingPlans(pendingRes.status === "fulfilled" ? pendingRes.value.data?.data || pendingRes.value.data || [] : []);
    } catch (_err) {
      setAllPlans([]);
      setPendingPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const setTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    setSearchParams(next, { replace: true });
  };

  const handleQuickApprove = async (id) => {
    setErrorBanner("");
    try {
      setProcessingId(id);
      const notes = reviewNotes[id] || "Plan reviewed and clinically approved for active implementation.";
      await api.post(`/nutrition/diet-plans/${id}/approve`, { approved: true, notes });
      setActionBanner(`Diet Plan #${id} has been approved and activated.`);
      await fetchPlans();
    } catch (err) {
      setErrorBanner(err.response?.data?.message || "Failed to approve diet plan.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleQuickReject = async (id) => {
    setErrorBanner("");
    try {
      setProcessingId(id);
      const notes = reviewNotes[id] || "Revisions required for clinical targets.";
      await api.post(`/nutrition/diet-plans/${id}/reject?notes=${encodeURIComponent(notes)}`);
      setActionBanner(`Diet Plan #${id} declined with modification comments.`);
      await fetchPlans();
    } catch (err) {
      setErrorBanner(err.response?.data?.message || "Failed to reject diet plan.");
    } finally {
      setProcessingId(null);
    }
  };

  const sourceList = activeTab === "pending" ? pendingPlans : allPlans;
  const filtered = (Array.isArray(sourceList) ? sourceList : []).filter((p) => {
    const name = (p.title || "").toLowerCase();
    const patient = (p.patientName || "").toLowerCase();
    return name.includes(search.toLowerCase()) || patient.includes(search.toLowerCase());
  });

  if (loading) return <div className="loading-screen">Loading Diet Plans...</div>;

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: 0 }}>Diet Plans &amp; Clinical Approvals</h2>
          <p className="text-muted" style={{ margin: "0.25rem 0 0 0" }}>
            Create, review validation reports, edit targets, and authorize patient diet plans.
          </p>
        </div>
        <button onClick={() => navigate("/dietitian/create-plan")} className="btn btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
          <Plus size={16} /> Create New Plan
        </button>
      </div>

      {/* Tabs: All Plans vs Pending Approval Queue */}
      <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button
            type="button"
            onClick={() => setTab("all")}
            className={activeTab === "all" ? "btn btn-primary" : "btn btn-outline"}
            style={{ fontSize: "0.85rem" }}
          >
            All Plans ({allPlans.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("pending")}
            className={activeTab === "pending" ? "btn btn-primary" : "btn btn-outline"}
            style={{ fontSize: "0.85rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
          >
            <Clock size={14} /> Pending Approval ({pendingPlans.length})
          </button>
        </div>

        <div style={{ position: "relative", minWidth: "260px", flex: "1 1 280px", maxWidth: "420px" }}>
          <Search size={18} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          <input
            type="text"
            className="input-field"
            placeholder="Search plan title or patient..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: "2.5rem", width: "100%" }}
          />
        </div>
      </div>

      {errorBanner && (
        <div role="alert" style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: "0.85rem 1.1rem", borderRadius: "10px", fontWeight: 600 }}>
          {errorBanner}
        </div>
      )}

      {actionBanner && (
        <div style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", padding: "0.85rem 1.1rem", borderRadius: "10px", display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 600 }}>
          <CheckCircle2 size={18} />
          <span>{actionBanner}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="glass-panel" style={{ padding: "2.5rem", textAlign: "center", color: "var(--text-muted)", borderRadius: "var(--radius-lg)" }}>
          {activeTab === "pending" ? "All submitted diet plans have been reviewed." : "No diet plans match your filter."}
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1rem" }}>
          {filtered.map((plan) => {
            const isPendingQueue = activeTab === "pending" || plan.status === "PENDING_REVIEW" || plan.status === "SUBMITTED" || plan.status === "UNDER_REVIEW";
            return (
              <div
                key={plan.id}
                className="glass-panel"
                style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)", display: "grid", gap: "1rem" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "0.45rem", flexWrap: "wrap" }}>
                      <h3 style={{ margin: 0, fontSize: "1.15rem" }}>{plan.title || `Plan #${plan.id}`}</h3>
                      <Badge variant={plan.status === "APPROVED" ? "success" : plan.status === "REJECTED" ? "danger" : "warning"}>
                        {plan.status}
                      </Badge>
                      <GenerationSourceBadge source={plan.generationSource} model={plan.generationModel} />
                    </div>
                    <div style={{ display: "flex", gap: "1rem", fontSize: "0.85rem", color: "var(--text-muted)", flexWrap: "wrap" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <User size={14} /> Patient: <strong>{plan.patientName || `#${plan.patientUserId}`}</strong>
                      </span>
                      <span>• Target: <strong>{plan.targetCalories ?? "—"} kcal</strong></span>
                      <span>• Protein: <strong>{plan.targetProteinG ?? "—"}g</strong></span>
                      <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <Calendar size={14} /> {formatDate(plan.startDate)} – {formatDate(plan.endDate)}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                    {plan.status !== "APPROVED" && (
                      <button
                        onClick={() => navigate(`/dietitian/plans/${plan.id}?edit=true`)}
                        className="btn btn-outline"
                        style={{ fontSize: "0.84rem" }}
                      >
                        Edit Targets
                      </button>
                    )}
                    <button
                      onClick={() => navigate(`/dietitian/plans/${plan.id}`)}
                      className="btn btn-primary"
                      style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.84rem" }}
                    >
                      Review &amp; Details <ArrowRight size={14} />
                    </button>
                  </div>
                </div>

                <PlanValidationReportCard report={plan.validationReport} generationSource={plan.generationSource} />

                {isPendingQueue && (
                  <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center", paddingTop: "0.75rem", borderTop: "1px solid var(--border-color)" }}>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Optional quick approval / rejection notes..."
                      value={reviewNotes[plan.id] || ""}
                      onChange={(e) => setReviewNotes({ ...reviewNotes, [plan.id]: e.target.value })}
                      style={{ flex: "1 1 260px", fontSize: "0.84rem" }}
                    />
                    <button
                      onClick={() => handleQuickReject(plan.id)}
                      disabled={processingId === plan.id}
                      className="btn btn-outline"
                      style={{ color: "#dc2626", borderColor: "#fecaca", display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.84rem" }}
                    >
                      <XCircle size={15} /> Decline
                    </button>
                    <button
                      onClick={() => handleQuickApprove(plan.id)}
                      disabled={processingId === plan.id}
                      className="btn btn-primary"
                      style={{ background: "#16a34a", borderColor: "#16a34a", display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.84rem" }}
                    >
                      <ShieldCheck size={15} /> {processingId === plan.id ? "Approving..." : "Quick Approve"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
