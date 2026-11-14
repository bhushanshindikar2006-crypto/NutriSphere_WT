import {  useState, useEffect  } from "react";
import DigitalTwinComponent from "../../components/intelligence/DigitalTwin";
import api from "../../services/api";

export default function DigitalTwin() {
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [twinData, setTwinData] = useState(null);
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

  useEffect(() => {
    const fetchTwin = async () => {
      if (!selectedPatientId) {
        setTwinData(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await api.get(`/digital-twin?patientId=${selectedPatientId}`);
        setTwinData(res.data?.data || res.data);
      } catch (_err) {
        setTwinData(null);
      } finally {
        setLoading(false);
      }
    };
    if (selectedPatientId) fetchTwin();
  }, [selectedPatientId]);

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>Patient Digital Twin Bioenergetic Models</h2>
          <p className="text-muted">Dynamic predictive metabolism and weight progression simulation engine.</p>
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
        <div className="loading-screen">Simulating Bioenergetic Trajectory...</div>
      ) : (
        <DigitalTwinComponent twinData={twinData} />
      )}
    </div>
  );
}
