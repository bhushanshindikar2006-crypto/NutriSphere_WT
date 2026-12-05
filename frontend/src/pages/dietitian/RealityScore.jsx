import {  useState, useEffect  } from "react";
import RealityScoreGauge from "../../components/intelligence/RealityScoreGauge";
import RealityScoreBreakdown from "../../components/intelligence/RealityScoreBreakdown";
import { RefreshCw } from "lucide-react";
import api from "../../services/api";

export default function RealityScore() {
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [scoreData, setScoreData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCohort = async () => {
      try {
        const res = await api.get("/dietitians/patients");
        const list = res.data?.data || res.data || [];
        setPatients(list);
        if (list.length > 0) {
          setSelectedPatientId(list[0].patientUserId || list[0].userId || list[0].id || null);
        } else {
          setLoading(false);
        }
      } catch (_err) {
        setPatients([]);
        setError("Unable to load assigned patients.");
        setLoading(false);
      }
    };
    fetchCohort();
  }, []);

  const fetchScore = async () => {
    if (!selectedPatientId) {
      setScoreData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get(`/reality-score/latest?patientUserId=${selectedPatientId}`);
      setScoreData(res.data?.data || res.data);
    } catch (_err) {
      setScoreData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
 
    if (selectedPatientId) fetchScore();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatientId]);

  const handleRecalculate = async () => {
    if (!selectedPatientId) return;
    setRecalculating(true);
    setError("");
    try {
      await api.post(`/reality-score/calculate?patientUserId=${selectedPatientId}`);
      await fetchScore();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to recalculate Reality Score.");
    } finally {
      setRecalculating(false);
    }
  };

  return (
    <div style={{ maxWidth: "1050px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>AI Reality Score Engine</h2>
          <p className="text-muted">
            Multi-dimensional algorithmic feasibility scoring predicting real-world diet adherence.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <select
            className="input-field"
            value={selectedPatientId || ""}
            onChange={(e) => setSelectedPatientId(e.target.value ? Number(e.target.value) : null)}
          >
            {patients.length === 0 && <option value="">No assigned patients</option>}
            {patients.map((p) => {
              const pid = p.patientUserId || p.userId || p.id;
              return (
                <option key={pid} value={pid}>
                  {p.patientName || `${p.firstName || ""} ${p.lastName || ""}`.trim() || `Patient #${pid}`}
                </option>
              );
            })}
          </select>

          <button
            onClick={handleRecalculate}
            className="btn btn-primary"
            disabled={recalculating || !selectedPatientId}
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <RefreshCw size={16} className={recalculating ? "spin" : ""} />
            {recalculating ? "Evaluating..." : "Recalculate Score"}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "8px", fontSize: "0.875rem" }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-screen">Evaluating Adherence Feasibility Dimensions...</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          <RealityScoreGauge
            score={scoreData?.overallScore || 0}
            interpretation={scoreData?.interpretation}
            dimensionScores={scoreData?.dimensionScores || {}}
          />

          <RealityScoreBreakdown
            score={scoreData?.overallScore || 0}
            breakdown={scoreData?.dimensionScores || {}}
          />
        </div>
      )}
    </div>
  );
}
