import { ShieldCheck, AlertTriangle, XCircle, FileText, History, Edit3, Plus, Trash2, Save } from "lucide-react";
import { formatDateDisplay, formatReviewDateTime, formatClinicianDisplay } from "../../../utils/dietPlanFormatters";

const OVERLAY = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" };

export default function ReviewActionModals({
  patient,
  selectedDate,
  actionLoading,
  approveModalOpen,
  setApproveModalOpen,
  approvalNotes,
  setApprovalNotes,
  onApprove,
  changesModalOpen,
  setChangesModalOpen,
  changesComments,
  setChangesComments,
  onRequestChanges,
  rejectModalOpen,
  setRejectModalOpen,
  rejectReason,
  setRejectReason,
  onReject,
  notesModalOpen,
  setNotesModalOpen,
  clinicalNoteText,
  setClinicalNoteText,
  onAddNotes,
  auditModalOpen,
  setAuditModalOpen,
  reviewLogs,
  editPlanModalOpen,
  setEditPlanModalOpen,
  editPlanForm,
  setEditPlanForm,
  onSavePlanTargets,
  editMealModal,
  setEditMealModal,
  editMealForm,
  setEditMealForm,
  savingMealEdit,
  onSaveMealIngredients,
  dailyHistoryModalOpen,
  setDailyHistoryModalOpen,
  dailyReview,
}) {
  return (
    <>
      {approveModalOpen && (
        <div style={OVERLAY}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "500px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "#15803d" }}>
              <ShieldCheck size={22} color="#16a34a" /> Formal Clinical Approval &amp; Activation
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Authorize this 30-day diet schedule as the active clinical guideline for <strong>{patient?.fullName || "Patient"}</strong>.
            </p>
            <textarea
              className="input-field"
              rows={3}
              style={{ width: "100%", resize: "none", marginBottom: "1rem" }}
              placeholder="Clinical prescription notes (optional)..."
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button type="button" onClick={() => setApproveModalOpen(false)} className="btn btn-outline" disabled={actionLoading}>Cancel</button>
              <button type="button" onClick={onApprove} disabled={actionLoading} className="btn" style={{ background: "#10b981", color: "#ffffff", fontWeight: 700 }}>
                {actionLoading ? "Approving..." : "Approve & Activate Plan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {changesModalOpen && (
        <div style={OVERLAY}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "500px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "#c2410c" }}>
              <AlertTriangle size={22} color="#f97316" /> Request Dietary Revisions
            </h3>
            <textarea
              className="input-field"
              rows={4}
              style={{ width: "100%", resize: "none", marginBottom: "1rem" }}
              placeholder="Specify required clinical adjustments..."
              value={changesComments}
              onChange={(e) => setChangesComments(e.target.value)}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button type="button" onClick={() => setChangesModalOpen(false)} className="btn btn-outline" disabled={actionLoading}>Cancel</button>
              <button type="button" onClick={onRequestChanges} disabled={actionLoading || !changesComments.trim()} className="btn" style={{ background: "#f97316", color: "#ffffff", fontWeight: 700 }}>
                {actionLoading ? "Submitting..." : "Send Revision Request"}
              </button>
            </div>
          </div>
        </div>
      )}

      {rejectModalOpen && (
        <div style={OVERLAY}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "500px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "#b91c1c" }}>
              <XCircle size={22} color="#ef4444" /> Reject Diet Plan
            </h3>
            <textarea
              className="input-field"
              rows={4}
              style={{ width: "100%", resize: "none", marginBottom: "1rem" }}
              placeholder="Mandatory clinical rationale for rejection..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button type="button" onClick={() => setRejectModalOpen(false)} className="btn btn-outline" disabled={actionLoading}>Cancel</button>
              <button type="button" onClick={onReject} disabled={actionLoading || !rejectReason.trim()} className="btn" style={{ background: "#ef4444", color: "#ffffff", fontWeight: 700 }}>
                {actionLoading ? "Rejecting..." : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}

      {notesModalOpen && (
        <div style={OVERLAY}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "500px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <FileText size={20} color="var(--primary)" /> Add Clinical Observation
            </h3>
            <textarea
              className="input-field"
              rows={4}
              style={{ width: "100%", resize: "none", marginBottom: "1rem" }}
              placeholder="Enter clinical notes..."
              value={clinicalNoteText}
              onChange={(e) => setClinicalNoteText(e.target.value)}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button type="button" onClick={() => setNotesModalOpen(false)} className="btn btn-outline" disabled={actionLoading}>Cancel</button>
              <button type="button" onClick={onAddNotes} disabled={actionLoading || !clinicalNoteText.trim()} className="btn btn-primary">
                {actionLoading ? "Saving..." : "Save Note"}
              </button>
            </div>
          </div>
        </div>
      )}

      {editPlanModalOpen && (
        <div style={OVERLAY}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "560px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Edit3 size={18} color="var(--primary)" /> Edit Diet Plan Targets
              </h3>
              <button onClick={() => setEditPlanModalOpen(false)} style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", fontWeight: 700 }}>✕</button>
            </div>
            <form onSubmit={onSavePlanTargets} style={{ display: "grid", gap: "0.9rem" }}>
              <div>
                <label className="form-label">Plan Title</label>
                <input type="text" className="input-field" style={{ width: "100%" }} required value={editPlanForm.title} onChange={(e) => setEditPlanForm({ ...editPlanForm, title: e.target.value })} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "0.75rem" }}>
                <div>
                  <label className="form-label">Calories (kcal)</label>
                  <input type="number" className="input-field" style={{ width: "100%" }} value={editPlanForm.targetCalories} onChange={(e) => setEditPlanForm({ ...editPlanForm, targetCalories: e.target.value })} />
                </div>
                <div>
                  <label className="form-label">Protein (g)</label>
                  <input type="number" className="input-field" style={{ width: "100%" }} value={editPlanForm.targetProteinG} onChange={(e) => setEditPlanForm({ ...editPlanForm, targetProteinG: e.target.value })} />
                </div>
                <div>
                  <label className="form-label">Carbs (g)</label>
                  <input type="number" className="input-field" style={{ width: "100%" }} value={editPlanForm.targetCarbsG} onChange={(e) => setEditPlanForm({ ...editPlanForm, targetCarbsG: e.target.value })} />
                </div>
                <div>
                  <label className="form-label">Fat (g)</label>
                  <input type="number" className="input-field" style={{ width: "100%" }} value={editPlanForm.targetFatG} onChange={(e) => setEditPlanForm({ ...editPlanForm, targetFatG: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="form-label">Clinical Notes</label>
                <textarea className="input-field" rows={3} style={{ width: "100%" }} value={editPlanForm.notes} onChange={(e) => setEditPlanForm({ ...editPlanForm, notes: e.target.value })} />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                <button type="button" onClick={() => setEditPlanModalOpen(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" disabled={actionLoading} className="btn btn-primary">
                  <Save size={15} style={{ marginRight: "0.35rem" }} />
                  {actionLoading ? "Saving..." : "Save Targets"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {auditModalOpen && (
        <div style={OVERLAY}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "600px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px", maxHeight: "80vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <History size={20} color="var(--primary)" /> Clinical Review Audit Trail
              </h3>
              <button onClick={() => setAuditModalOpen(false)} style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", fontWeight: 700 }}>✕</button>
            </div>
            {reviewLogs.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "1.5rem" }}>No clinical review records logged yet.</p>
            ) : (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                {reviewLogs.map((log) => (
                  <div key={log.id} style={{ padding: "0.85rem 1rem", borderRadius: "8px", background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>{log.reviewerName} ({log.reviewerRole})</span>
                      <span style={{ fontSize: "0.72rem", fontWeight: 800, padding: "0.15rem 0.5rem", borderRadius: "4px", background: log.reviewStatus === "APPROVED" ? "#dcfce7" : log.reviewStatus === "REJECTED" ? "#fee2e2" : "#fef3c7" }}>
                        {log.reviewStatus}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : ""} • Version {log.planVersion || 1}
                    </div>
                    {log.comments && <p style={{ margin: 0, fontSize: "0.82rem", background: "var(--ns-surface)", padding: "0.5rem", borderRadius: "6px" }}>&quot;{log.comments}&quot;</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {editMealModal && (
        <div style={OVERLAY}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "680px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px", maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Edit3 size={18} color="var(--primary)" /> Edit Meal &amp; Ingredients
              </h3>
              <button onClick={() => setEditMealModal(null)} style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", fontWeight: 700 }}>✕</button>
            </div>
            <form onSubmit={onSaveMealIngredients} style={{ display: "grid", gap: "1rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "0.75rem" }}>
                <input type="text" className="input-field" value={editMealForm.mealName} onChange={(e) => setEditMealForm((p) => ({ ...p, mealName: e.target.value }))} required />
                <input type="time" className="input-field" value={editMealForm.scheduledTime} onChange={(e) => setEditMealForm((p) => ({ ...p, scheduledTime: e.target.value }))} required />
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                  <label style={{ fontSize: "0.82rem", fontWeight: 700 }}>Ingredients &amp; Quantities (g)</label>
                  <button type="button" onClick={() => setEditMealForm((p) => ({ ...p, items: [...p.items, { foodName: "", quantityG: 50, servingUnit: "g" }] }))} className="btn btn-sm btn-outline">
                    <Plus size={13} /> Add Ingredient
                  </button>
                </div>
                <div style={{ display: "grid", gap: "0.5rem" }}>
                  {editMealForm.items.map((it, idx) => (
                    <div key={idx} style={{ display: "grid", gridTemplateColumns: "3fr 1.5fr 36px", gap: "0.5rem", alignItems: "center" }}>
                      <input
                        type="text"
                        className="input-field"
                        value={it.foodName}
                        onChange={(e) =>
                          setEditMealForm((p) => {
                            const next = [...p.items];
                            next[idx] = { ...next[idx], foodName: e.target.value };
                            return { ...p, items: next };
                          })
                        }
                        required
                      />
                      <input
                        type="number"
                        className="input-field"
                        min="1"
                        max="2000"
                        value={it.quantityG}
                        onChange={(e) =>
                          setEditMealForm((p) => {
                            const next = [...p.items];
                            next[idx] = { ...next[idx], quantityG: e.target.value };
                            return { ...p, items: next };
                          })
                        }
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setEditMealForm((p) => ({ ...p, items: p.items.filter((_, i) => i !== idx) }))}
                        disabled={editMealForm.items.length <= 1}
                        style={{ background: "#fee2e2", border: "none", color: "#b91c1c", borderRadius: "6px", width: "32px", height: "32px", cursor: "pointer" }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <textarea
                className="input-field"
                rows={2}
                placeholder="Culinary instructions..."
                value={editMealForm.cookingInstructions}
                onChange={(e) => setEditMealForm((p) => ({ ...p, cookingInstructions: e.target.value }))}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                <button type="button" onClick={() => setEditMealModal(null)} className="btn btn-outline" disabled={savingMealEdit}>Cancel</button>
                <button type="submit" disabled={savingMealEdit} className="btn btn-primary">
                  <Save size={15} style={{ marginRight: "0.35rem" }} /> {savingMealEdit ? "Recalculating..." : "Save & Recalculate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {dailyHistoryModalOpen && (
        <div style={OVERLAY}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "600px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px", maxHeight: "80vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <History size={20} color="var(--primary)" /> Decision Trail for {formatDateDisplay(selectedDate)}
              </h3>
              <button onClick={() => setDailyHistoryModalOpen(false)} style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", fontWeight: 700 }}>✕</button>
            </div>
            <div style={{ display: "grid", gap: "0.75rem" }}>
              {(dailyReview?.history || []).map((h) => (
                <div key={h.id} style={{ padding: "0.85rem 1rem", borderRadius: "8px", background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>{formatClinicianDisplay(h.reviewerName, h.reviewerRole)}</span>
                    <span style={{ fontSize: "0.72rem", fontWeight: 800 }}>{h.status}</span>
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{formatReviewDateTime(h.createdAt)} • {h.action}</div>
                  {h.clinicalNotes && <div style={{ fontSize: "0.82rem", marginTop: "0.35rem" }}><strong>Instructions:</strong> {h.clinicalNotes}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
