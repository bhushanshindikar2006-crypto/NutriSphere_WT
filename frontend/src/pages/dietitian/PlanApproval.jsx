import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  User, 
  Calendar, 
  ChevronDown, 
  ChevronUp,
  ShieldCheck,
  Utensils
} from "lucide-react";
import api from "../../services/api";

export default function PlanApproval() {
  const [pendingPlans, setPendingPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewNotes, setReviewNotes] = useState({});
  const [expandedPlanId, setExpandedPlanId] = useState(null);
  const [actionSuccess, setActionSuccess] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const fetchPending = async () => {
    try {
      setLoading(true);
      const res = await api.get("/nutrition/diet-plans/pending");
      const list = res.data?.data || res.data;
      setPendingPlans(Array.isArray(list) ? list : []);
    } catch (_err) {
      setPendingPlans([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async (id) => {
    try {
      setProcessingId(id);
      setActionSuccess("");
      const notes = reviewNotes[id] || "Plan reviewed and clinically approved for active implementation.";
      await api.post(`/nutrition/diet-plans/${id}/approve`, {
        approved: true,
        notes: notes
      });
      setActionSuccess(`Diet Plan #${id} has been formally approved and activated for the patient!`);
      setPendingPlans((prev) => prev.filter((p) => p.id !== id));
      setTimeout(() => setActionSuccess(""), 5000);
    } catch (err) {
      console.error("Failed to approve plan:", err);
      alert(err.response?.data?.message || "Failed to approve diet plan.");
    } finally {
      setProcessingId(null);

    }
  };

  const handleReject = async (id) => {
    try {
      setProcessingId(id);
      setActionSuccess("");
      const notes = reviewNotes[id] || "Revisions required for clinical targets.";
      await api.post(`/nutrition/diet-plans/${id}/reject?notes=${encodeURIComponent(notes)}`);
      setActionSuccess(`Diet Plan #${id} returned with modification requests.`);
      setPendingPlans((prev) => prev.filter((p) => p.id !== id));
      setTimeout(() => setActionSuccess(""), 5000);
    } catch (err) {
      console.error("Failed to reject plan:", err);
      alert(err.response?.data?.message || "Failed to reject diet plan.");
    } finally {
      setProcessingId(null);

    }
  };

  if (loading) return <div className="loading-screen">Loading Clinical Approval Queue...</div>;

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", display: "grid", gap: "1.5rem", paddingBottom: "3rem" }}>
      
      {/* Header Banner */}
      <div style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "16px",
        padding: "1.75rem",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.4rem" }}>
          <div style={{ background: "#fef3c7", padding: "0.5rem", borderRadius: "10px", color: "#d97706" }}>
            <ShieldCheck size={24} />
          </div>
          <h2 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 800, color: "#0f172a" }}>
            Diet Plan Clinical Approval Queue
          </h2>
        </div>
        <p className="text-muted" style={{ margin: 0, fontSize: "0.9rem" }}>
          Review, validate nutritional adequacy, and formally authorize clinical dietary protocols before patient implementation.
        </p>
      </div>

      {/* Action Notification */}
      {actionSuccess && (
        <div style={{
          background: "#ecfdf5",
          border: "1.5px solid #a7f3d0",
          color: "#065f46",
          padding: "1rem 1.25rem",
          borderRadius: "12px",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          fontWeight: 600
        }}>
          <CheckCircle2 size={20} color="#059669" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Approval List */}
      {pendingPlans.length === 0 ? (
        <div className="glass-panel" style={{
          padding: "3.5rem 2rem",
          textAlign: "center",
          color: "var(--text-muted)",
          borderRadius: "16px",
          background: "#ffffff",
          border: "1px solid #e2e8f0"
        }}>
          <CheckCircle2 size={48} style={{ margin: "0 auto 1rem", color: "#10B981", opacity: 0.8 }} />
          <h3 style={{ margin: "0 0 0.5rem 0", color: "#0f172a", fontSize: "1.25rem", fontWeight: 700 }}>
            Queue is Up to Date!
          </h3>
          <p style={{ margin: 0, fontSize: "0.9rem" }}>
            All submitted patient diet plans have been reviewed and approved.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          {pendingPlans.map((plan) => {
            const isExpanded = expandedPlanId === plan.id;
            const submittedDate = plan.createdAt ? new Date(plan.createdAt).toLocaleDateString() : "Recent";
            const mealsCount = plan.meals ? plan.meals.length : 0;

            return (
              <div
                key={plan.id}
                style={{
                  background: "#ffffff",
                  border: "1.5px solid #fed7aa",
                  borderRadius: "16px",
                  padding: "1.5rem",
                  boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
                  display: "grid",
                  gap: "1.25rem"
                }}
              >
                {/* Plan Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
                      <span style={{
                        background: "#fff7ed",
                        color: "#c2410c",
                        border: "1px solid #ffedd5",
                        padding: "0.2rem 0.55rem",
                        borderRadius: "6px",
                        fontSize: "0.75rem",
                        fontWeight: 700
                      }}>
                        PLAN #{plan.id}
                      </span>
                      <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 800, color: "#0f172a" }}>
                        {plan.title || "Personalized Indian Nutrition Protocol"}
                      </h3>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", fontSize: "0.85rem", color: "#64748b", flexWrap: "wrap" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <User size={14} color="#0284c7" /> Patient: <strong>{plan.patientName || `Patient #${plan.patientUserId}`}</strong>
                      </span>
                      <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <Calendar size={14} /> Submitted: {submittedDate}
                      </span>
                      {mealsCount > 0 && (
                        <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                          <Utensils size={14} /> {mealsCount} Structured Meals
                        </span>
                      )}
                    </div>
                  </div>

                  <span style={{
                    background: "#fef3c7",
                    color: "#b45309",
                    border: "1px solid #fde68a",
                    padding: "0.3rem 0.75rem",
                    borderRadius: "9999px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem"
                  }}>
                    <Clock size={13} /> Awaiting Dietitian Review
                  </span>
                </div>

                {/* Clinical Targets Ribbon */}
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                  gap: "0.75rem",
                  background: "#f8fafc",
                  padding: "0.85rem 1rem",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0"
                }}>
                  <div>
                    <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Energy Target</div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0284c7" }}>
                      {plan.targetCalories ? Math.round(plan.targetCalories) : "--"} <span style={{ fontSize: "0.75rem", fontWeight: 600 }}>kcal</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Protein</div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#16a34a" }}>
                      {plan.targetProteinG ? Math.round(plan.targetProteinG) : "--"} <span style={{ fontSize: "0.75rem", fontWeight: 600 }}>g</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Carbohydrates</div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#d97706" }}>
                      {plan.targetCarbsG ? Math.round(plan.targetCarbsG) : "--"} <span style={{ fontSize: "0.75rem", fontWeight: 600 }}>g</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Total Fats</div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#e11d48" }}>
                      {plan.targetFatG ? Math.round(plan.targetFatG) : "--"} <span style={{ fontSize: "0.75rem", fontWeight: 600 }}>g</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Dietary Fiber</div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#7c3aed" }}>
                      {plan.targetFiberG ? Math.round(plan.targetFiberG) : "--"} <span style={{ fontSize: "0.75rem", fontWeight: 600 }}>g</span>
                    </div>
                  </div>
                </div>

                {/* Clinical Notes / Rationale */}
                {(plan.notes || plan.description) && (
                  <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "0.85rem 1rem", borderRadius: "10px", fontSize: "0.85rem", color: "#166534" }}>
                    <strong>Clinical Rationale:</strong> {plan.notes || plan.description}
                  </div>
                )}

                {/* Toggle Meal Breakdown */}
                {plan.meals && plan.meals.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setExpandedPlanId(isExpanded ? null : plan.id)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#0284c7",
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        cursor: "pointer",
                        padding: 0
                      }}
                    >
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      {isExpanded ? "Hide Meals Protocol Breakdown" : `Inspect Prescribed Meals (${plan.meals.length} Scheduled Slots)`}
                    </button>

                    {isExpanded && (
                      <div style={{ display: "grid", gap: "0.75rem", marginTop: "0.85rem" }}>
                        {plan.meals.map((m, mIdx) => (
                          <div
                            key={m.id || mIdx}
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              borderRadius: "10px",
                              padding: "0.85rem 1rem"
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                                <span style={{ background: "#e0f2fe", color: "#0369a1", padding: "0.15rem 0.5rem", borderRadius: "4px", fontSize: "0.72rem", fontWeight: 700 }}>
                                  {m.mealType}
                                </span>
                                <strong style={{ fontSize: "0.9rem", color: "#0f172a" }}>{m.mealName || m.mealType}</strong>
                              </div>
                              <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                                {m.scheduledTime} • <strong>{Math.round(m.totalCalories || 0)} kcal</strong>
                              </span>
                            </div>

                            {m.items && m.items.length > 0 && (
                              <div style={{ fontSize: "0.8rem", color: "#475569", marginTop: "0.25rem" }}>
                                {m.items.map((it, itIdx) => (
                                  <div key={it.id || itIdx} style={{ paddingLeft: "0.5rem", borderLeft: "2px solid #cbd5e1", marginTop: "0.25rem" }}>
                                    <span>{it.foodName} ({it.servingDescription || `${it.quantityG}g`}) - {Math.round(it.calories || 0)} kcal, P: {it.proteinG}g, C: {it.carbsG}g, F: {it.fatG}g</span>
                                    {it.notes && <div style={{ fontSize: "0.74rem", color: "#0284c7" }}>{it.notes}</div>}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Dietitian Review Note Input */}
                <div>
                  <label className="form-label" style={{ fontSize: "0.82rem", fontWeight: 700, color: "#475569", marginBottom: "0.35rem", display: "block" }}>
                    Clinical Review Remarks & Instructions:
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Approved. Adhere strictly to hydration target and monitor fasting glucose."
                    value={reviewNotes[plan.id] || ""}
                    onChange={(e) => setReviewNotes({ ...reviewNotes, [plan.id]: e.target.value })}
                    style={{ width: "100%", padding: "0.6rem 0.85rem", fontSize: "0.85rem" }}
                  />
                </div>

                {/* Action Buttons */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", borderTop: "1px solid #f1f5f9", paddingTop: "0.85rem" }}>
                  <Link
                    to={`/dietitian/patients/${plan.patientUserId}/diet-plan`}
                    className="btn btn-outline"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      fontSize: "0.85rem",
                      borderColor: "var(--primary)",
                      color: "var(--primary)",
                      fontWeight: 700
                    }}
                  >
                    <Utensils size={15} /> Full 30-Day Clinical Review
                  </Link>

                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button
                      onClick={() => handleReject(plan.id)}
                      disabled={processingId === plan.id}
                      className="btn btn-outline"
                      style={{
                        color: "#dc2626",
                        borderColor: "#fecaca",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.4rem",
                        fontSize: "0.85rem"
                      }}
                    >
                      <XCircle size={16} /> Request Modifications
                    </button>
                    <button
                      onClick={() => handleApprove(plan.id)}
                      disabled={processingId === plan.id}
                      className="btn btn-primary"
                      style={{
                        background: "#16a34a",
                        borderColor: "#16a34a",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.4rem",
                        fontSize: "0.85rem",
                        fontWeight: 700
                      }}
                    >
                      <CheckCircle2 size={16} />
                      {processingId === plan.id ? "Approving Plan..." : "Quick Approve"}
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
