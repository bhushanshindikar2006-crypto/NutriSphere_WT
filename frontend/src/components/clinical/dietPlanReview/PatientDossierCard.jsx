import { User } from "lucide-react";
import Card from "../../common/Card";

export default function PatientDossierCard({ patient, effectivePatientId, conditions, patientAllergens, labReports }) {
  return (
    <Card style={{ padding: "1.25rem 1.5rem", background: "var(--ns-surface)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#e0f2fe", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <User size={24} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 800, color: "var(--text-main)" }}>
                {patient?.fullName || `${patient?.firstName || ""} ${patient?.lastName || ""}`.trim() || `Patient #${effectivePatientId}`}
              </h3>
              <span className="badge" style={{ background: "var(--ns-bg-subtle)", color: "var(--ns-text-muted)", fontSize: "0.75rem" }}>
                ID #{effectivePatientId}
              </span>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "0.2rem", flexWrap: "wrap" }}>
              <span>{patient?.age ? `${patient.age} yrs` : "Age: N/A"} • {patient?.gender || "Gender: N/A"}</span>
              <span>•</span>
              <span>Weight: {patient?.weightKg ? `${patient.weightKg} kg` : "N/A"}</span>
              <span>•</span>
              <span>Blood: {patient?.bloodGroup || patient?.bloodType || "N/A"}</span>
              <span>•</span>
              <span>Doctor: <strong>{patient?.assignedDoctor || "Assigned"}</strong></span>
              <span>•</span>
              <span>Dietitian: <strong>{patient?.assignedDietitian || "Assigned"}</strong></span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", maxWidth: "450px" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
            Clinical Conditions ({conditions.length})
          </div>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {conditions.length === 0 ? (
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>None diagnosed</span>
            ) : (
              conditions.map((c) => (
                <span
                  key={c.id}
                  style={{
                    background: "#fef3c7",
                    color: "#92400e",
                    border: "1px solid #fde68a",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "6px",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                  }}
                >
                  {c.conditionName} {c.icdCode ? `(${c.icdCode})` : ""}
                </span>
              ))
            )}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
            Food Allergies ({patientAllergens.length})
          </div>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {patientAllergens.length === 0 ? (
              <span style={{ fontSize: "0.8rem", color: "#10b981", fontWeight: 600 }}>No known allergies</span>
            ) : (
              patientAllergens.map((al, idx) => (
                <span
                  key={idx}
                  style={{
                    background: "#fee2e2",
                    color: "#991b1b",
                    border: "1px solid #fecaca",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "6px",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    textTransform: "capitalize",
                  }}
                >
                  {al}
                </span>
              ))
            )}
          </div>
        </div>

        {labReports.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
              Laboratory Reports ({labReports.length})
            </div>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {labReports.slice(0, 3).map((r, rIdx) => (
                <span
                  key={r.id || rIdx}
                  style={{
                    background: "#f0fdf4",
                    color: "#166534",
                    border: "1px solid #bbf7d0",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "6px",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                  }}
                >
                  {r.testName || "CMP Panel"}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
