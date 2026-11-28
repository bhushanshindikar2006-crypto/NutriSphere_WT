import {  useState, useEffect  } from "react";
import { formatDate } from "../../utils/dateUtils";
import api from "../../services/api";

export default function FoodLogs() {
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const fetchLogs = async () => {
    if (!selectedPatientId) {
      setLogs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get(`/food-logs/range?from=${new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10)}&to=${new Date().toISOString().slice(0, 10)}&patientUserId=${selectedPatientId}`);
      setLogs(res.data?.data?.content || res.data?.data || res.data || []);
    } catch (_err) {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
 
    if (selectedPatientId) fetchLogs();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatientId]);

  return (
    <div style={{ maxWidth: "1050px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>Patient Food Intake Logs</h2>
          <p className="text-muted">Review dietary submissions and real-time macronutrient breakdown.</p>
        </div>

        <select
          className="input-field"
          value={selectedPatientId}
          onChange={(e) => setSelectedPatientId(Number(e.target.value))}
          style={{ width: "220px" }}
        >
          {patients.map((p) => (
            <option key={p.id || p.patientUserId} value={p.id || p.patientUserId}>
              {p.patientName || `${p.firstName} ${p.lastName}`}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="loading-screen">Loading Food Journal...</div>
      ) : logs.length === 0 ? (
        <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
          No meal logs recorded for this patient.
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1rem" }}>
          {logs.map((log) => (
            <div
              key={log.id}
              className="glass-panel"
              style={{
                padding: "1.25rem 1.5rem",
                borderRadius: "var(--radius-lg)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                  <span className="badge badge-primary">{log.mealType}</span>
                  <h4 style={{ margin: 0, fontSize: "1.05rem" }}>{log.foodName}</h4>
                </div>
                <div style={{ display: "flex", gap: "1rem", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  <span>{formatDate(log.loggedAt || log.createdAt)}</span>
                  <span>•</span>
                  <span><strong>{Math.round(log.calories)}</strong> kcal</span>
                  <span>•</span>
                  <span>P: {log.protein}g</span>
                  <span>•</span>
                  <span>C: {log.carbs}g</span>
                  <span>•</span>
                  <span>F: {log.fat}g</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
