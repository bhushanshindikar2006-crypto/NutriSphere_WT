import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { formatDate, formatISODate } from "../../utils/dateUtils";
import api from "../../services/api";

export default function Measurements() {
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [weightKg, setWeightKg] = useState("");
  const [waistCm, setWaistCm] = useState("");
  const [bodyFatPct, setBodyFatPct] = useState("");
  const [saving, setSaving] = useState(false);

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

  const fetchMeasurements = async () => {
    if (!selectedPatientId) {
      setMeasurements([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get(`/nutrition/progress/measurements/${selectedPatientId}`);
      const list = res.data?.data || res.data || [];
      // newest first
      setMeasurements([...list].sort((a, b) => String(b.measurementDate).localeCompare(String(a.measurementDate))));
    } catch (_err) {
      setMeasurements([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
 
    if (selectedPatientId) fetchMeasurements();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatientId]);

  const handleAddMeasurement = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) {
      setError("Select an assigned patient first.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const num = (v) => (v === "" || v == null ? null : Number(v));
      await api.post("/nutrition/progress/measurements", {
        patientUserId: Number(selectedPatientId),
        measurementDate: formatISODate(new Date()),
        weightKg: num(weightKg),
        waistCm: num(waistCm),
        bodyFatPercent: num(bodyFatPct),
      });
      await fetchMeasurements();
      setWeightKg("");
      setWaistCm("");
      setBodyFatPct("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to record measurement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>Patient Anthropometric Measurements</h2>
          <p className="text-muted">Track body composition changes, circumference measurements, and weight milestones.</p>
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

      {/* Add Measurement */}
      <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)" }}>
        <h4 style={{ margin: "0 0 1rem 0" }}>Record New Clinic Measurement</h4>
        <form onSubmit={handleAddMeasurement} style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem", alignItems: "flex-end" }}>
          <div>
            <label className="form-label">Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              className="input-field"
              required
              placeholder="e.g. 78.2"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>
          <div>
            <label className="form-label">Waist Circumference (cm)</label>
            <input
              type="number"
              step="0.5"
              className="input-field"
              placeholder="e.g. 83.5"
              value={waistCm}
              onChange={(e) => setWaistCm(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>
          <div>
            <label className="form-label">Body Fat %</label>
            <input
              type="number"
              step="0.1"
              className="input-field"
              placeholder="e.g. 17.8"
              value={bodyFatPct}
              onChange={(e) => setBodyFatPct(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Plus size={16} /> Record Measurement
          </button>
        </form>
      </div>

      {/* Measurements Table */}
      <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)" }}>
        <h4 style={{ margin: "0 0 1rem 0" }}>Historical Biometric Records</h4>
        {loading ? (
          <p className="text-muted">Loading biometric records...</p>
        ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-color)", textAlign: "left", color: "var(--text-muted)" }}>
                <th style={{ padding: "0.75rem 0.5rem" }}>Date</th>
                <th style={{ padding: "0.75rem 0.5rem" }}>Weight (kg)</th>
                <th style={{ padding: "0.75rem 0.5rem" }}>Waist (cm)</th>
                <th style={{ padding: "0.75rem 0.5rem" }}>Body Fat %</th>
                <th style={{ padding: "0.75rem 0.5rem" }}>Δ vs Baseline</th>
              </tr>
            </thead>
            <tbody>
              {measurements.map((m, idx) => (
                <tr key={m.id || idx} style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.05)" }}>
                  <td style={{ padding: "0.75rem 0.5rem" }}>{formatDate(m.measurementDate)}</td>
                  <td style={{ padding: "0.75rem 0.5rem", fontWeight: 600 }}>{m.weightKg} kg</td>
                  <td style={{ padding: "0.75rem 0.5rem" }}>{m.waistCm ? `${m.waistCm} cm` : "--"}</td>
                  <td style={{ padding: "0.75rem 0.5rem" }}>{m.bodyFatPercent != null ? `${m.bodyFatPercent}%` : "--"}</td>
                  {(() => {
                    const baseline = measurements[measurements.length - 1]?.weightKg;
                    const isBaseline = idx === measurements.length - 1;
                    const delta = !isBaseline && baseline != null && m.weightKg != null ? Math.round((m.weightKg - baseline) * 10) / 10 : null;
                    return (
                      <td style={{ padding: "0.75rem 0.5rem", color: delta == null ? "inherit" : delta <= 0 ? "#10B981" : "#EF4444" }}>
                        {isBaseline ? "Baseline" : delta == null ? "--" : `${delta > 0 ? "+" : ""}${delta} kg`}
                      </td>
                    );
                  })()}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>
    </div>
  );
}
