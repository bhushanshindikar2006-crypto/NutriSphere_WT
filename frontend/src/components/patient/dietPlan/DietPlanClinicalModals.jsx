import { 
  Repeat, 
  ShieldCheck,
  History
} from "lucide-react";


export default function DietPlanClinicalModals({ handleResubmitPlan, generated, handleTrackMeal, handleSaveMealEdit, items, handleApprovePlan, replaceModalMeal, setReplaceModalMeal, replaceFoodName, setReplaceFoodName, replaceReason, setReplaceReason, editMealModal, setEditMealModal, editMealForm, setEditMealForm, savingMealEdit, approvalModalOpen, setApprovalModalOpen, approvalNotes, setApprovalNotes, approving, reviewLogs, auditModalOpen, setAuditModalOpen, resubmitModalOpen, setResubmitModalOpen, resubmitNotes, setResubmitNotes, resubmitting, cleanMealName }) {
  return (
    <>
      {/* ============================================================== */}
      {/* MODAL 3: MEAL REPLACEMENT / DEVIATION TRACKING */}
      {/* ============================================================== */}
      {replaceModalMeal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "480px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              Track Substituted / Replaced Meal
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Planned: <strong>{cleanMealName(replaceModalMeal.mealName)}</strong>. Log what you consumed instead.
            </p>

            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Actual Food Consumed
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ width: "100%" }}
                  placeholder="e.g. Besan Chilla with Curd / Paneer Bhurji with Roti"
                  value={replaceFoodName}
                  onChange={(e) => setReplaceFoodName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Reason for Substitution
                </label>
                <select
                  className="input-field"
                  style={{ width: "100%" }}
                  value={replaceReason}
                  onChange={(e) => setReplaceReason(e.target.value)}
                >
                  <option value="">Select reason...</option>
                  <option value="Ingredients unavailable at home">Ingredients unavailable at home</option>
                  <option value="Eating outside / Restaurant meal">Eating outside / Restaurant meal</option>
                  <option value="Cravings / Preferred alternate Indian regional meal">Cravings / Preferred alternate Indian regional meal</option>
                  <option value="Digestive comfort / Satiety adjustment">Digestive comfort / Satiety adjustment</option>
                  <option value="Time constraints during preparation">Time constraints during preparation</option>
                </select>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setReplaceModalMeal(null)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleTrackMeal(replaceModalMeal.id, "REPLACED", {
                    actualFood: replaceFoodName || "Substituted Meal",
                    deviationReason: replaceReason || "Patient dietary replacement"
                  })}
                  className="btn btn-primary"
                  disabled={!replaceFoodName.trim()}
                >
                  Log Replacement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: EDIT MEAL DETAILS */}
      {/* ============================================================== */}
      {editMealModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "520px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              Edit Prescribed Meal
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Update dish name, timing, or preparation notes for this session.
            </p>

            <form onSubmit={handleSaveMealEdit} style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Meal / Dish Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ width: "100%" }}
                  value={editMealForm.mealName}
                  onChange={(e) => setEditMealForm({ ...editMealForm, mealName: e.target.value })}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Scheduled Time
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ width: "100%" }}
                  placeholder="e.g. 08:30 AM"
                  value={editMealForm.scheduledTime}
                  onChange={(e) => setEditMealForm({ ...editMealForm, scheduledTime: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Preparation Tips & Cooking Instructions
                </label>
                <textarea
                  className="input-field"
                  rows={3}
                  style={{ width: "100%", resize: "none" }}
                  value={editMealForm.cookingInstructions}
                  onChange={(e) => setEditMealForm({ ...editMealForm, cookingInstructions: e.target.value })}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setEditMealModal(null)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMealEdit}
                  className="btn btn-primary"
                >
                  {savingMealEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: DIETITIAN APPROVAL */}
      {/* ============================================================== */}
      {approvalModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "480px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <ShieldCheck size={20} color="#10b981" />
              Dietitian Clinical Approval
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Authorize this 30-day AI-generated Indian diet calendar as the active prescribed plan for this patient.
            </p>

            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Clinical Notes / Prescription Guidance
                </label>
                <textarea
                  className="input-field"
                  rows={3}
                  style={{ width: "100%", resize: "none" }}
                  placeholder="e.g. Verified micronutrient distribution and glycemic index. Safe for active implementation."
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setApprovalModalOpen(false)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApprovePlan}
                  disabled={approving}
                  className="btn"
                  style={{ background: "#10b981", color: "#ffffff" }}
                >
                  {approving ? "Approving..." : "Approve & Activate"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: RESUBMIT PLAN FOR CLINICAL REVIEW */}
      {/* ============================================================== */}
      {resubmitModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "480px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "#c2410c" }}>
              <Repeat size={20} color="#ea580c" /> Resubmit Plan for Clinical Review
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Submit your modified diet schedule back to your attending clinician for review and formal authorization.
            </p>

            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Notes / Explanation of Adjustments (Optional)
                </label>
                <textarea
                  className="input-field"
                  rows={3}
                  style={{ width: "100%", resize: "none" }}
                  placeholder="e.g. Swapped high-sodium items and incorporated suggested adjustments as advised."
                  value={resubmitNotes}
                  onChange={(e) => setResubmitNotes(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setResubmitModalOpen(false)}
                  className="btn btn-outline"
                  disabled={resubmitting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleResubmitPlan}
                  disabled={resubmitting}
                  className="btn"
                  style={{ background: "#ea580c", color: "#ffffff", fontWeight: 700 }}
                >
                  {resubmitting ? "Resubmitting..." : "Resubmit Plan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: CLINICAL REVIEW AUDIT TRAIL */}
      {/* ============================================================== */}
      {auditModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "560px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "var(--radius-lg)", maxHeight: "80vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <History size={20} color="var(--primary)" /> Clinical Review Audit Trail
              </h3>
              <button 
                onClick={() => setAuditModalOpen(false)}
                style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            {reviewLogs.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "1.5rem" }}>
                No review events recorded yet.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                {reviewLogs.map((log) => (
                  <div key={log.id} style={{
                    padding: "0.85rem 1rem",
                    borderRadius: "8px",
                    background: "var(--ns-surface-alt)",
                    border: "1px solid var(--ns-border)"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>
                        {log.reviewerName} ({log.reviewerRole})
                      </span>
                      <span style={{
                        fontSize: "0.72rem",
                        fontWeight: 800,
                        padding: "0.15rem 0.5rem",
                        borderRadius: "4px",
                        background: log.reviewStatus === "APPROVED" ? "#dcfce7" : log.reviewStatus === "REJECTED" ? "#fee2e2" : "#fef3c7",
                        color: log.reviewStatus === "APPROVED" ? "#15803d" : log.reviewStatus === "REJECTED" ? "#b91c1c" : "#92400e"
                      }}>
                        {log.reviewStatus}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
                      {log.createdAt ? new Date(log.createdAt).toLocaleString("en-IN") : ""} • Version {log.planVersion || 1}
                    </div>
                    {log.comments && (
                      <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-main)", lineHeight: 1.4, background: "var(--ns-surface)", padding: "0.5rem", borderRadius: "6px", border: "1px solid var(--ns-border-subtle)" }}>
                        "{log.comments}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
