import {  useState, useEffect  } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, User, Sparkles, Plus, Utensils } from "lucide-react";
import RealityScoreGauge from "../../components/intelligence/RealityScoreGauge";
import BarrierAnalysisCard from "../../components/intelligence/BarrierAnalysisCard";
import DigitalTwinSummary from "../../components/intelligence/DigitalTwinSummary";
import api from "../../services/api";

export default function PatientProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [twin, setTwin] = useState(null);
  const [barriers, setBarriers] = useState([]);
  const [reality, setReality] = useState(null);
  const [activePlan, setActivePlan] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatientData = async () => {
      try {
        const res = await api.get(`/dietitians/patients/${id}`);
        const pat = res.data?.data || res.data;
        setPatient(pat);
        if (pat?.activePlan) setActivePlan(pat.activePlan);
      } catch (err) {
        console.error("Failed to fetch dietitian patient dossier", err);
      }

      try {
        const planRes = await api.get(`/nutrition/diet-plans/active?patientUserId=${id}`);
        const plan = planRes.data?.data || planRes.data;
        if (plan) setActivePlan(plan);
      } catch (_e) {
        // leave patient.activePlan if present
      }

      try {
        const twinRes = await api.get(`/digital-twin/patient/${id}`);
        setTwin(twinRes.data?.data || twinRes.data);
      } catch (_e) {
        setTwin(null);
      }

      try {
        const rsRes = await api.get(`/reality-score/latest?patientUserId=${id}`);
        setReality(rsRes.data?.data || rsRes.data || null);
      } catch (_e) {
        setReality(null);
      }

      try {
        const barrierRes = await api.get(`/adherence/barriers?patientUserId=${id}`);
        setBarriers(barrierRes.data?.data || barrierRes.data || []);
      } catch (_e) {
        setBarriers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchPatientData();
  }, [id]);

  if (loading) return <div className="loading-screen">Loading Patient Dossier...</div>;
  if (!patient) return <div className="glass-panel" style={{ padding: "2rem" }}>Patient not found.</div>;

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <button
        onClick={() => navigate("/dietitian/patients")}
        className="btn btn-outline"
        style={{ width: "fit-content", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
      >
        <ArrowLeft size={16} /> Back to Patient Roster
      </button>

      {/* Header Banner */}
      <div className="glass-panel" style={{ padding: "1.75rem", borderRadius: "var(--radius-lg)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "var(--primary-light)", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <User size={28} />
          </div>
          <div>
            <h2 style={{ margin: 0 }}>
              {patient.fullName || `${patient.firstName || ""} ${patient.lastName || ""}`.trim() || `Patient #${patient.userId || patient.id}`}
            </h2>
            <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.25rem", flexWrap: "wrap" }}>
              <span>{patient.age ? `${patient.age} yrs` : "Age: N/A"} • {patient.gender || "Gender: N/A"}</span>
              <span>•</span>
              <span>Weight: {patient.weightKg ? `${patient.weightKg} kg` : "N/A"} {patient.targetWeightKg ? `(Target: ${patient.targetWeightKg} kg)` : ""}</span>
              <span>•</span>
              <span>Height: {patient.heightCm ? `${patient.heightCm} cm` : "N/A"}</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <button
            onClick={() => navigate(`/dietitian/patients/${patient.userId || patient.id}/diet-plan`)}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", borderColor: "var(--primary)", color: "var(--primary)" }}
          >
            <Utensils size={16} /> Review Diet Plan
          </button>
          <button
            onClick={() => navigate(`/dietitian/create-plan?patientId=${patient.userId || patient.id}`)}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <Plus size={16} /> Prescribe Diet Plan
          </button>
          <button
            onClick={() => navigate(`/dietitian/adaptive-engine?patientId=${patient.userId || patient.id}`)}
            className="btn btn-primary"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <Sparkles size={16} /> Run Adaptive Engine
          </button>
        </div>
      </div>

      {/* Twin & Score Grids */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        <DigitalTwinSummary twinData={twin} />
        {reality ? (
          <RealityScoreGauge
            score={reality.overallScore ?? 0}
            interpretation={reality.interpretation || ""}
            dimensionScores={reality.dimensionScores || {}}
          />
        ) : (
          <div className="glass-panel" style={{ padding: "1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
            No Reality Score has been calculated for this patient yet.
          </div>
        )}
      </div>

      {/* Active Diet Plan & Barriers */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)" }}>
          <h4 style={{ margin: "0 0 1rem 0" }}>Current Active Diet Plan</h4>
          {(activePlan || patient.activePlan) ? (() => {
            const planObj = activePlan || patient.activePlan;
            return (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "1.1rem" }}>{planObj.title || planObj.name || `Plan #${planObj.id}`}</h3>
                    <span className="text-muted" style={{ fontSize: "0.8rem" }}>
                      Daily Target: {planObj.targetCalories ?? planObj.dailyCalories ?? "—"} kcal
                    </span>
                  </div>
                  <span className="badge badge-success">{planObj.status}</span>
                </div>
                <button
                  onClick={() => navigate(`/dietitian/plans/${planObj.id}`)}
                  className="btn btn-sm btn-outline"
                  style={{ marginTop: "1rem" }}
                >
                  Inspect Plan Details
                </button>
              </div>
            );
          })() : (
            <p className="text-muted">No active diet plan assigned yet.</p>
          )}
        </div>

        <BarrierAnalysisCard
          barriers={barriers}
          barrierCounts={barriers.reduce((acc, b) => {
            const key = b.barrierType || b.type || "OTHER";
            acc[key] = (acc[key] || 0) + 1;
            return acc;
          }, {})}
        />
      </div>
    </div>
  );
}
