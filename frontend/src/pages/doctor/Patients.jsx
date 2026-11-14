import {  useState, useEffect  } from "react";
import { useNavigate } from "react-router-dom";
import { UserPlus, Search, ArrowRight, Utensils } from "lucide-react";
import PatientCard from "../../components/patient/PatientCard";
import api from "../../services/api";

export default function Patients() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await api.get("/doctors/patients");
        setPatients(res.data?.data || res.data || []);
      } catch (err) {
        console.error("Failed to fetch doctor patients", err);
        setPatients([]);
      } finally {
        setLoading(false);
      }
    };
    fetchPatients();
  }, []);

  const filtered = patients.filter((p) => {
    const name = (p.patientName || `${p.firstName || ""} ${p.lastName || ""}`).toLowerCase();
    const cond = (p.activeCondition || "").toLowerCase();
    return name.includes(search.toLowerCase()) || cond.includes(search.toLowerCase());
  });

  if (loading) return <div className="loading-screen">Loading Patient Census...</div>;

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>Patient Census & Clinical Care</h2>
          <p className="text-muted">Oversee diagnosed clinical conditions, laboratory findings, and dietitian referrals.</p>
        </div>
        <button
          onClick={() => navigate("/doctor/add-patient")}
          className="btn btn-primary"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
        >
          <UserPlus size={16} /> Enroll New Patient
        </button>
      </div>

      <div style={{ position: "relative", maxWidth: "450px" }}>
        <Search size={18} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
        <input
          type="text"
          className="input-field"
          placeholder="Search patient name, condition..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ paddingLeft: "2.5rem", width: "100%" }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)", borderRadius: "var(--radius-lg)" }}>
          <p style={{ margin: 0, fontSize: "1rem" }}>No patients found. Enroll a new clinical patient to begin supervision.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.25rem" }}>
          {filtered.map((patient) => (
            <div
              key={patient.patientUserId || patient.userId || patient.id}
              className="glass-panel"
              style={{
                padding: "1.25rem",
                borderRadius: "var(--radius-lg)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "1rem",
              }}
            >
              <div>
                <PatientCard patient={patient} />

                <div style={{ background: "rgba(255, 255, 255, 0.02)", padding: "0.75rem", borderRadius: "8px", marginTop: "0.75rem", fontSize: "0.8rem", display: "grid", gap: "0.25rem" }}>
                  <div>
                    <span className="text-muted">Dietitian: </span>
                    <strong>{patient.assignedDietitian || "None Assigned"}</strong>
                  </div>
                  <div>
                    <span className="text-muted">Status: </span>
                    <span style={{ fontWeight: 600, color: patient.status === "ACTION_REQUIRED" ? "#EF4444" : "#10B981" }}>
                      {patient.status || "STABLE"}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                <button
                  onClick={() => navigate(`/doctor/patients/${patient.patientUserId || patient.userId || patient.id}/diet-plan`)}
                  className="btn btn-primary"
                  style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.3rem", fontSize: "0.82rem" }}
                >
                  <Utensils size={14} /> Review Diet
                </button>
                <button
                  onClick={() => navigate(`/doctor/patients/${patient.patientUserId || patient.userId || patient.id}`)}
                  className="btn btn-outline"
                  style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.3rem", fontSize: "0.82rem" }}
                >
                  Medical Chart <ArrowRight size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
