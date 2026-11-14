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

  useEffect(() => {
    const fetchCohort = async () => {
      try {
        const res = await api.get("/dietitians/patients");
        const list = res.data?.data || res.data || [];
        setPatients(list);
        if (list.length > 0) setSelectedPatientId(list[0].id || list[0].patientUserId || null);
      } catch (_err) {
        setPatients([]);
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
      const res = await api.get(`/intelligence/reality-score?patientId=${selectedPatientId}`);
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
    setRecalculating(true);
    try {
      await api.post(`/intelligence/reality-score/calculate?patientId=${selectedPatientId}`);
      await fetchScore();
    } catch (_err) {
      await fetchScore();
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
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(Number(e.target.value))}
          >
            {patients.map((p) => (
              <option key={p.id || p.patientUserId} value={p.id || p.patientUserId}>
                {p.patientName || `${p.firstName} ${p.lastName}`}
              </option>
            ))}
          </select>

          <button
            onClick={handleRecalculate}
            className="btn btn-primary"
            disabled={recalculating}
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <RefreshCw size={16} className={recalculating ? "spin" : ""} />
            {recalculating ? "Evaluating..." : "Recalculate Score"}
          </button>
        </div>
      </div>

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
