import {  useState, useEffect  } from "react";
import { Sparkles } from "lucide-react";
import RecommendationReview from "../../components/intelligence/RecommendationReview";
import { adaptiveService } from "../../services/adaptiveService";
import api from "../../services/api";

export default function AdaptiveEngine() {
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [evaluating, setEvaluating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [appliedMsg, setAppliedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const fetchCohort = async () => {
      try {
        const res = await api.get("/dietitians/patients");
        const list = res.data?.data || res.data || [];
        setPatients(list);
        if (list.length > 0) {
          setSelectedPatientId(list[0].patientUserId || list[0].userId || list[0].id || null);
        }
      } catch (err) {
        setPatients([]);
        setErrorMsg(err.response?.data?.message || "Unable to load assigned patients.");
      } finally {
        setLoading(false);
      }
    };
    fetchCohort();
  }, []);

  const fetchRecommendations = async () => {
    if (!selectedPatientId) {
      setRecommendations([]);
      return;
    }
    setErrorMsg("");
    try {
      const res = await adaptiveService.getPendingRecommendations(selectedPatientId);
      setRecommendations(res.data?.data || res.data || []);
    } catch (err) {
      setRecommendations([]);
      setErrorMsg(err.response?.data?.message || "Unable to load pending adaptive recommendations.");
    }
  };

  useEffect(() => {
    if (selectedPatientId) fetchRecommendations();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatientId]);

  const handleRunEvaluation = async () => {
    if (!selectedPatientId) {
      setErrorMsg("Select an assigned patient before running evaluation.");
      return;
    }
    setEvaluating(true);
    setErrorMsg("");
    try {
      const res = await adaptiveService.evaluatePatient(selectedPatientId);
      setRecommendations(res.data?.data || res.data || []);
      setAppliedMsg("Adaptive Engine evaluation complete. Recommendations updated.");
      setTimeout(() => setAppliedMsg(""), 3500);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Adaptive Engine evaluation failed.");
    } finally {
      setEvaluating(false);
    }
  };

  const handleApprove = async (recId) => {
    setErrorMsg("");
    try {
      await adaptiveService.approveRecommendation(recId);
      setRecommendations((prev) => prev.filter((r) => r.id !== recId));
      setAppliedMsg("Recommendation approved. Apply or review plan changes for implementation.");
      setTimeout(() => setAppliedMsg(""), 3500);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to approve recommendation.");
    }
  };

  const handleReject = async (recId) => {
    setErrorMsg("");
    try {
      await adaptiveService.rejectRecommendation(recId);
      setRecommendations((prev) => prev.filter((r) => r.id !== recId));
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to reject recommendation.");
    }
  };

  const handleModify = async (recId, modifiedRec) => {
    setErrorMsg("");
    try {
      await adaptiveService.reviewRecommendation(recId, {
        approved: true,
        notes: modifiedRec?.notes || "Modified & approved by Dietitian",
      });
      setRecommendations((prev) => prev.filter((r) => r.id !== recId));
      setAppliedMsg("Modified recommendation saved and approved.");
      setTimeout(() => setAppliedMsg(""), 3500);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to modify and approve recommendation.");
    }
  };

  return (
    <div style={{ maxWidth: "1050px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>Adaptive Diet Engine</h2>
          <p className="text-muted">
            Continuously learns from adherence drops, meal deviations, and biometrics to formulate non-punitive protocol adaptations.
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
            onClick={handleRunEvaluation}
            className="btn btn-primary"
            disabled={evaluating || !selectedPatientId}
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <Sparkles size={16} />
            {evaluating ? "Evaluating Biometrics..." : "Run Adaptive Engine"}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.85rem 1rem", borderRadius: "var(--radius-md)", fontSize: "0.875rem" }}>
          {errorMsg}
        </div>
      )}

      {appliedMsg && (
        <div style={{ background: "rgba(16, 185, 129, 0.15)", color: "#10B981", padding: "1rem", borderRadius: "var(--radius-md)", border: "1px solid rgba(16, 185, 129, 0.3)" }}>
          {appliedMsg}
        </div>
      )}

      {loading ? (
        <div className="loading-screen">Loading Adaptive Recommendations...</div>
      ) : (
        <RecommendationReview
          recommendations={recommendations}
          onApprove={handleApprove}
          onReject={handleReject}
          onModify={handleModify}
          isProcessing={evaluating}
        />
      )}
    </div>
  );
}
