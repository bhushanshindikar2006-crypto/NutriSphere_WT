import { 
  Edit3, 
  HeartPulse, 
  Stethoscope, 
  Calendar, 
  Pill, 
  Dna,
  Plus,
  Trash2,
  Users
} from "lucide-react";


export default function ProfileMedicalHistoryTab({ activeTab, handleOpenCreateHistory, handleOpenEditHistory, handleDeleteHistory, profileData, medicalHistory }) {
  return (
    <>
      {/* ============================================================ */}
      {/* TAB 2: MEDICAL & FAMILY HISTORY (SINGLE COLUMN)              */}
      {/* ============================================================ */}
      {activeTab === "medical-history" && (
        <div style={{ maxWidth: "800px", margin: "0 auto", width: "100%", display: "flex", flexDirection: "column", gap: "1.75rem" }}>
          {/* Clinical Profile Summary Cards - Single Column Stack */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            {/* Card A: Active Conditions & Symptoms */}
            <div className="glass-panel" style={{
              background: "var(--ns-surface)",
              border: "1px solid var(--ns-border)",
              borderRadius: "16px",
              padding: "1.75rem",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1rem" }}>
                <Stethoscope size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "var(--ns-text)" }}>
                  Active Clinical Conditions
                </h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                  <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>
                    Diagnosed Conditions
                  </span>
                  <p style={{ margin: 0, fontSize: "0.95rem", color: "var(--ns-text)", fontWeight: 600 }}>
                    {profileData?.diagnosedConditions || profileData?.activeCondition || "No clinical conditions reported"}
                  </p>
                </div>
                <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                  <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>
                    Current Symptoms
                  </span>
                  <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--ns-text-secondary)" }}>
                    {profileData?.currentSymptoms || "No acute symptoms reported"}
                  </p>
                </div>
              </div>
            </div>

            {/* Card B: Hereditary & Family Medical History */}
            <div className="glass-panel" style={{
              background: "var(--ns-surface)",
              border: "1px solid var(--ns-border)",
              borderRadius: "16px",
              padding: "1.75rem",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1rem" }}>
                <Dna size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "var(--ns-text)" }}>
                  Hereditary & Family Genetics
                </h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                  <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>
                    Family Hereditary Background
                  </span>
                  <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--ns-text-secondary)" }}>
                    {profileData?.familyMedicalHistory || "No hereditary risk factors recorded"}
                  </p>
                </div>
                <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                  <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>
                    Previous Surgeries & Procedures
                  </span>
                  <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--ns-text-secondary)" }}>
                    {profileData?.previousSurgeries || "None reported"}
                  </p>
                </div>
              </div>
            </div>

            {/* Card C: Medications & Supplements */}
            <div className="glass-panel" style={{
              background: "var(--ns-surface)",
              border: "1px solid var(--ns-border)",
              borderRadius: "16px",
              padding: "1.75rem",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1rem" }}>
                <Pill size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "var(--ns-text)" }}>
                  Medications & Vitamins
                </h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                  <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>
                    Active Prescriptions
                  </span>
                  <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--ns-text-secondary)", fontWeight: 500 }}>
                    {profileData?.currentMedications || "No prescription medications active"}
                  </p>
                </div>
                <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                  <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>
                    Vitamins & Supplements Taken
                  </span>
                  <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--ns-text-secondary)", fontWeight: 500 }}>
                    {profileData?.vitaminsSupplements || "None reported"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Medical History Log Table / Cards */}
          <div className="glass-panel" style={{
            background: "var(--ns-surface)",
            border: "1px solid var(--ns-border)",
            borderRadius: "16px",
            padding: "1.75rem",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1rem",
              marginBottom: "1.5rem",
              borderBottom: "1px solid var(--ns-border-subtle)",
              paddingBottom: "1rem"
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 800, color: "var(--ns-text)" }}>
                  Detailed Medical & Hereditary History Records
                </h3>
                <p className="text-muted" style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem" }}>
                  Logged diagnoses, severities, treatments, and family lineage tracking.
                </p>
              </div>
              <button
                onClick={handleOpenCreateHistory}
                style={{
                  background: "#0284c7",
                  color: "#ffffff",
                  border: "none",
                  padding: "0.6rem 1.15rem",
                  borderRadius: "10px",
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem"
                }}
              >
                <Plus size={16} /> Add Medical & Family Record
              </button>
            </div>

            {medicalHistory.length === 0 ? (
              <div style={{
                textAlign: "center",
                padding: "3rem 1.5rem",
                background: "var(--ns-surface-alt)",
                borderRadius: "12px",
                border: "1px dashed #cbd5e1"
              }}>
                <HeartPulse size={44} color="#94a3b8" style={{ margin: "0 auto 0.75rem auto" }} />
                <div style={{ fontWeight: 700, color: "var(--ns-text-secondary)", fontSize: "1.05rem" }}>No Medical History Records Added</div>
                <p className="text-muted" style={{ margin: "0.35rem 0 1.25rem 0", fontSize: "0.85rem" }}>
                  Add past or current medical conditions, surgeries, or family risk factors to give your clinical care team a complete picture.
                </p>
                <button
                  onClick={handleOpenCreateHistory}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "0.6rem 1.2rem",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                    cursor: "pointer"
                  }}
                >
                  <Plus size={16} /> Add First Medical Record
                </button>
              </div>
            ) : (
              <div style={{ display: "grid", gap: "1.25rem" }}>
                {medicalHistory.map((item) => {
                  const isSevere = item.severity === "SEVERE" || item.severity === "CRITICAL";
                  return (
                    <div
                      key={item.id}
                      style={{
                        background: "var(--ns-surface-alt)",
                        border: isSevere ? "1.5px solid #fecaca" : "1px solid var(--ns-border)",
                        borderRadius: "12px",
                        padding: "1.4rem",
                        display: "grid",
                        gap: "1rem"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                            <h4 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "var(--ns-text)" }}>
                              {item.conditionName}
                            </h4>
                            <span style={{
                              background: isSevere ? "#fef2f2" : "#fffbeb",
                              color: isSevere ? "#dc2626" : "#d97706",
                              border: isSevere ? "1px solid #fecaca" : "1px solid #fde68a",
                              padding: "0.2rem 0.65rem",
                              borderRadius: "9999px",
                              fontSize: "0.75rem",
                              fontWeight: 700
                            }}>
                              Severity: {item.severity || "MODERATE"}
                            </span>
                            <span style={{
                              background: "#f0fdf4",
                              color: "#16a34a",
                              border: "1px solid #bbf7d0",
                              padding: "0.2rem 0.65rem",
                              borderRadius: "9999px",
                              fontSize: "0.75rem",
                              fontWeight: 700
                            }}>
                              Status: {item.status || "ACTIVE"}
                            </span>
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "var(--ns-text-muted)", marginTop: "0.35rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                            <Calendar size={14} /> Diagnosed: {item.diagnosisDate || "--"}
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          <button
                            onClick={() => handleOpenEditHistory(item)}
                            style={{
                              background: "var(--ns-surface)",
                              border: "1px solid var(--ns-border)",
                              color: "var(--ns-text-secondary)",
                              padding: "0.4rem 0.75rem",
                              borderRadius: "8px",
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.3rem"
                            }}
                          >
                            <Edit3 size={14} /> Edit
                          </button>
                          <button
                            onClick={() => handleDeleteHistory(item.id)}
                            style={{
                              background: "#fef2f2",
                              border: "1px solid #fecaca",
                              color: "#dc2626",
                              padding: "0.4rem 0.75rem",
                              borderRadius: "8px",
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              cursor: "pointer"
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Detail Grids */}
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "0.85rem" }}>
                        <div style={{ background: "var(--ns-surface)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--ns-border)" }}>
                          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#d97706", marginBottom: "0.2rem" }}>
                            🩺 Relevant Symptoms:
                          </div>
                          <div style={{ fontSize: "0.85rem", color: "var(--ns-text-secondary)" }}>
                            {item.relevantSymptoms || "None specified"}
                          </div>
                        </div>

                        <div style={{ background: "var(--ns-surface)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--ns-border)" }}>
                          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0284c7", marginBottom: "0.2rem" }}>
                            💊 Medications & Dosages:
                          </div>
                          <div style={{ fontSize: "0.85rem", color: "var(--ns-text-secondary)" }}>
                            {item.medications || "No active medications"}
                          </div>
                        </div>

                        <div style={{ background: "var(--ns-surface)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--ns-border)" }}>
                          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#059669", marginBottom: "0.2rem" }}>
                            🏥 Ongoing Treatments:
                          </div>
                          <div style={{ fontSize: "0.85rem", color: "var(--ns-text-secondary)" }}>
                            {item.ongoingTreatments || "None"}
                          </div>
                        </div>

                        <div style={{ background: "var(--ns-surface)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--ns-border)" }}>
                          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#7c3aed", marginBottom: "0.2rem" }}>
                            🔪 Past Surgeries:
                          </div>
                          <div style={{ fontSize: "0.85rem", color: "var(--ns-text-secondary)" }}>
                            {item.pastSurgeries || "None"}
                          </div>
                        </div>
                      </div>

                      {/* Family Lineage if present */}
                      {(item.familyMembersAffected || item.hereditaryRiskFactors || item.familyHistoryDetails) && (
                        <div style={{ background: "#f0f9ff", border: "1px dashed rgba(2, 132, 199, 0.3)", padding: "0.85rem", borderRadius: "8px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#0284c7", fontWeight: 700, fontSize: "0.82rem", marginBottom: "0.3rem" }}>
                            <Users size={14} /> Family Hereditary Context:
                          </div>
                          <div style={{ fontSize: "0.82rem", color: "var(--ns-text-secondary)", display: "grid", gap: "0.2rem" }}>
                            {item.familyMembersAffected && <span>• <strong>Affected Members:</strong> {item.familyMembersAffected}</span>}
                            {item.hereditaryRiskFactors && <span>• <strong>Genetic Risk Factors:</strong> {item.hereditaryRiskFactors}</span>}
                            {item.familyHistoryDetails && <span>• <strong>Notes:</strong> {item.familyHistoryDetails}</span>}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

    </>
  );
}
