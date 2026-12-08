import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Calendar } from "lucide-react";
import { formatDate } from "../../utils/dateUtils";
import api from "../../services/api";
import UnifiedHealthAssessmentPanel from "../../components/clinical/UnifiedHealthAssessmentPanel";

export default function Assessment() {
  const navigate = useNavigate();
  const [assessments, setAssessments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAssessments = async () => {
      try {
        const [assRes, patRes] = await Promise.allSettled([
          api.get("/dietitians/assessments"),
          api.get("/dietitians/patients"),
        ]);
        if (assRes.status === "fulfilled") {
          setAssessments(assRes.value.data?.data || assRes.value.data || []);
        } else {
          setAssessments([]);
          setError(assRes.reason?.response?.data?.message || "Unable to load nutritional assessments.");
        }
        if (patRes.status === "fulfilled") {
          const pList = patRes.value.data?.data || patRes.value.data || [];
          const arr = Array.isArray(pList) ? pList : [];
          setPatients(arr);
          if (arr.length > 0) {
            setSelectedPatientId(String(arr[0].patientUserId || arr[0].userId || arr[0].id || ""));
          }
        }
      } catch (err) {
        setAssessments([]);
        setError(err.response?.data?.message || "Unable to load nutritional assessments.");
      } finally {
        setLoading(false);
      }
    };
    fetchAssessments();
  }, []);

  if (loading) return <div className="loading-screen">Loading Nutritional Assessments...</div>;

  return (
    <div style={{ maxWidth: "1050px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>Clinical Nutritional Assessments</h2>
          <p className="text-muted">Perform comprehensive dietary assessments, anthropometric analyses, and follow-up reviews.</p>
        </div>
        <button
          onClick={() => navigate("/dietitian/new-assessment")}
          className="btn btn-primary"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
        >
          <Plus size={16} /> New Clinical Assessment
        </button>
      </div>

      {error && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "8px", fontSize: "0.875rem" }}>
          {error}
        </div>
      )}

      {patients.length > 0 && (
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <strong style={{ fontSize: "0.92rem" }}>Unified 3-Source Patient Health Assessment</strong>
            <select
              className="input-field"
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              style={{ minWidth: "230px" }}
              aria-label="Select Patient for Unified Assessment"
            >
              {patients.map((p) => {
                const pid = p.patientUserId || p.userId || p.id;
                return (
                  <option key={pid} value={pid}>
                    {p.patientName || p.fullName || `Patient #${pid}`}
                  </option>
                );
              })}
            </select>
          </div>
          {selectedPatientId && <UnifiedHealthAssessmentPanel patientUserId={selectedPatientId} />}
        </div>
      )}

      {assessments.length === 0 ? (
        <div className="glass-panel" style={{ padding: "2.5rem", textAlign: "center", color: "var(--text-muted)" }}>
          No clinical nutritional assessments recorded yet. Click &quot;New Clinical Assessment&quot; to create one.
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1rem" }}>
          {assessments.map((a) => (
            <div
              key={a.id}
              className="glass-panel"
              style={{
                padding: "1.5rem",
                borderRadius: "var(--radius-lg)",
                borderLeft: "4px solid var(--primary)",
                display: "grid",
                gap: "0.75rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <span className="badge badge-primary" style={{ marginBottom: "0.25rem", display: "inline-block" }}>
                    {(a.assessmentType || "CLINICAL_NUTRITION").replace(/_/g, " ")}
                  </span>
                  <h3 style={{ margin: "0.25rem 0", fontSize: "1.15rem" }}>
                    Patient: {a.patientName || "Assigned Patient"} (ID: #{a.patientUserId || a.patientId})
                  </h3>
                </div>
                <span className="text-muted" style={{ fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                  <Calendar size={14} /> {formatDate(a.assessmentDate || a.date || a.createdAt)}
                </span>
              </div>

              <div style={{ display: "flex", gap: "1.5rem", fontSize: "0.85rem", background: "rgba(255, 255, 255, 0.02)", padding: "0.75rem", borderRadius: "6px", flexWrap: "wrap" }}>
                <span>Weight: <strong>{a.weightKg != null ? `${a.weightKg} kg` : "—"}</strong></span>
                <span>•</span>
                <span>BMI: <strong>{a.bmi ?? "—"}</strong></span>
                <span>•</span>
                <span>Waist: <strong>{a.waistCm != null ? `${a.waistCm} cm` : "—"}</strong></span>
              </div>

              {a.clinicalDiagnosis && (
                <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                  <strong>Clinical Finding:</strong> {a.clinicalDiagnosis}
                </p>
              )}

              {(a.recommendations || a.notes) && (
                <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-muted)" }}>
                  <strong>Protocol Prescribed:</strong> {a.recommendations || a.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
