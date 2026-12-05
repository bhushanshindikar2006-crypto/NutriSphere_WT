import Card from "../../common/Card";

export default function MedicalHistoryTab({ profile }) {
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
              {profile?.activityLevel?.replace(/_/g, " ") || "Lightly Active"}
            </div>
          </div>

          <div style={{ background: "var(--ns-surface-alt)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Health Goal</span>
            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--primary)", marginTop: "0.2rem" }}>
              {profile?.healthGoals || "General Wellness"}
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
    </div>
  );
}
