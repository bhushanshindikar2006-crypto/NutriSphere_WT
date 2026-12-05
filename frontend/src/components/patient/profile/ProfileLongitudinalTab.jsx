import { 
  Sparkles, 
  Upload, 
  Calendar, 
  CheckCircle2,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  AlertTriangle,
  ShieldCheck
} from "lucide-react";


export default function ProfileLongitudinalTab({ activeTab, improvedCount, longitudinalData, setShowUploadModal }) {
  return (
    <>
      {/* ============================================================ */}
      {/* TAB 4: LONGITUDINAL LAB TRENDS (SINGLE COLUMN)               */}
      {/* ============================================================ */}
      {activeTab === "longitudinal" && (
        <div style={{ maxWidth: "800px", margin: "0 auto", width: "100%", display: "flex", flexDirection: "column", gap: "1.75rem" }}>
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ background: "rgba(16, 185, 129, 0.12)", padding: "0.5rem", borderRadius: "10px", color: "#10B981" }}>
                  <TrendingUp size={24} />
                </div>
                <h2 style={{ margin: 0, fontSize: "1.35rem", fontWeight: 800, color: "var(--ns-text)" }}>
                  Longitudinal Blood Report Comparison & AI Progress
                </h2>
              </div>
              <p className="text-muted" style={{ margin: "0.35rem 0 0 0", fontSize: "0.88rem" }}>
                Visual delta tracking of your consecutive blood panels across consultations. AI correlates biomarker improvements with your daily diet logs and medications.
              </p>
            </div>

            <button
              onClick={() => setShowUploadModal(true)}
              style={{
                background: "#0284c7",
                color: "#ffffff",
                border: "none",
                padding: "0.6rem 1.2rem",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "0.85rem",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem"
              }}
            >
              <Upload size={16} /> Upload Follow-up Report
            </button>
          </div>

          {!longitudinalData || !longitudinalData.comparisons || longitudinalData.comparisons.length === 0 ? (
            <div className="glass-panel" style={{
              background: "var(--ns-surface)",
              border: "1px solid var(--ns-border)",
              borderRadius: "16px",
              padding: "3.5rem 2rem",
              textAlign: "center",
              display: "grid",
              gap: "1.25rem",
              placeItems: "center"
            }}>
              <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "rgba(2, 132, 199, 0.12)", color: "#0284c7", display: "grid", placeItems: "center" }}>
                <Upload size={32} />
              </div>
              <div style={{ maxWidth: "540px" }}>
                <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1.25rem", color: "var(--ns-text)" }}>
                  Single or No Blood Reports Recorded Yet
                </h3>
                <p className="text-muted" style={{ margin: 0, fontSize: "0.92rem", lineHeight: 1.55 }}>
                  Longitudinal comparison requires consecutive blood panels (baseline and follow-up). Upload your latest test to automatically track AI-correlated improvements over time.
                </p>
              </div>
              <button
                onClick={() => setShowUploadModal(true)}
                style={{
                  background: "#0284c7",
                  color: "#ffffff",
                  border: "none",
                  padding: "0.65rem 1.35rem",
                  borderRadius: "10px",
                  fontWeight: 700,
                  fontSize: "0.88rem",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}
              >
                <Upload size={18} /> Upload Blood Report
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "1.5rem" }}>
              {/* Comparison Date Banner */}
              <div className="glass-panel" style={{
                background: "var(--ns-surface)",
                border: "1px solid var(--ns-border)",
                borderRadius: "14px",
                padding: "1.25rem 1.5rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", flexWrap: "wrap" }}>
                  {longitudinalData?.previousReportDate ? (
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <Calendar size={16} color="#64748b" />
                        <span style={{ fontSize: "0.85rem", color: "var(--ns-text-muted)" }}>Previous Baseline Panel:</span>
                        <strong style={{ color: "var(--ns-text)" }}>{longitudinalData.previousReportDate}</strong>
                      </div>
                      <span style={{ color: "#94a3b8" }}>➔</span>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <Calendar size={16} color="#10B981" />
                        <span style={{ fontSize: "0.85rem", color: "var(--ns-text-muted)" }}>Latest Follow-up Panel:</span>
                        <strong style={{ color: "#10B981" }}>{longitudinalData.latestReportDate}</strong>
                      </div>
                    </>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                      <Calendar size={16} color="#0284c7" />
                      <span style={{ fontSize: "0.85rem", color: "var(--ns-text-muted)" }}>Baseline Panel Recorded:</span>
                      <strong style={{ color: "#0284c7" }}>{longitudinalData.latestReportDate || "Active"}</strong>
                    </div>
                  )}
                </div>

                <div style={{
                  background: improvedCount > 0 ? "#ecfdf5" : "#f0f9ff",
                  color: improvedCount > 0 ? "#059669" : "#0284c7",
                  border: improvedCount > 0 ? "1px solid #a7f3d0" : "1px solid rgba(2, 132, 199, 0.25)",
                  padding: "0.4rem 0.85rem",
                  borderRadius: "9999px",
                  fontSize: "0.82rem",
                  fontWeight: 700
                }}>
                  {improvedCount > 0 ? `✨ ${improvedCount} Biomarkers Improved` : `${longitudinalData?.comparisons?.length || 0} Biomarkers Monitored`}
                </div>
              </div>

              {/* Patient Friendly Summary Card */}
              <div className="glass-panel" style={{
                background: "linear-gradient(135deg, rgba(16, 185, 129, 0.06) 0%, rgba(2, 132, 199, 0.04) 100%)",
                border: "1.5px solid rgba(16, 185, 129, 0.35)",
                borderRadius: "16px",
                padding: "1.75rem"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#059669", fontWeight: 800, fontSize: "1.1rem", marginBottom: "0.5rem" }}>
                  <Sparkles size={20} /> AI Progress Analysis & Patient Explanation
                </div>
                <p style={{ margin: "0 0 1rem 0", fontSize: "0.95rem", color: "var(--ns-text)", lineHeight: 1.6 }}>
                  {longitudinalData?.patientFriendlyInsights}
                </p>

                {/* AI Correlation with Diet */}
                {longitudinalData?.aiDietCorrelation && (
                  <div style={{
                    background: "var(--ns-surface)",
                    padding: "1rem",
                    borderRadius: "10px",
                    border: "1px solid var(--ns-border)",
                    marginBottom: "1rem"
                  }}>
                    <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#0284c7", marginBottom: "0.3rem" }}>
                      🥗 Correlation with Your Daily Diet & Medication Records:
                    </div>
                    <div style={{ fontSize: "0.88rem", color: "var(--ns-text-secondary)", lineHeight: 1.5 }}>
                      {longitudinalData.aiDietCorrelation}
                    </div>
                  </div>
                )}

                {/* Improvements Checklist */}
                {longitudinalData?.nutritionalImprovements && longitudinalData.nutritionalImprovements.length > 0 && (
                  <div style={{ display: "grid", gap: "0.5rem" }}>
                    {longitudinalData.nutritionalImprovements.map((imp, idx) => (
                      <div key={idx} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.88rem", color: "#059669", fontWeight: 600 }}>
                        <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                        <span>{imp}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Biomarker Trend Cards */}
              <div style={{ display: "grid", gap: "1.25rem" }}>
                <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 800, color: "var(--ns-text)" }}>
                  Biomarker Trend Breakdown
                </h3>
                {(longitudinalData?.comparisons || []).map((item, idx) => {
                  const isImproved = item.changeStatus === "IMPROVED";
                  const isWorsened = item.changeStatus === "WORSENED";
                  const isNewDeficiency = item.changeStatus === "NEW_DEFICIENCY";

                  return (
                    <div
                      key={idx}
                      className="glass-panel"
                      style={{
                        background: "var(--ns-surface)",
                        padding: "1.5rem",
                        borderRadius: "14px",
                        border: isImproved
                          ? "1.5px solid #a7f3d0"
                          : isWorsened
                          ? "1.5px solid #fecaca"
                          : "1px solid var(--ns-border)",
                        display: "grid",
                        gap: "1rem",
                        boxShadow: "0 2px 4px rgba(0,0,0,0.03)"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
                        <div>
                          <h4 style={{ margin: "0 0 0.25rem 0", fontSize: "1.15rem", fontWeight: 800, color: "var(--ns-text)" }}>
                            {item.parameterName}
                          </h4>
                          <span style={{ fontSize: "0.8rem", color: "var(--ns-text-muted)" }}>Target Reference Range: {item.normalRange}</span>
                        </div>

                        {/* Status Badge */}
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                          {isImproved && (
                            <span style={{ background: "#ecfdf5", color: "#059669", border: "1px solid #a7f3d0", padding: "0.35rem 0.85rem", borderRadius: "9999px", fontSize: "0.8rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                              <ArrowUpRight size={16} /> IMPROVED VALUE
                            </span>
                          )}
                          {isWorsened && (
                            <span style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca", padding: "0.35rem 0.85rem", borderRadius: "9999px", fontSize: "0.8rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                              <ArrowDownRight size={16} /> WORSENED VALUE
                            </span>
                          )}
                          {isNewDeficiency && (
                            <span style={{ background: "#fffbeb", color: "#d97706", border: "1px solid #fde68a", padding: "0.35rem 0.85rem", borderRadius: "9999px", fontSize: "0.8rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                              <AlertTriangle size={16} /> NEW DEFICIENCY
                            </span>
                          )}
                          {!isImproved && !isWorsened && !isNewDeficiency && (
                            <span style={{ background: "#f0f9ff", color: "#0284c7", border: "1px solid rgba(2, 132, 199, 0.3)", padding: "0.35rem 0.85rem", borderRadius: "9999px", fontSize: "0.8rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                              <Minus size={16} /> STABLE BASELINE
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Visual Value Progression Bar */}
                      <div style={{
                        display: "grid",
                        gridTemplateColumns: "1fr auto 1fr",
                        alignItems: "center",
                        gap: "1rem",
                        background: "var(--ns-surface-alt)",
                        padding: "0.85rem 1.25rem",
                        borderRadius: "10px",
                        border: "1px solid var(--ns-border-subtle)"
                      }}>
                        <div>
                          <span className="text-muted" style={{ fontSize: "0.75rem", display: "block" }}>Previous Test</span>
                          <strong style={{ fontSize: "1.1rem", color: "var(--ns-text-muted)" }}>{item.previousValue || "--"} {item.unit}</strong>
                        </div>

                        <div style={{ textAlign: "center", color: isImproved ? "#059669" : "#dc2626", fontWeight: 800, fontSize: "0.95rem" }}>
                          ➔
                        </div>

                        <div>
                          <span className="text-muted" style={{ fontSize: "0.75rem", display: "block" }}>Latest Test</span>
                          <strong style={{ fontSize: "1.1rem", color: isImproved ? "#059669" : "#0f172a" }}>{item.latestValue || "--"} {item.unit}</strong>
                        </div>
                      </div>

                      {/* AI Possible Reason Explanation */}
                      {item.aiPossibleExplanation && (
                        <div style={{ fontSize: "0.86rem", color: "var(--ns-text-secondary)", lineHeight: 1.5 }}>
                          🔍 <strong>AI Nutritional Explanation:</strong> {item.aiPossibleExplanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Clinical Disclaimer */}
              <div style={{
                background: "#f0f9ff",
                border: "1px solid rgba(2, 132, 199, 0.25)",
                padding: "1.25rem",
                borderRadius: "12px",
                display: "flex",
                alignItems: "flex-start",
                gap: "0.75rem"
              }}>
                <ShieldCheck size={20} color="#0284c7" style={{ flexShrink: 0, marginTop: "0.15rem" }} />
                <div style={{ fontSize: "0.82rem", color: "var(--ns-text-muted)", lineHeight: 1.5 }}>
                  <strong>Clinical Supervision Disclaimer:</strong> {longitudinalData?.clinicalDisclaimer || "AI longitudinal correlations are for educational reference. Consult your physician or registered dietitian before making changes to medications or clinical therapies."}
                  {longitudinalData?.clinicalDoctorNotes && (
                    <div style={{ marginTop: "0.4rem", color: "var(--ns-text)" }}>
                      {longitudinalData.clinicalDoctorNotes}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
