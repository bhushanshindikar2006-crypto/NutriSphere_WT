import { 
  Dna, 
  CheckCircle2,
  X
} from "lucide-react";


export default function HistoryRecordModal({ handleSubmitHistory, showHistoryModal, setShowHistoryModal, editingHistoryId, historyForm, setHistoryForm }) {
  return (
    <>
      {/* ============================================================ */}
      {/* MODAL: ADD / EDIT MEDICAL HISTORY RECORD                      */}
      {/* ============================================================ */}
      {showHistoryModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.65)",
          backdropFilter: "blur(6px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{
            maxWidth: "640px",
            width: "100%",
            maxHeight: "90vh",
            overflowY: "auto",
            padding: "2rem",
            borderRadius: "16px",
            background: "var(--ns-surface)",
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <div style={{ background: "#f0f9ff", padding: "0.5rem", borderRadius: "8px", color: "#0284c7" }}>
                  <Dna size={20} />
                </div>
                <h3 style={{ margin: 0, fontSize: "1.25rem", color: "var(--ns-text)", fontWeight: 800 }}>
                  {editingHistoryId ? "Edit Medical & Hereditary Record" : "Add Medical & Hereditary Record"}
                </h3>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ns-text-muted)" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitHistory} style={{ display: "grid", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Clinical Condition / Diagnosis Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Type 2 Diabetes, Hypertension, Hypothyroidism"
                  value={historyForm.conditionName}
                  onChange={(e) => setHistoryForm({ ...historyForm, conditionName: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.85rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.9rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Diagnosis Date
                </label>
                <input
                  type="date"
                  value={historyForm.diagnosisDate}
                  onChange={(e) => setHistoryForm({ ...historyForm, diagnosisDate: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Severity
                </label>
                <select
                  value={historyForm.severity}
                  onChange={(e) => setHistoryForm({ ...historyForm, severity: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                >
                  <option value="MILD">Mild</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="SEVERE">Severe</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Status
                </label>
                <select
                  value={historyForm.status}
                  onChange={(e) => setHistoryForm({ ...historyForm, status: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="CHRONIC">Chronic</option>
                  <option value="IN_REMISSION">In Remission</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Relevant Symptoms Experienced
                </label>
                <input
                  type="text"
                  placeholder="e.g. Fatigue, increased thirst, joint stiffness"
                  value={historyForm.relevantSymptoms}
                  onChange={(e) => setHistoryForm({ ...historyForm, relevantSymptoms: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Medications & Dosages
                </label>
                <input
                  type="text"
                  placeholder="e.g. Metformin 500mg BID"
                  value={historyForm.medications}
                  onChange={(e) => setHistoryForm({ ...historyForm, medications: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Ongoing Treatments / Therapy
                </label>
                <input
                  type="text"
                  placeholder="e.g. Physiotherapy, Insulin therapy"
                  value={historyForm.ongoingTreatments}
                  onChange={(e) => setHistoryForm({ ...historyForm, ongoingTreatments: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Past Surgeries & Procedures
                </label>
                <input
                  type="text"
                  placeholder="e.g. Appendectomy (2020), Knee Arthroscopy (2023)"
                  value={historyForm.pastSurgeries}
                  onChange={(e) => setHistoryForm({ ...historyForm, pastSurgeries: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Family Members Affected
                </label>
                <input
                  type="text"
                  placeholder="e.g. Father, Maternal Grandmother"
                  value={historyForm.familyMembersAffected}
                  onChange={(e) => setHistoryForm({ ...historyForm, familyMembersAffected: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Hereditary Risk Factors
                </label>
                <input
                  type="text"
                  placeholder="e.g. Early onset CAD, Genetic Diabetes"
                  value={historyForm.hereditaryRiskFactors}
                  onChange={(e) => setHistoryForm({ ...historyForm, hereditaryRiskFactors: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(false)}
                  style={{
                    background: "var(--ns-bg-subtle)",
                    border: "none",
                    padding: "0.65rem 1.2rem",
                    borderRadius: "10px",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    color: "var(--ns-text-muted)",
                    cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "0.65rem 1.4rem",
                    borderRadius: "10px",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem"
                  }}
                >
                  <CheckCircle2 size={16} />
                  {editingHistoryId ? "Update Record" : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
