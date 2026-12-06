import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { FileText, FlaskConical, Upload, Plus, CheckCircle2, AlertTriangle } from "lucide-react";
import MedicalReportCard from "../../components/medical/MedicalReportCard";
import LaboratoryReportCard from "../../components/medical/LaboratoryReportCard";
import LabValueTable from "../../components/medical/LabValueTable";
import LabExtractionConfirmPanel from "../../components/medical/LabExtractionConfirmPanel";
import StatusBadge from "../../components/common/StatusBadge";
import api from "../../services/api";
import laboratoryService from "../../services/laboratoryService";
import { normalizeLabReports } from "../../utils/labReports";
import { formatISODate } from "../../utils/dateUtils";

const TABS = [
  { id: "medical", label: "Medical Reports", icon: FileText },
  { id: "lab", label: "Laboratory Reports", icon: FlaskConical },
  { id: "upload-medical", label: "Upload Medical Report", icon: Upload },
  { id: "add-lab", label: "Add Lab Panel", icon: Plus },
];

export default function Reports() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "medical";
  const initialPatientId = searchParams.get("patientId") || "";

  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId ? Number(initialPatientId) : "");
  const [medicalReports, setMedicalReports] = useState([]);
  const [labPanels, setLabPanels] = useState([]);
  const [selectedPanel, setSelectedPanel] = useState(null);
  const [longitudinal, setLongitudinal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // Upload Medical Report form state
  const [title, setTitle] = useState("");
  const [reportType, setReportType] = useState("LAB_REPORT");
  const [reportDate, setReportDate] = useState(formatISODate(new Date()));
  const [summary, setSummary] = useState("");
  const [file, setFile] = useState(null);

  useEffect(() => {
    const fetchCohort = async () => {
      try {
        const res = await api.get("/doctors/patients");
        const list = res.data?.data || res.data || [];
        setPatients(list);
        if (!initialPatientId && list.length > 0) {
          setSelectedPatientId(list[0].patientUserId || list[0].userId || list[0].id || "");
        } else if (!initialPatientId) {
          setLoading(false);
        }
      } catch (_err) {
        setPatients([]);
      }
    };
    fetchCohort();
  }, [initialPatientId]);

  const loadReportsData = useCallback(async () => {
    if (!selectedPatientId) {
      setMedicalReports([]);
      setLabPanels([]);
      setSelectedPanel(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [medRes, labRes, longRes] = await Promise.allSettled([
        api.get(`/medical/reports/patient/${selectedPatientId}`),
        api.get(`/medical/laboratory/patient/${selectedPatientId}`),
        laboratoryService.getLongitudinal(selectedPatientId),
      ]);
      setMedicalReports(medRes.status === "fulfilled" ? medRes.value.data?.data || medRes.value.data || [] : []);
      const items = labRes.status === "fulfilled" ? normalizeLabReports(labRes.value.data?.data || labRes.value.data || []) : [];
      setLabPanels(items);
      setSelectedPanel(items.length > 0 ? items[0] : null);
      setLongitudinal(longRes.status === "fulfilled" ? longRes.value || null : null);
    } catch (_err) {
      setMedicalReports([]);
      setLabPanels([]);
      setSelectedPanel(null);
      setLongitudinal(null);
    } finally {
      setLoading(false);
    }
  }, [selectedPatientId]);

  useEffect(() => {
    loadReportsData();
  }, [loadReportsData]);

  const setTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tabId);
    if (selectedPatientId) next.set("patientId", String(selectedPatientId));
    setSearchParams(next, { replace: true });
    setFeedback({ type: "", text: "" });
  };

  const handleUploadMedical = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) {
      setFeedback({ type: "error", text: "Select a patient first." });
      return;
    }
    setSubmitting(true);
    setFeedback({ type: "", text: "" });
    try {
      if (file) {
        const formData = new FormData();
        formData.append("patientUserId", selectedPatientId);
        formData.append("title", title);
        formData.append("reportType", reportType);
        formData.append("reportDate", reportDate);
        formData.append("description", summary);
        formData.append("notes", summary);
        formData.append("file", file);

        await api.post("/medical/reports/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        await api.post("/medical/reports", {
          patientUserId: Number(selectedPatientId),
          title,
          reportType,
          reportDate,
          description: summary,
          notes: summary,
        });
      }
      setTitle("");
      setSummary("");
      setFile(null);
      await loadReportsData();
      setTab("medical");
      setFeedback({ type: "success", text: "Medical report uploaded successfully." });
    } catch (err) {
      setFeedback({ type: "error", text: err.response?.data?.message || "Failed to upload medical report." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: 0 }}>Patient Diagnostic &amp; Laboratory Reports</h2>
          <p className="text-muted" style={{ margin: "0.25rem 0 0 0" }}>
            Unified view of diagnostic documents, bloodwork biomarkers, and report uploads.
          </p>
        </div>

        <select
          className="input-field"
          value={selectedPatientId}
          onChange={(e) => setSelectedPatientId(Number(e.target.value))}
          style={{ width: "240px" }}
          aria-label="Select patient"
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

      {/* Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.75rem" }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={active ? "btn btn-primary" : "btn btn-outline"}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.85rem" }}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {feedback.text && (
        <div
          style={{
            padding: "0.85rem 1rem",
            borderRadius: "var(--radius-md)",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            background: feedback.type === "success" ? "#ecfdf5" : "#fef2f2",
            color: feedback.type === "success" ? "#065f46" : "#991b1b",
            border: `1px solid ${feedback.type === "success" ? "#a7f3d0" : "#fecaca"}`,
          }}
        >
          {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading && (activeTab === "medical" || activeTab === "lab") ? (
        <div className="loading-screen">Loading Patient Reports...</div>
      ) : null}

      {/* TAB 1: Medical Reports */}
      {!loading && activeTab === "medical" && (
        <div style={{ display: "grid", gap: "1rem" }}>
          {medicalReports.length === 0 ? (
            <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
              No medical reports uploaded for this patient yet.
            </div>
          ) : (
            medicalReports.map((report) => <MedicalReportCard key={report.id} report={report} />)
          )}
        </div>
      )}

      {/* TAB 2: Laboratory Reports */}
      {!loading && activeTab === "lab" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem" }}>
          <div style={{ display: "grid", gap: "1rem", height: "fit-content" }}>
            {labPanels.length === 0 ? (
              <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
                No laboratory panels recorded for this patient.
              </div>
            ) : (
              labPanels.map((panel) => (
                <div
                  key={panel.id}
                  onClick={() => setSelectedPanel(panel)}
                  style={{
                    cursor: "pointer",
                    borderRadius: "var(--radius-lg)",
                    border: selectedPanel?.id === panel.id ? "2px solid var(--primary)" : "1px solid transparent",
                  }}
                >
                  <LaboratoryReportCard labReport={panel} />
                </div>
              ))
            )}
          </div>

          <div style={{ display: "grid", gap: "1.25rem" }}>
            <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)" }}>
              {selectedPanel ? (
                <div>
                  <h3 style={{ margin: "0 0 0.25rem 0" }}>{selectedPanel.testName}</h3>
                  <span className="text-muted" style={{ fontSize: "0.85rem" }}>Sample Date: {selectedPanel.testDate}</span>
                  {selectedPanel.notes && <p className="text-muted" style={{ margin: "0.5rem 0 1rem 0", fontSize: "0.85rem" }}>{selectedPanel.notes}</p>}
                  <LabValueTable labValues={selectedPanel.labValues || []} />
                </div>
              ) : (
                <p className="text-muted" style={{ textAlign: "center", padding: "2rem" }}>
                  Select a laboratory report to inspect biomarker values.
                </p>
              )}
            </div>

            {longitudinal?.comparisons && longitudinal.comparisons.length > 0 && (
              <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  <h4 style={{ margin: 0 }}>Longitudinal Biomarker Comparison</h4>
                  <span className="text-muted" style={{ fontSize: "0.8rem" }}>
                    {longitudinal.previousReportDate || "Earlier"} vs {longitudinal.latestReportDate || "Latest"}
                  </span>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                    <thead>
                      <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)" }}>
                        <th style={{ padding: "0.45rem 0.6rem" }}>Parameter</th>
                        <th style={{ padding: "0.45rem 0.6rem" }}>Previous</th>
                        <th style={{ padding: "0.45rem 0.6rem" }}>Latest</th>
                        <th style={{ padding: "0.45rem 0.6rem" }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {longitudinal.comparisons.map((c, idx) => (
                        <tr key={`${c.parameterName}-${idx}`} style={{ borderBottom: "1px solid var(--ns-border-subtle)" }}>
                          <td style={{ padding: "0.45rem 0.6rem", fontWeight: 600 }}>{c.parameterName}</td>
                          <td style={{ padding: "0.45rem 0.6rem" }}>{c.previousValue || "—"} {c.unit || ""}</td>
                          <td style={{ padding: "0.45rem 0.6rem", fontWeight: 700 }}>{c.latestValue || "—"} {c.unit || ""}</td>
                          <td style={{ padding: "0.45rem 0.6rem" }}><StatusBadge status={c.changeStatus || "STABLE"} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {longitudinal.clinicalDisclaimer && (
                  <p className="text-muted" style={{ margin: "0.65rem 0 0 0", fontSize: "0.76rem" }}>
                    {longitudinal.clinicalDisclaimer}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Upload Medical Report */}
      {activeTab === "upload-medical" && (
        <div className="glass-panel" style={{ padding: "1.75rem", borderRadius: "var(--radius-lg)", maxWidth: "720px" }}>
          <form onSubmit={handleUploadMedical} style={{ display: "grid", gap: "1.1rem" }}>
            <div>
              <label className="form-label">Document Title</label>
              <input
                type="text"
                className="input-field"
                required
                placeholder="e.g. 12-Lead ECG & Echocardiogram Summary"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="form-label">Document Category</label>
              <select className="input-field" value={reportType} onChange={(e) => setReportType(e.target.value)} style={{ width: "100%" }}>
                <option value="LAB_REPORT">Biochemical / Lab Report</option>
                <option value="CLINICAL_NOTE">Consultation Summary</option>
                <option value="DIAGNOSTIC_IMAGING">Imaging / Ultrasound</option>
                <option value="PATHOLOGY">Pathology / Biopsy</option>
              </select>
            </div>
            <div>
              <label className="form-label">Date of Report</label>
              <input type="date" className="input-field" required value={reportDate} onChange={(e) => setReportDate(e.target.value)} style={{ width: "100%" }} />
            </div>
            <div>
              <label className="form-label">Clinical Interpretation &amp; Findings</label>
              <textarea
                className="input-field"
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="form-label">Attach File (PDF, PNG, JPG)</label>
              <input type="file" accept=".pdf,image/*" onChange={(e) => setFile(e.target.files[0])} style={{ width: "100%", padding: "0.5rem 0" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button type="button" className="btn btn-outline" onClick={() => setTab("medical")}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting || !selectedPatientId}>
                <Upload size={16} style={{ marginRight: "0.4rem" }} />
                {submitting ? "Uploading..." : "Save & Attach Document"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: Extract or Add Lab Panel */}
      {activeTab === "add-lab" && (
        <div style={{ display: "grid", gap: "1.5rem", maxWidth: "820px" }}>
          <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)" }}>
            <h3 style={{ margin: "0 0 0.75rem 0" }}>Extract from Lab PDF / Image &amp; Confirm Values</h3>
            {selectedPatientId ? (
              <LabExtractionConfirmPanel
                patientUserId={selectedPatientId}
                onConfirmed={async () => {
                  setFeedback({ type: "success", text: "Extracted laboratory values confirmed and saved for patient." });
                  await loadReportsData();
                  setTab("lab");
                }}
              />
            ) : (
              <p className="text-muted">Select a patient first to extract and confirm laboratory values.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
