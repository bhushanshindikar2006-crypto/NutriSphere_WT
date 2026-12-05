import {  useState, useEffect  } from "react";
import BarrierAnalysisComponent from "../../components/intelligence/BarrierAnalysis";
import { barrierService } from "../../services/barrierService";
import api from "../../services/api";

export default function BarrierAnalysis() {
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [barriers, setBarriers] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPatients = async () => {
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
    fetchPatients();
  }, []);

  const fetchBarriers = async () => {
    if (!selectedPatientId) {
      setBarriers([]);
      setCounts({});
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await barrierService.getPatientBarriers(selectedPatientId);
      const items = res.data?.data || res.data || [];
      setBarriers(items);

      const c = {};
      items.forEach((b) => {
        const t = b.barrierType || b.type || "OTHER";
        c[t] = (c[t] || 0) + 1;
      });
      setCounts(c);
    } catch (_err) {
      setBarriers([]);
      setCounts({});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
 
    if (selectedPatientId) fetchBarriers();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatientId]);

  const handleResolveBarrier = async (id) => {
    setError("");
    try {
      await barrierService.resolveBarrier(id);
      await fetchBarriers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to mark barrier as resolved.");
    }
  };

  return (
    <div style={{ maxWidth: "1050px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>Adherence Barrier Analytics</h2>
          <p className="text-muted">Analyze friction points reported by patients and trigger targeted interventions.</p>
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
        <div className="loading-screen">Loading Adherence Barriers...</div>
      ) : (
        <BarrierAnalysisComponent
          barriers={barriers}
          barrierCounts={counts}
          onResolveBarrier={handleResolveBarrier}
        />
      )}
    </div>
  );
}
