import Card from "../../common/Card";
import EmptyState from "../../common/EmptyState";

export default function MedicalHistoryTab({ profile, medicalHistory = [] }) {
  const activeHistory = Array.isArray(medicalHistory) ? medicalHistory.filter((h) => h.active !== false) : [];
  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <Card style={{ padding: "1.5rem", background: "var(--ns-surface)" }}>
        <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "1rem" }}>
          Clinical Profile & Chronic History
        </h3>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
          <div style={{ background: "var(--ns-surface-alt)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Height / Weight</span>
            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)", marginTop: "0.2rem" }}>
              {profile?.heightCm || "—"} cm / {profile?.weightKg || "—"} kg
            </div>
          </div>

          <div style={{ background: "var(--ns-surface-alt)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Physical Activity</span>
            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)", marginTop: "0.2rem" }}>
              {profile?.activityLevel ? profile.activityLevel.replace(/_/g, " ") : "Not specified"}
            </div>
          </div>

          <div style={{ background: "var(--ns-surface-alt)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Health Goal</span>
            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--primary)", marginTop: "0.2rem" }}>
              {profile?.healthGoals || "Not specified"}
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "0.3rem" }}>
              Current Medications & Dosages
            </label>
            <div style={{ background: "var(--ns-surface-alt)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)", fontSize: "0.88rem", color: "var(--ns-text-secondary)" }}>
              {profile?.currentMedications || "No active prescription medications recorded."}
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "0.3rem" }}>
              Medical History Notes & Past Surgeries
            </label>
            <div style={{ background: "var(--ns-surface-alt)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)", fontSize: "0.88rem", color: "var(--ns-text-secondary)" }}>
              {profile?.medicalHistoryNotes || "No past surgical procedures or hospitalizations on file."}
            </div>
          </div>
        </div>
      </Card>

      <Card style={{ padding: "1.5rem", background: "var(--ns-surface)" }}>
        <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "1rem" }}>
          Recorded Clinical Diagnoses &amp; Longitudinal History
        </h3>
        {activeHistory.length === 0 ? (
          <EmptyState
            title="No Recorded Medical History Entries"
            description="Verified doctor diagnoses, ongoing treatments, and hereditary risk entries will appear here once added."
          />
        ) : (
          <div style={{ display: "grid", gap: "0.9rem" }}>
            {activeHistory.map((item) => (
              <div
                key={item.id}
                style={{
                  background: "var(--ns-surface-alt)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "10px",
                  padding: "1rem",
                  display: "grid",
                  gap: "0.45rem"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                  <strong style={{ fontSize: "1rem", color: "var(--text-main)" }}>{item.conditionName}</strong>
                  <div style={{ display: "flex", gap: "0.45rem", alignItems: "center" }}>
                    {item.severity && (
                      <span className="ns-chip ns-chip-warning">{item.severity}</span>
                    )}
                    {item.status && (
                      <span className="ns-chip ns-chip-info">{item.status}</span>
                    )}
                    {item.diagnosisDate && (
                      <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Diagnosed: {item.diagnosisDate}</span>
                    )}
                  </div>
                </div>
                {item.description && (
                  <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--ns-text-secondary)" }}>{item.description}</p>
                )}
                <div style={{ display: "grid", gap: "0.25rem", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  {item.medications && <div><strong>Medications:</strong> {item.medications}</div>}
                  {item.ongoingTreatments && <div><strong>Ongoing Treatments:</strong> {item.ongoingTreatments}</div>}
                  {item.pastSurgeries && <div><strong>Past Surgeries:</strong> {item.pastSurgeries}</div>}
                  {item.hereditaryRiskFactors && <div><strong>Hereditary Risk Factors:</strong> {item.hereditaryRiskFactors}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
