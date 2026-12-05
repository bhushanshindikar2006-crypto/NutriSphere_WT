import {
  Award,
  FileText
} from "lucide-react";
import Card from "../../common/Card";
import LoadingSkeleton from "../../common/LoadingSkeleton";
import EmptyState from "../../common/EmptyState";
export default function TeamConsultationsInstructionsTab({ filteredInstructions, formatTime, formatDate, activeTab, consultations, consultationsLoading, setSelectedConsultation, instructions, instructionsLoading, instructionAuthorFilter, setInstructionAuthorFilter }) {
  return (
    <>
      {/* ========================================================================= */}
      {/* TAB 4: CONSULTATION HISTORY */}
      {/* ========================================================================= */}
      {activeTab === "consultations" && (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)" }}>
              Clinical Consultation History
            </h3>
            <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Past medical examinations, diagnoses, dietary directives, and prescriptions recorded by your physicians.
            </p>
          </div>

          {consultationsLoading ? (
            <LoadingSkeleton count={3} />
          ) : consultations.length > 0 ? (
            <div style={{ display: "grid", gap: "1rem" }}>
              {consultations.map((c) => (
                <Card key={c.id} style={{ padding: "1.25rem 1.4rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", borderRadius: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <h4 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)" }}>
                          {c.physicianName || "Attending Physician"}
                        </h4>
                        <span style={{ fontSize: "0.72rem", background: "rgba(2, 132, 199, 0.1)", color: "var(--primary)", padding: "0.15rem 0.5rem", borderRadius: "9999px", fontWeight: 700 }}>
                          Doctor
                        </span>
                      </div>
                      <div style={{ fontSize: "0.82rem", color: "var(--primary, #0284c7)", fontWeight: 700, marginTop: "0.2rem" }}>
                        Diagnosis: {c.diagnosis || "Comprehensive Clinical Review"} {c.icdCode ? `(${c.icdCode})` : ""}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                        Chief Complaint: <strong style={{ color: "var(--text-main)" }}>{c.chiefComplaint || "General wellness review"}</strong>
                      </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.35rem" }}>
                      <span style={{ fontSize: "0.74rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "9999px", color: c.status === "COMPLETED" ? "#059669" : "#b45309", background: c.status === "COMPLETED" ? "rgba(16, 185, 129, 0.1)" : "rgba(245, 158, 11, 0.1)" }}>
                        {c.status || "COMPLETED"}
                      </span>
                      <span style={{ fontSize: "0.8rem", color: "var(--text-main)", fontWeight: 600 }}>
                        {formatDate(c.consultationDate)} at {formatTime(c.consultationDate)}
                      </span>
                    </div>
                  </div>

                  {/* Highlights Summary Box */}
                  <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "8px", padding: "0.75rem 0.95rem", marginTop: "0.85rem", fontSize: "0.8rem", color: "var(--ns-text-secondary)", lineHeight: 1.45 }}>
                    {c.clinicalNotes ? (
                      <div><strong>Clinical Summary:</strong> {c.clinicalNotes}</div>
                    ) : (
                      <div style={{ fontStyle: "italic", color: "var(--text-muted)" }}>Routine diagnostic review completed.</div>
                    )}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.85rem", paddingTop: "0.65rem", borderTop: "1px solid var(--ns-border-subtle)" }}>
                    <div style={{ display: "flex", gap: "0.6rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {c.prescribedMedicines && <span>💊 Medicines Prescribed</span>}
                      {c.dietaryDirectives && <span>🥗 Dietary Directive</span>}
                      {c.vitalSigns && <span>❤️ Vitals Logged</span>}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedConsultation(c)}
                      className="btn btn-outline"
                      style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.78rem", padding: "0.35rem 0.75rem" }}
                    >
                      <FileText size={13} /> View Full Record
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<FileText size={36} color="var(--primary)" />}
              title="No Consultation Records"
              description="Consultations recorded by your doctor or dietitian will appear here with full notes and prescriptions."
            />
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: CLINICAL INSTRUCTIONS & NOTES */}
      {/* ========================================================================= */}
      {activeTab === "instructions" && (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)" }}>
                Clinical Instructions & Directives
              </h3>
              <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Authoritative instructions, dietary precautions, and clinical recommendations authored by your doctor or dietitian.
              </p>
            </div>

            <div style={{ display: "inline-flex", background: "var(--ns-bg-subtle)", padding: "0.2rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
              {[
                { id: "ALL", label: "All Directives" },
                { id: "DOCTOR", label: "From Doctor" },
                { id: "DIETITIAN", label: "From Dietitian" }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setInstructionAuthorFilter(f.id)}
                  style={{
                    background: instructionAuthorFilter === f.id ? "#ffffff" : "transparent",
                    color: instructionAuthorFilter === f.id ? "var(--primary, #0284c7)" : "var(--text-muted)",
                    fontWeight: instructionAuthorFilter === f.id ? 700 : 500,
                    border: "none",
                    borderRadius: "6px",
                    padding: "0.35rem 0.65rem",
                    fontSize: "0.78rem",
                    cursor: "pointer"
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {instructionsLoading ? (
            <LoadingSkeleton count={3} />
          ) : filteredInstructions.length > 0 ? (
            <div style={{ display: "grid", gap: "1rem" }}>
              {filteredInstructions.map((inst) => {
                const isDoc = inst.authorRole === "DOCTOR";
                return (
                  <Card key={inst.id} style={{ padding: "1.3rem 1.5rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", borderRadius: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                          <span
                            style={{
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              padding: "0.15rem 0.5rem",
                              borderRadius: "9999px",
                              background: isDoc ? "rgba(2, 132, 199, 0.1)" : "rgba(16, 185, 129, 0.1)",
                              color: isDoc ? "var(--primary, #0284c7)" : "#059669"
                            }}
                          >
                            {isDoc ? "Doctor Instruction" : "Dietitian Instruction"}
                          </span>
                          <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600 }}>
                            By {inst.authorName}
                          </span>
                        </div>
                        <h4 style={{ margin: "0.35rem 0 0 0", fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)" }}>
                          {inst.title}
                        </h4>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span
                          style={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            padding: "0.15rem 0.5rem",
                            borderRadius: "6px",
                            background: inst.priority === "HIGH" ? "rgba(239, 68, 68, 0.1)" : "#f1f5f9",
                            color: inst.priority === "HIGH" ? "#dc2626" : "var(--text-muted)"
                          }}
                        >
                          {inst.priority} Priority
                        </span>
                        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                          {formatDate(inst.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", padding: "0.85rem 1rem", borderRadius: "8px", fontSize: "0.84rem", color: "var(--text-main)", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                      {inst.instructionDetails}
                    </div>

                    {inst.relatedContext && (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.75rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                        <span>Related Context: <strong>{inst.relatedContext}</strong></span>
                        <span style={{ fontStyle: "italic" }}>Read-only clinical directive</span>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Award size={36} color="var(--primary)" />}
              title="No Clinical Instructions"
              description="Directives added during daily diet reviews or clinical consultations will be indexed here."
            />
          )}
        </div>
      )}

    </>
  );
}
