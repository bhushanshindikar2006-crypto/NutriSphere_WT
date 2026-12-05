import { useState, useEffect } from "react";
import MedicalHistoryCard from "../../components/medical/MedicalHistoryCard";
import api from "../../services/api";

export default function MedicalHistory() {
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [historyItems, setHistoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCohort = async () => {
      try {
        const res = await api.get("/doctors/patients");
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

  const fetchHistory = async () => {
    if (!selectedPatientId) {
      setHistoryItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/medical/history/patient/${selectedPatientId}`);
      setHistoryItems(res.data?.data || res.data || []);
    } catch (err) {
      setHistoryItems([]);
      setError(err.response?.data?.message || "Unable to load patient medical history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
 
    if (selectedPatientId) fetchHistory();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatientId]);

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>Patient Medical History Timeline</h2>
          <p className="text-muted">Longitudinal medical background, family history, and past interventions.</p>
        </div>

        <select
          className="input-field"
          value={selectedPatientId || ""}
          onChange={(e) => setSelectedPatientId(e.target.value ? Number(e.target.value) : null)}
          style={{ width: "220px" }}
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
      </div>

      {error && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "8px", fontSize: "0.875rem" }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-screen">Loading Medical History Timeline...</div>
      ) : historyItems.length === 0 ? (
        <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
          No medical history entries recorded for this patient yet.
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1rem" }}>
          {historyItems.map((item) => (
            <MedicalHistoryCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
