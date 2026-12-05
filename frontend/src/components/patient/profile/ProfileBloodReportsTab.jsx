import { 
  Activity, 
  Sparkles, 
  FileText,
  Plus,
  TrendingUp,
  X,
  ChevronDown,
  ChevronUp
} from "lucide-react";


export default function ProfileBloodReportsTab({ activeTab, handleTabChange, handleToggleValues, handleRunAiAnalysis, v, bloodReports, setShowUploadModal, analyzingReportId, selectedAnalysis, setSelectedAnalysis, expandedReportId, reportValues, loadingValuesId }) {
  return (
    <>
      {/* ============================================================ */}
      {/* TAB 3: BLOOD REPORTS & AI (SINGLE COLUMN)                    */}
      {/* ============================================================ */}
      {activeTab === "blood-reports" && (
        <div style={{ maxWidth: "800px", margin: "0 auto", width: "100%", display: "flex", flexDirection: "column", gap: "1.75rem" }}>
          <div className="glass-panel" style={{
            background: "var(--ns-surface)",
            border: "1px solid var(--ns-border)",
            borderRadius: "16px",
            padding: "1.75rem",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <Activity size={22} color="#0284c7" />
                  <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 800, color: "var(--ns-text)" }}>
                    Diagnostic Blood Reports & AI Nutritional Insights
                  </h3>
                </div>
                <p className="text-muted" style={{ margin: "0.3rem 0 0 0", fontSize: "0.85rem" }}>
                  Upload laboratory panels to detect micronutrient deficiencies (Vitamin D, B12, Iron, HbA1c, Lipids) and obtain whole-food recovery plans.
                </p>
              </div>

              <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
                <button
                  onClick={() => handleTabChange("longitudinal")}
                  style={{
                    background: "var(--ns-surface-alt)",
                    border: "1px solid var(--ns-border)",
                    color: "var(--ns-text-secondary)",
                    padding: "0.55rem 1rem",
                    borderRadius: "10px",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem"
                  }}
                >
                  <TrendingUp size={15} color="#10B981" />
                  View Lab Trends
                </button>

                <button
                  onClick={() => setShowUploadModal(true)}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "0.55rem 1.15rem",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    boxShadow: "0 2px 8px rgba(2, 132, 199, 0.25)"
                  }}
                >
                  <Plus size={16} /> Upload Blood Report
                </button>
              </div>
            </div>

            {/* AI Analysis Preview if selected */}
            {selectedAnalysis && (
              <div style={{
                background: "linear-gradient(135deg, rgba(2, 132, 199, 0.08) 0%, rgba(16, 185, 129, 0.04) 100%)",
                border: "1.5px solid #0284c7",
                borderRadius: "12px",
                padding: "1.35rem",
                marginBottom: "1.5rem"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#0284c7", fontWeight: 800, fontSize: "1rem" }}>
                    <Sparkles size={18} /> AI Clinical Deficiency Insights & Food Recommendations
                  </div>
                  <button onClick={() => setSelectedAnalysis(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ns-text-muted)" }}>
                    <X size={18} />
                  </button>
                </div>
                <p style={{ margin: "0 0 0.75rem 0", fontSize: "0.9rem", color: "var(--ns-text)", lineHeight: 1.55 }}>
                  {selectedAnalysis.aiSummary}
                </p>
                {selectedAnalysis.identifiedDeficiencies && (
                  <div style={{ fontSize: "0.85rem", color: "#dc2626", marginBottom: "0.45rem" }}>
                    <strong>Biomarker Alerts:</strong> {selectedAnalysis.identifiedDeficiencies}
                  </div>
                )}
                {selectedAnalysis.recommendedFoodSources && (
                  <div style={{ fontSize: "0.85rem", color: "#059669" }}>
                    🥗 <strong>Target Whole Foods to Restore Balance:</strong> {Array.isArray(selectedAnalysis.recommendedFoodSources) ? selectedAnalysis.recommendedFoodSources.join(", ") : selectedAnalysis.recommendedFoodSources}
                  </div>
                )}
              </div>
            )}

            {/* Reports List */}
            {bloodReports.length === 0 ? (
              <div style={{
                textAlign: "center",
                padding: "3rem 1.5rem",
                background: "var(--ns-surface-alt)",
                borderRadius: "12px",
                border: "1px dashed #cbd5e1"
              }}>
                <FileText size={44} color="#94a3b8" style={{ margin: "0 auto 0.75rem auto" }} />
                <div style={{ fontWeight: 700, color: "var(--ns-text-secondary)", fontSize: "1.05rem" }}>No Blood Reports Uploaded</div>
                <p className="text-muted" style={{ margin: "0.35rem 0 1.25rem 0", fontSize: "0.85rem" }}>
                  Upload your lab results (PDF or images) to detect deficiencies and receive food recommendations.
                </p>
                <button
                  onClick={() => setShowUploadModal(true)}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "0.6rem 1.2rem",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                    cursor: "pointer"
                  }}
                >
                  <Plus size={16} /> Upload First Blood Report
                </button>
              </div>
            ) : (
              <div style={{ display: "grid", gap: "1rem" }}>
                {bloodReports.map((rep) => {
                  const isExpanded = expandedReportId === rep.id;
                  const vals = reportValues[rep.id] || [];
                  const isValsLoading = loadingValuesId === rep.id;

                  return (
                    <div
                      key={rep.id}
                      style={{
                        background: "var(--ns-surface-alt)",
                        border: "1px solid var(--ns-border)",
                        borderRadius: "12px",
                        padding: "1.25rem",
                        display: "grid",
                        gap: "0.75rem"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--ns-text)" }}>
                            {rep.title}
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "var(--ns-text-muted)", display: "flex", gap: "0.75rem", marginTop: "0.25rem", flexWrap: "wrap" }}>
                            <span>📅 {rep.reportDate || "Recent"}</span>
                            <span>• 🏷️ {rep.reportType || "LAB_REPORT"}</span>
                            {rep.fileName && <span>• 📎 {rep.fileName}</span>}
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                          <button
                            onClick={() => handleToggleValues(rep.id)}
                            style={{
                              background: "var(--ns-surface)",
                              border: "1px solid var(--ns-border)",
                              color: "var(--ns-text-muted)",
                              padding: "0.45rem 0.85rem",
                              borderRadius: "8px",
                              fontSize: "0.78rem",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.35rem"
                            }}
                          >
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            {isExpanded ? "Hide Biomarkers" : "View Biomarkers"}
                          </button>

                          <button
                            onClick={() => handleRunAiAnalysis(rep.id)}
                            disabled={analyzingReportId === rep.id}
                            style={{
                              background: "#f0f9ff",
                              border: "1px solid rgba(2, 132, 199, 0.3)",
                              color: "#0284c7",
                              padding: "0.45rem 0.85rem",
                              borderRadius: "8px",
                              fontSize: "0.78rem",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.35rem"
                            }}
                          >
                            <Sparkles size={14} />
                            {analyzingReportId === rep.id ? "Analyzing..." : "Run AI Analysis"}
                          </button>
                        </div>
                      </div>

                      {rep.aiSummary && (
                        <div style={{
                          background: "var(--ns-surface)",
                          padding: "0.85rem",
                          borderRadius: "10px",
                          border: "1px solid var(--ns-border)",
                          fontSize: "0.85rem",
                          color: "var(--ns-text-secondary)"
                        }}>
                          <div style={{ fontWeight: 700, color: "#0284c7", marginBottom: "0.25rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                            <Sparkles size={14} /> AI Clinical Insights:
                          </div>
                          <div style={{ lineHeight: 1.5 }}>{rep.aiSummary}</div>
                          {rep.recommendedFoodSources && (
                            <div style={{ marginTop: "0.4rem", color: "#059669", fontWeight: 700 }}>
                              🥗 Recommended: {rep.recommendedFoodSources}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Expandable Lab Values Table */}
                      {isExpanded && (
                        <div style={{
                          background: "var(--ns-surface)",
                          border: "1px solid var(--ns-border)",
                          borderRadius: "10px",
                          padding: "1rem",
                          marginTop: "0.25rem"
                        }}>
                          <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--ns-text)", marginBottom: "0.6rem" }}>
                            Recorded Biomarker Values:
                          </div>
                          {isValsLoading ? (
                            <div style={{ fontSize: "0.82rem", color: "var(--ns-text-muted)" }}>Loading laboratory parameters...</div>
                          ) : vals.length === 0 ? (
                            <div style={{ fontSize: "0.82rem", color: "var(--ns-text-muted)" }}>
                              No individual numeric parameters entered for this report. Attached file available.
                            </div>
                          ) : (
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.65rem" }}>
                              {vals.map((v, i) => (
                                <div key={i} style={{ background: "var(--ns-surface-alt)", padding: "0.65rem 0.85rem", borderRadius: "8px", border: "1px solid var(--ns-border-subtle)" }}>
                                  <div style={{ fontSize: "0.75rem", color: "var(--ns-text-muted)" }}>{v.parameterName}</div>
                                  <div style={{ fontSize: "0.95rem", fontWeight: 800, color: "var(--ns-text)" }}>
                                    {v.value} {v.unit}
                                  </div>
                                  {v.normalRange && (
                                    <div style={{ fontSize: "0.7rem", color: "#94a3b8" }}>Ref: {v.normalRange}</div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
