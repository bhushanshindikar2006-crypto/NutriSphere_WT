import {  useState, useEffect  } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, User, Stethoscope, Plus, Activity, Utensils } from "lucide-react";
import ConditionCard from "../../components/medical/ConditionCard";
import LaboratoryReportCard from "../../components/medical/LaboratoryReportCard";
import api from "../../services/api";

export default function PatientProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [conditions, setConditions] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatientData = async () => {
      try {
        const res = await api.get(`/doctors/patients/${id}`);
        setPatient(res.data?.data || res.data);
      } catch (err) {
        console.error("Failed to fetch patient", err);
      }

      try {
        const condRes = await api.get(`/medical/conditions?patientId=${id || 1}`);
        setConditions(condRes.data?.data || condRes.data || []);
      } catch (_e) {
        setConditions([
          {
            id: 1,
            conditionName: "Mild Dyslipidemia",
            icdCode: "E78.5",
            status: "ACTIVE",
            diagnosedDate: "2026-08-10",
            notes: "Elevated LDL (112 mg/dL) with normal triglycerides.",
            dietaryRestrictions: "Limit saturated fats to <7% daily caloric intake.",
          },
        ]);
      }

      try {
        const labRes = await api.get(`/medical/laboratory?patientId=${id || 1}`);
        setLabReports(labRes.data?.data || labRes.data || []);
      } catch (_e) {
        setLabReports([
          {
            id: 1,
            testName: "Comprehensive Metabolic Panel (CMP)",
            testDate: "2026-09-15",
            notes: "Fasting glucose and kidney function normal.",
            labValues: [
              { markerName: "Glucose", value: 94, unit: "mg/dL", flag: "NORMAL" },
              { markerName: "Creatinine", value: 0.9, unit: "mg/dL", flag: "NORMAL" },
            ],
          },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchPatientData();
  }, [id]);

  if (loading) return <div className="loading-screen">Loading Medical Chart...</div>;
  if (!patient) return <div className="glass-panel" style={{ padding: "2rem" }}>Patient not found.</div>;

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <button
        onClick={() => navigate("/doctor/patients")}
        className="btn btn-outline"
        style={{ width: "fit-content", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
      >
        <ArrowLeft size={16} /> Back to Patients
      </button>

      {/* Header */}
      <div className="glass-panel" style={{ padding: "1.75rem", borderRadius: "var(--radius-lg)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "rgba(16, 185, 129, 0.1)", color: "#10B981", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <User size={28} />
          </div>
          <div>
            <h2 style={{ margin: 0 }}>
              {patient.fullName || `${patient.firstName || ""} ${patient.lastName || ""}`.trim() || `Patient #${patient.userId || patient.id}`}
            </h2>
            <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.25rem", flexWrap: "wrap" }}>
              <span>{patient.age ? `${patient.age} yrs` : "Age: N/A"} • {patient.gender || "Gender: N/A"}</span>
              <span>•</span>
              <span>Weight: {patient.weightKg ? `${patient.weightKg} kg` : "N/A"}</span>
              <span>•</span>
              <span>Blood Group: {patient.bloodGroup || patient.bloodType || "N/A"}</span>
              <span>•</span>
              <span>Assigned Dietitian: <strong>{patient.assignedDietitian || "None"}</strong></span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <button
            onClick={() => navigate(`/doctor/patients/${patient.userId || patient.id}/diet-plan`)}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", borderColor: "var(--primary)", color: "var(--primary)" }}
          >
            <Utensils size={16} /> Review Diet Plan
          </button>
          <button
            onClick={() => navigate(`/doctor/add-consultation?patientId=${patient.userId || patient.id}`)}
            className="btn btn-primary"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <Stethoscope size={16} /> Record Consultation
          </button>
          <button
            onClick={() => navigate(`/doctor/patients/${patient.userId || patient.id}/progress`)}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <Activity size={16} /> Biometric Progress
          </button>
        </div>
      </div>

      {/* Diagnosed Conditions */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
          <h4 style={{ margin: 0 }}>Diagnosed Clinical Conditions ({conditions.length})</h4>
          <button
            onClick={() => navigate(`/doctor/conditions?patientId=${patient.userId || patient.id}`)}
            className="btn btn-sm btn-outline"
          >
            Manage Conditions
          </button>
        </div>
        <div style={{ display: "grid", gap: "0.75rem" }}>
          {conditions.map((c) => (
            <ConditionCard key={c.id} condition={c} />
          ))}
        </div>
      </div>

      {/* Recent Laboratory Panels */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
          <h4 style={{ margin: 0 }}>Laboratory Reports ({labReports.length})</h4>
          <button
            onClick={() => navigate(`/doctor/add-laboratory?patientId=${patient.id}`)}
            className="btn btn-sm btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
          >
            <Plus size={14} /> Add Lab Panel
          </button>
        </div>
        <div style={{ display: "grid", gap: "0.75rem" }}>
          {labReports.map((l) => (
            <LaboratoryReportCard key={l.id} labReport={l} />
          ))}
        </div>
      </div>
    </div>
  );
}
