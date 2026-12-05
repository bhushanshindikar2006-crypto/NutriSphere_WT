import { 
  Upload, 
  CheckCircle2, 
  AlertCircle,
  X
} from "lucide-react";


export default function UploadBloodReportModal({ handleUploadReport, showUploadModal, setShowUploadModal, uploadLoading, uploadError, uploadSuccess, reportTitle, setReportTitle, reportType, setReportType, reportDate, setReportDate, reportNotes, setReportNotes, setReportFile, biomarkers, setBiomarkers }) {
  return (
    <>
      {/* ============================================================ */}
      {/* MODAL: UPLOAD BLOOD REPORT                                    */}
      {/* ============================================================ */}
      {showUploadModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.65)",
          backdropFilter: "blur(6px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{
            maxWidth: "600px",
            width: "100%",
            maxHeight: "90vh",
            overflowY: "auto",
            padding: "2rem",
            borderRadius: "16px",
            background: "var(--ns-surface)",
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <div style={{ background: "#f0f9ff", padding: "0.5rem", borderRadius: "8px", color: "#0284c7" }}>
                  <Upload size={20} />
                </div>
                <h3 style={{ margin: 0, fontSize: "1.25rem", color: "var(--ns-text)", fontWeight: 800 }}>
                  Upload Diagnostic Blood Report
                </h3>
              </div>
              <button
                onClick={() => setShowUploadModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ns-text-muted)" }}
              >
                <X size={20} />
              </button>
            </div>

            {uploadSuccess && (
              <div style={{
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                color: "#065f46",
                padding: "0.75rem 1rem",
                borderRadius: "10px",
                marginBottom: "1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                fontSize: "0.875rem"
              }}>
                <CheckCircle2 size={18} color="#059669" />
                <span>{uploadSuccess}</span>
              </div>
            )}

            {uploadError && (
              <div style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#991b1b",
                padding: "0.75rem 1rem",
                borderRadius: "10px",
                marginBottom: "1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                fontSize: "0.875rem"
              }}>
                <AlertCircle size={18} color="#dc2626" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleUploadReport} style={{ display: "grid", gap: "1.1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Report Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Complete Blood Count (CBC) & Vitamin Profile"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.85rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.9rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Report Type
                </label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.85rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.9rem",
                    boxSizing: "border-box"
                  }}
                >
                  <option value="LAB_REPORT">General Blood Panel</option>
                  <option value="LIPID">Lipid Profile</option>
                  <option value="METABOLIC">Metabolic Panel (CMP / BMP)</option>
                  <option value="VITAMINS">Vitamin & Micronutrient Screen</option>
                  <option value="THYROID">Thyroid Function (TSH, T3, T4)</option>
                  <option value="DIABETES">Glycemic / HbA1c Panel</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Test Date
                </label>
                <input
                  type="date"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.85rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.9rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Attach Lab Document (PDF / Image)
                </label>
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) => setReportFile(e.target.files[0])}
                  style={{
                    width: "100%",
                    padding: "0.5rem",
                    border: "1px dashed #cbd5e1",
                    borderRadius: "10px",
                    background: "var(--ns-surface-alt)",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "var(--ns-text)", marginBottom: "0.5rem" }}>
                  Key Biomarkers (Auto-feeds AI Deficiency & Longitudinal Progress)
                </label>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--ns-text-muted)", marginBottom: "0.25rem" }}>
                      Fasting Glucose (mg/dL)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 95"
                      value={biomarkers.fastingGlucose}
                      onChange={(e) => setBiomarkers({ ...biomarkers, fastingGlucose: e.target.value })}
                      style={{ width: "100%", padding: "0.6rem 0.85rem", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.85rem", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--ns-text-muted)", marginBottom: "0.25rem" }}>
                      HbA1c (%)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 5.6"
                      value={biomarkers.hba1c}
                      onChange={(e) => setBiomarkers({ ...biomarkers, hba1c: e.target.value })}
                      style={{ width: "100%", padding: "0.6rem 0.85rem", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.85rem", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--ns-text-muted)", marginBottom: "0.25rem" }}>
                      Vitamin D3 (ng/mL)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 28"
                      value={biomarkers.vitaminD}
                      onChange={(e) => setBiomarkers({ ...biomarkers, vitaminD: e.target.value })}
                      style={{ width: "100%", padding: "0.6rem 0.85rem", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.85rem", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--ns-text-muted)", marginBottom: "0.25rem" }}>
                      Vitamin B12 (pg/mL)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 350"
                      value={biomarkers.vitaminB12}
                      onChange={(e) => setBiomarkers({ ...biomarkers, vitaminB12: e.target.value })}
                      style={{ width: "100%", padding: "0.6rem 0.85rem", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.85rem", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--ns-text-muted)", marginBottom: "0.25rem" }}>
                      LDL Cholesterol (mg/dL)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 110"
                      value={biomarkers.ldlCholesterol}
                      onChange={(e) => setBiomarkers({ ...biomarkers, ldlCholesterol: e.target.value })}
                      style={{ width: "100%", padding: "0.6rem 0.85rem", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.85rem", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--ns-text-muted)", marginBottom: "0.25rem" }}>
                      Serum Ferritin (ng/mL)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 65"
                      value={biomarkers.ferritin}
                      onChange={(e) => setBiomarkers({ ...biomarkers, ferritin: e.target.value })}
                      style={{ width: "100%", padding: "0.6rem 0.85rem", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.85rem", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--ns-text-muted)", marginBottom: "0.25rem" }}>
                      Hemoglobin (g/dL)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 14.2"
                      value={biomarkers.hemoglobin}
                      onChange={(e) => setBiomarkers({ ...biomarkers, hemoglobin: e.target.value })}
                      style={{ width: "100%", padding: "0.6rem 0.85rem", border: "1px solid var(--ns-border)", borderRadius: "8px", fontSize: "0.85rem", boxSizing: "border-box" }}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--ns-text-secondary)", marginBottom: "0.35rem" }}>
                  Clinical Notes / Context
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Fasting 10 hours prior to test. Ordered by Doctor."
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.85rem",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  style={{
                    background: "var(--ns-bg-subtle)",
                    border: "none",
                    padding: "0.65rem 1.2rem",
                    borderRadius: "10px",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    color: "var(--ns-text-muted)",
                    cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadLoading}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "0.65rem 1.4rem",
                    borderRadius: "10px",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    cursor: uploadLoading ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem"
                  }}
                >
                  <Upload size={16} />
                  {uploadLoading ? "Uploading & Analyzing..." : "Save & Analyze Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
