import { useState, useEffect, useCallback } from "react";
import { 
  ShieldAlert, 
  FileText, 
  Activity, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight, 
  Upload
} from "lucide-react";
import api from "../../services/api";
import Card from "../../components/common/Card";
import StatusBadge from "../../components/common/StatusBadge";
import EmptyState from "../../components/common/EmptyState";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";

export default function HealthRecords() {
  const [activeTab, setActiveTab] = useState("conditions");
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [reports, setReports] = useState([]);
  const [conditionsList, setConditionsList] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCondition, setSelectedCondition] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState("");

  // Upload Form State
  const [uploadTitle, setUploadTitle] = useState("Comprehensive Blood & Metabolic Panel");
  const [uploadDate, setUploadDate] = useState(new Date().toISOString().split("T")[0]);
  const [uploadNotes, setUploadNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [biomarkers, setBiomarkers] = useState({
    vitaminD: "",
    vitaminB12: "",
    fastingGlucose: "",
    hba1c: "",
    ldlCholesterol: "",
    ferritin: ""
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [profRes, repRes, condRes] = await Promise.allSettled([
        api.get("/patients/profile"),
        api.get("/medical/laboratory"),
        api.get("/medical/conditions")
      ]);

      if (profRes.status === "fulfilled") {
        setProfile(profRes.value.data?.data || profRes.value.data || null);
      }
      if (repRes.status === "fulfilled") {
        const reps = repRes.value.data?.data || repRes.value.data || [];
        setReports(Array.isArray(reps) ? reps : []);
      }
      if (condRes.status === "fulfilled") {
        const conds = condRes.value.data?.data || condRes.value.data || [];
        setConditionsList(Array.isArray(conds) ? conds : []);
      }
    } catch (err) {
      console.error("Failed to load health records", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle Lab Report Upload
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    setUploadSuccess("");

    try {
      const repRes = await api.post("/medical/laboratory", {
        title: uploadTitle,
        reportType: "LAB_REPORT",
        reportDate: uploadDate,
        notes: uploadNotes || "Uploaded via Patient Portal",
        fileName: "blood_report.pdf",
        status: "COMPLETED"
      });

      const reportId = repRes.data?.data?.id || repRes.data?.id;

      if (reportId) {
        const valEntries = [
          { parameterName: "Vitamin D3 (25-OH)", value: biomarkers.vitaminD, unit: "ng/mL", normalRange: "30.0 - 100.0" },
          { parameterName: "Vitamin B12", value: biomarkers.vitaminB12, unit: "pg/mL", normalRange: "200 - 900" },
          { parameterName: "Fasting Blood Glucose", value: biomarkers.fastingGlucose, unit: "mg/dL", normalRange: "70 - 99" },
          { parameterName: "HbA1c", value: biomarkers.hba1c, unit: "%", normalRange: "< 5.7" },
          { parameterName: "LDL Cholesterol", value: biomarkers.ldlCholesterol, unit: "mg/dL", normalRange: "< 100" },
          { parameterName: "Serum Ferritin", value: biomarkers.ferritin, unit: "ng/mL", normalRange: "30 - 200" }
        ];

        for (const v of valEntries) {
          if (v.value) {
            await api.post(`/medical/laboratory/${reportId}/values`, v).catch(() => {});
          }
        }

        // Trigger AI analysis if supported
        await api.post(`/medical/laboratory/${reportId}/analyze`).catch(() => {});
      }

      setUploadSuccess("Laboratory panel successfully uploaded and linked to your clinical profile!");
      setShowUploadModal(false);
      setBiomarkers({ vitaminD: "", vitaminB12: "", fastingGlucose: "", hba1c: "", ldlCholesterol: "", ferritin: "" });
      await fetchData();
    } catch (err) {
      console.error("Upload failed", err);
      alert(err.response?.data?.message || "Failed to upload laboratory report.");
    } finally {
      setUploading(false);
    }
  };

  const filteredConditions = conditionsList.filter(c => 
    c.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.dietaryRestrictions?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ maxWidth: "1180px", margin: "0 auto", paddingBottom: "3rem" }}>
      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem" }}>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--text-main)", letterSpacing: "-0.02em" }}>
              My Health Records
            </h1>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, background: "rgba(2, 132, 199, 0.1)", color: "var(--primary)", padding: "0.2rem 0.65rem", borderRadius: "9999px" }}>
              Clinical Telemetry
            </span>
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>
            Comprehensive overview of your medical conditions, food restriction guidelines, and laboratory blood reports.
          </p>
        </div>

        {activeTab === "reports" && (
          <button
            onClick={() => setShowUploadModal(true)}
            className="btn btn-primary"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
          >
            <Upload size={16} /> Upload Blood Report
          </button>
        )}
      </div>

      {uploadSuccess && (
        <div style={{ background: "rgba(16, 185, 129, 0.1)", border: "1px solid rgba(16, 185, 129, 0.25)", color: "#065f46", padding: "0.85rem 1.25rem", borderRadius: "var(--radius-md)", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <CheckCircle2 size={18} color="#10b981" />
          <span>{uploadSuccess}</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div style={{ display: "flex", gap: "0.5rem", borderBottom: "1px solid var(--border-color)", marginBottom: "1.5rem" }}>
        <button
          onClick={() => setActiveTab("conditions")}
          style={{
            padding: "0.75rem 1.25rem",
            fontWeight: 700,
            fontSize: "0.9rem",
            color: activeTab === "conditions" ? "var(--primary)" : "var(--text-muted)",
            borderBottom: activeTab === "conditions" ? "2px solid var(--primary)" : "2px solid transparent",
            background: "none",
            borderTop: "none",
            borderLeft: "none",
            borderRight: "none",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem"
          }}
        >
          <ShieldAlert size={16} /> Health Conditions & Food Restrictions
        </button>

        <button
          onClick={() => setActiveTab("history")}
          style={{
            padding: "0.75rem 1.25rem",
            fontWeight: 700,
            fontSize: "0.9rem",
            color: activeTab === "history" ? "var(--primary)" : "var(--text-muted)",
            borderBottom: activeTab === "history" ? "2px solid var(--primary)" : "2px solid transparent",
            background: "none",
            borderTop: "none",
            borderLeft: "none",
            borderRight: "none",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem"
          }}
        >
          <Activity size={16} /> Medical History & Medications
        </button>

        <button
          onClick={() => setActiveTab("reports")}
          style={{
            padding: "0.75rem 1.25rem",
            fontWeight: 700,
            fontSize: "0.9rem",
            color: activeTab === "reports" ? "var(--primary)" : "var(--text-muted)",
            borderBottom: activeTab === "reports" ? "2px solid var(--primary)" : "2px solid transparent",
            background: "none",
            borderTop: "none",
            borderLeft: "none",
            borderRight: "none",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem"
          }}
        >
          <FileText size={16} /> Laboratory & Blood Reports ({reports.length})
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton count={4} />
      ) : (
        <>
          {/* TAB 1: HEALTH CONDITIONS & FOOD RESTRICTIONS */}
          {activeTab === "conditions" && (
            <div style={{ display: "grid", gap: "1.5rem" }}>
              {/* Patient's Diagnosed Conditions Summary */}
              <Card style={{ padding: "1.25rem", background: "#ffffff" }}>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "0.5rem" }}>
                  Your Diagnosed Clinical Conditions
                </h3>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
                  {profile?.diagnosedConditions ? (
                    profile.diagnosedConditions.split(",").map((c, i) => (
                      <span key={i} style={{ background: "#fee2e2", color: "#991b1b", padding: "0.3rem 0.75rem", borderRadius: "9999px", fontWeight: 600, fontSize: "0.85rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                        <AlertTriangle size={13} /> {c.trim()}
                      </span>
                    ))
                  ) : (
                    <span style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>No severe medical conditions reported.</span>
                  )}
                </div>

                <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "0.75rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Flagged Allergies</span>
                    <p style={{ margin: "0.2rem 0 0 0", fontWeight: 600, color: "#b91c1c" }}>
                      {profile?.allergies || "None reported"}
                    </p>
                  </div>
                  <div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Dietary Preference</span>
                    <p style={{ margin: "0.2rem 0 0 0", fontWeight: 600, color: "var(--primary)" }}>
                      {profile?.dietaryPreference || "Vegetarian"}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Conditions Reference Database */}
              <Card style={{ padding: "1.25rem", background: "#ffffff" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.75rem" }}>
                  <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)" }}>
                    Clinical Condition & Dietary Restriction Guidelines
                  </h3>
                  <div style={{ position: "relative", minWidth: "240px" }}>
                    <Search size={15} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Search conditions..."
                      style={{ paddingLeft: "2.2rem", width: "100%", fontSize: "0.85rem" }}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gap: "1rem" }}>
                  {filteredConditions.map((cond) => {
                    const isExpanded = selectedCondition?.id === cond.id;
                    return (
                      <div 
                        key={cond.id} 
                        style={{ 
                          border: isExpanded ? "2px solid var(--primary)" : "1px solid var(--border-color)", 
                          borderRadius: "8px", 
                          padding: "1rem",
                          background: isExpanded ? "rgba(2, 132, 199, 0.02)" : "#ffffff"
                        }}
                      >
                        <div 
                          onClick={() => setSelectedCondition(isExpanded ? null : cond)} 
                          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}
                        >
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                              <h4 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
                                {cond.name}
                              </h4>
                              {cond.icdCode && (
                                <span style={{ fontSize: "0.72rem", background: "#f1f5f9", padding: "0.15rem 0.45rem", borderRadius: "4px", color: "#475569" }}>
                                  ICD: {cond.icdCode}
                                </span>
                              )}
                              <span style={{ fontSize: "0.72rem", background: "rgba(2, 132, 199, 0.08)", color: "var(--primary)", padding: "0.15rem 0.5rem", borderRadius: "4px", fontWeight: 600 }}>
                                {cond.category}
                              </span>
                            </div>
                            <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: "0.3rem 0 0 0" }}>
                              {cond.description}
                            </p>
                          </div>
                          <ChevronRight size={18} style={{ transform: isExpanded ? "rotate(90deg)" : "none", transition: "transform 0.15s ease", color: "var(--text-muted)" }} />
                        </div>

                        {isExpanded && (
                          <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--border-color)", display: "grid", gap: "0.85rem", fontSize: "0.85rem" }}>
                            <div style={{ background: "#fef2f2", padding: "0.75rem", borderRadius: "6px", border: "1px solid #fee2e2" }}>
                              <strong style={{ color: "#991b1b" }}>Foods to Avoid: </strong>
                              <span style={{ color: "#7f1d1d" }}>{cond.foodsToAvoid}</span>
                            </div>

                            <div style={{ background: "#ecfdf5", padding: "0.75rem", borderRadius: "6px", border: "1px solid #d1fae5" }}>
                              <strong style={{ color: "#065f46" }}>Recommended Therapeutic Foods: </strong>
                              <span style={{ color: "#047857" }}>{cond.recommendedFoods}</span>
                            </div>

                            <div style={{ background: "#eff6ff", padding: "0.75rem", borderRadius: "6px", border: "1px solid #dbeafe" }}>
                              <strong style={{ color: "#1e40af" }}>Indian Regional Alternatives: </strong>
                              <span style={{ color: "#1d4ed8" }}>{cond.recommendedAlternatives}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}

          {/* TAB 2: MEDICAL HISTORY & MEDICATIONS */}
          {activeTab === "history" && (
            <div style={{ display: "grid", gap: "1.5rem" }}>
              <Card style={{ padding: "1.5rem", background: "#ffffff" }}>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "1rem" }}>
                  Clinical Profile & Chronic History
                </h3>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
                  <div style={{ background: "#f8fafc", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Height / Weight</span>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)", marginTop: "0.2rem" }}>
                      {profile?.heightCm || "—"} cm / {profile?.weightKg || "—"} kg
                    </div>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Physical Activity</span>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)", marginTop: "0.2rem" }}>
                      {profile?.activityLevel?.replace(/_/g, " ") || "Lightly Active"}
                    </div>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Health Goal</span>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--primary)", marginTop: "0.2rem" }}>
                      {profile?.healthGoals || "General Wellness"}
                    </div>
                  </div>
                </div>

                <div style={{ display: "grid", gap: "1rem" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "0.3rem" }}>
                      Current Medications & Dosages
                    </label>
                    <div style={{ background: "#f8fafc", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)", fontSize: "0.88rem", color: "#334155" }}>
                      {profile?.currentMedications || "No active prescription medications recorded."}
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "0.3rem" }}>
                      Medical History Notes & Past Surgeries
                    </label>
                    <div style={{ background: "#f8fafc", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)", fontSize: "0.88rem", color: "#334155" }}>
                      {profile?.medicalHistoryNotes || "No past surgical procedures or hospitalizations on file."}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* TAB 3: LABORATORY & BLOOD REPORTS */}
          {activeTab === "reports" && (
            <div style={{ display: "grid", gap: "1.5rem" }}>
              {reports.length === 0 ? (
                <Card style={{ padding: "3rem 1.5rem" }}>
                  <EmptyState
                    icon={<FileText size={42} color="var(--primary)" />}
                    title="No Laboratory Reports Uploaded"
                    description="Upload your blood panels, lipid profiles, and metabolic panels so AI and your care team can identify micronutrient deficiencies."
                    action={
                      <button onClick={() => setShowUploadModal(true)} className="btn btn-primary" style={{ marginTop: "1rem" }}>
                        <Upload size={16} /> Upload First Blood Report
                      </button>
                    }
                  />
                </Card>
              ) : (
                <div style={{ display: "grid", gap: "1rem" }}>
                  {reports.map((r) => (
                    <Card key={r.id} style={{ padding: "1.25rem", background: "#ffffff" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <h4 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
                              {r.title || "Laboratory Blood Panel"}
                            </h4>
                            <StatusBadge status={r.status || "COMPLETED"} />
                          </div>
                          <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                            Date of Report: {r.reportDate || "Recent"} • {r.fileName || "PDF Document"}
                          </span>
                        </div>
                      </div>

                      {r.notes && (
                        <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
                          {r.notes}
                        </p>
                      )}

                      {r.values && r.values.length > 0 && (
                        <div style={{ marginTop: "0.85rem", background: "#f8fafc", borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border-color)" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                            <thead>
                              <tr style={{ background: "#f1f5f9", textAlign: "left", color: "var(--text-muted)" }}>
                                <th style={{ padding: "0.45rem 0.75rem" }}>Parameter</th>
                                <th style={{ padding: "0.45rem 0.75rem" }}>Value</th>
                                <th style={{ padding: "0.45rem 0.75rem" }}>Normal Range</th>
                              </tr>
                            </thead>
                            <tbody>
                              {r.values.map((v, i) => (
                                <tr key={i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                  <td style={{ padding: "0.45rem 0.75rem", fontWeight: 600 }}>{v.parameterName}</td>
                                  <td style={{ padding: "0.45rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{v.value} {v.unit}</td>
                                  <td style={{ padding: "0.45rem 0.75rem", color: "var(--text-muted)" }}>{v.normalRange || "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* UPLOAD REPORT MODAL */}
      {showUploadModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "560px", background: "#ffffff", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Upload size={18} color="var(--primary)" /> Upload Laboratory Blood Report
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Enter key biomarker values from your blood panel. These values guide our AI to formulate your clinical diet calendar.
            </p>

            <form onSubmit={handleUploadSubmit} style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>Report Title</label>
                <input
                  type="text"
                  className="input-field"
                  style={{ width: "100%" }}
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>Report Date</label>
                <input
                  type="date"
                  className="input-field"
                  style={{ width: "100%" }}
                  value={uploadDate}
                  onChange={(e) => setUploadDate(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600 }}>Vitamin D3 (ng/mL)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 18.5"
                    className="input-field"
                    style={{ width: "100%" }}
                    value={biomarkers.vitaminD}
                    onChange={(e) => setBiomarkers({ ...biomarkers, vitaminD: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600 }}>Vitamin B12 (pg/mL)</label>
                  <input
                    type="number"
                    step="1"
                    placeholder="e.g. 180"
                    className="input-field"
                    style={{ width: "100%" }}
                    value={biomarkers.vitaminB12}
                    onChange={(e) => setBiomarkers({ ...biomarkers, vitaminB12: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600 }}>Fasting Glucose (mg/dL)</label>
                  <input
                    type="number"
                    step="1"
                    placeholder="e.g. 105"
                    className="input-field"
                    style={{ width: "100%" }}
                    value={biomarkers.fastingGlucose}
                    onChange={(e) => setBiomarkers({ ...biomarkers, fastingGlucose: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600 }}>HbA1c (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 5.9"
                    className="input-field"
                    style={{ width: "100%" }}
                    value={biomarkers.hba1c}
                    onChange={(e) => setBiomarkers({ ...biomarkers, hba1c: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.25rem" }}>Notes (Optional)</label>
                <textarea
                  className="input-field"
                  rows={2}
                  style={{ width: "100%", resize: "none" }}
                  placeholder="e.g. Fasting 12 hours prior to draw"
                  value={uploadNotes}
                  onChange={(e) => setUploadNotes(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button type="button" onClick={() => setShowUploadModal(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" disabled={uploading} className="btn btn-primary">
                  {uploading ? "Saving..." : "Save Blood Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
