import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search, UserCheck, AlertTriangle, Save } from "lucide-react";
import api from "../../services/api";

export default function AddPatient() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [patientMatch, setPatientMatch] = useState(null);
  const [assignedDietitianId, setAssignedDietitianId] = useState("");
  const [notes, setNotes] = useState("");
  const [dietitians, setDietitians] = useState([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/dietitians/directory")
      .then((res) => setDietitians(res.data?.data || res.data || []))
      .catch(() => setDietitians([]));
  }, []);

  const handleLookup = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Enter the patient's registered email address first.");
      return;
    }
    setSearching(true);
    setError("");
    setPatientMatch(null);
    try {
      const res = await api.get(`/assignments/patients/lookup?email=${encodeURIComponent(trimmed)}`);
      setPatientMatch(res.data?.data || res.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "No registered patient account found for that email address."
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Patient email address is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const assignRes = await api.post("/assignments/doctor/assign-by-email", {
        email: trimmed,
        notes: notes.trim() || "Assigned by attending physician",
      });
      const assignment = assignRes.data?.data || assignRes.data;
      const patientUserId = assignment?.patientUserId || patientMatch?.userId;

      if (assignedDietitianId && patientUserId) {
        await api.post("/assignments/doctor/assign-dietitian", {
          patientId: Number(patientUserId),
          dietitianId: Number(assignedDietitianId),
          notes: notes.trim() || "Referred by attending physician during intake",
        });
      }

      navigate("/doctor/patients");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to assign patient. Ensure the email belongs to an active patient account."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <button
        onClick={() => navigate("/doctor/patients")}
        className="btn btn-outline"
        style={{ width: "fit-content", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
      >
        <ArrowLeft size={16} /> Back to Patients
      </button>

      <div>
        <h2 style={{ margin: "0 0 0.25rem 0" }}>Assign Existing Patient by Email</h2>
        <p className="text-muted" style={{ margin: 0 }}>
          Look up a registered NutriSphere patient account by email and assign them to your clinical care roster.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            color: "#dc2626",
            padding: "0.85rem 1rem",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            fontSize: "0.875rem",
          }}
        >
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="glass-panel" style={{ padding: "2rem", borderRadius: "var(--radius-lg)" }}>
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1.25rem" }}>
          <div>
            <label className="form-label">Registered Patient Email Address *</label>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <input
                type="email"
                className="input-field"
                required
                placeholder="patient@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setPatientMatch(null);
                }}
                style={{ flex: 1, minWidth: "240px" }}
              />
              <button
                type="button"
                onClick={handleLookup}
                disabled={searching || !email.trim()}
                className="btn btn-outline"
                style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
              >
                <Search size={15} /> {searching ? "Searching..." : "Verify Patient"}
              </button>
            </div>
          </div>

          {patientMatch && (
            <div
              style={{
                background: "rgba(16, 185, 129, 0.08)",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                padding: "1rem",
                borderRadius: "10px",
                display: "grid",
                gap: "0.3rem",
                fontSize: "0.875rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "#059669", fontWeight: 700 }}>
                <UserCheck size={16} /> Verified Patient Account
              </div>
              <div>
                <strong>{patientMatch.fullName || patientMatch.email}</strong> ({patientMatch.email})
              </div>
              <div className="text-muted" style={{ fontSize: "0.8rem" }}>
                Gender: {patientMatch.gender || "Not specified"} • Conditions: {patientMatch.diagnosedConditions || "None listed"}
              </div>
            </div>
          )}

          <div>
            <label className="form-label">Assign Clinical Dietitian (Optional Referral)</label>
            <select
              className="input-field"
              value={assignedDietitianId}
              onChange={(e) => setAssignedDietitianId(e.target.value)}
              style={{ width: "100%" }}
            >
              <option value="">-- Optional: Select Dietitian for Referral --</option>
              {dietitians.map((d) => {
                const dietId = d.userId || d.id;
                const name = d.fullName || d.name || `${d.firstName || ""} ${d.lastName || ""}`.trim();
                const spec = d.specialization ? ` (${d.specialization})` : "";
                return (
                  <option key={dietId} value={dietId}>
                    {name}{spec}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="form-label">Physician Intake / Referral Notes</label>
            <textarea
              className="input-field"
              rows={3}
              placeholder="Clinical context, comorbidities, contraindications, and dietary goals..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "1rem", marginTop: "0.5rem" }}>
            <button type="button" className="btn btn-outline" onClick={() => navigate("/doctor/patients")}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving || !email.trim()}>
              <Save size={16} style={{ marginRight: "0.4rem" }} />
              {saving ? "Assigning..." : "Assign Patient to My Roster"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
