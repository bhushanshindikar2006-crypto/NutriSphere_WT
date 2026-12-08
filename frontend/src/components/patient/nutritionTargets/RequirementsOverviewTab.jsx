import { useState } from "react";
import { CheckCircle2, AlertTriangle, HelpCircle, Flame, Droplet, Activity } from "lucide-react";
import PlanValidationReportCard from "../../nutrition/PlanValidationReportCard";

export default function RequirementsOverviewTab({
  reqs,
  activePlan,
  macroSummary,
  macronutrientsList,
  vitaminsList,
  mineralsList,
  validationSummary
}) {
  const [innerTab, setInnerTab] = useState("all");

  const renderStatusBadge = (item) => {
    if (item.unmeasured || item.actual === null || item.actual === undefined) {
      return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", fontSize: "0.72rem", fontWeight: 700, padding: "0.18rem 0.5rem", borderRadius: "9999px", background: "var(--ns-bg-subtle)", color: "var(--ns-text-muted)" }}>
          <HelpCircle size={12} /> Insufficient data
        </span>
      );
    }
    const ratio = item.target > 0 ? (item.actual / item.target) * 100 : 100;
    const isWarn = item.isCeiling ? ratio > 115 : (ratio < 80 || ratio > 130);
    return (
      <span style={{
        display: "inline-flex", alignItems: "center", gap: "0.25rem", fontSize: "0.72rem", fontWeight: 700,
        padding: "0.18rem 0.5rem", borderRadius: "9999px",
        background: isWarn ? "#fef3c7" : "#dcfce7",
        color: isWarn ? "#b45309" : "#15803d"
      }}>
        {isWarn ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
        {Math.round(ratio)}% of target
      </span>
    );
  };

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      {/* Macro Summary Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "1rem" }}>
        <div className="glass-panel" style={{ padding: "1.1rem", borderRadius: "12px", border: "1px solid var(--ns-border)", background: "#fff" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.78rem", color: "var(--ns-text-muted)", fontWeight: 600 }}>
            <Flame size={15} color="#ea580c" /> Daily Energy
          </div>
          <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--ns-text)", marginTop: "0.25rem" }}>
            {macroSummary.calories != null ? (
              <>
                {macroSummary.calories} <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--ns-text-muted)" }}>kcal</span>
              </>
            ) : (
              <span style={{ fontSize: "1rem", color: "var(--ns-text-muted)" }}>Not set</span>
            )}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: "1.1rem", borderRadius: "12px", border: "1px solid var(--ns-border)", background: "#fff" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)", fontWeight: 600 }}>Protein ({macroSummary.proteinPct ?? "—"}%)</div>
          <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#059669", marginTop: "0.25rem" }}>{macroSummary.proteinG != null ? `${macroSummary.proteinG}g` : "Not set"}</div>
        </div>
        <div className="glass-panel" style={{ padding: "1.1rem", borderRadius: "12px", border: "1px solid var(--ns-border)", background: "#fff" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)", fontWeight: 600 }}>Carbs ({macroSummary.carbsPct ?? "—"}%)</div>
          <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#0284c7", marginTop: "0.25rem" }}>{macroSummary.carbsG != null ? `${macroSummary.carbsG}g` : "Not set"}</div>
        </div>
        <div className="glass-panel" style={{ padding: "1.1rem", borderRadius: "12px", border: "1px solid var(--ns-border)", background: "#fff" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)", fontWeight: 600 }}>Healthy Fats ({macroSummary.fatPct ?? "—"}%)</div>
          <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#d97706", marginTop: "0.25rem" }}>{macroSummary.fatG != null ? `${macroSummary.fatG}g` : "Not set"}</div>
        </div>
        <div className="glass-panel" style={{ padding: "1.1rem", borderRadius: "12px", border: "1px solid var(--ns-border)", background: "#fff" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.78rem", color: "var(--ns-text-muted)", fontWeight: 600 }}>
            <Droplet size={15} color="#0284c7" /> Hydration Target
          </div>
          <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#0369a1", marginTop: "0.25rem" }}>
            {macroSummary.waterMl != null ? `${(macroSummary.waterMl / 1000).toFixed(1)}L` : "Not set"}
          </div>
        </div>
      </div>

      {/* Formula & Input Transparency Strip */}
      {(reqs?.formulaUsed || reqs?.inputSummary || (Array.isArray(reqs?.clinicianModifications) && reqs.clinicianModifications.length > 0)) && (
        <div style={{ background: "#f8fafc", border: "1px solid var(--ns-border)", borderRadius: "12px", padding: "1rem 1.15rem", fontSize: "0.82rem", display: "grid", gap: "0.35rem" }}>
          <div style={{ fontWeight: 700, color: "var(--ns-text)" }}>
            Calculation Formula: {reqs.formulaUsed || "Mifflin-St Jeor + ICMR-NIN 2020"}
            {reqs.adjustedByClinician ? " (Clinician Customized)" : ""}
          </div>
          {reqs.inputSummary && (
            <div style={{ color: "var(--ns-text-muted)" }}><strong>Inputs:</strong> {reqs.inputSummary}</div>
          )}
          {reqs.sodiumMgTarget != null && (
            <div style={{ color: "#0369a1" }}><strong>Sodium Ceiling:</strong> ≤{Math.round(reqs.sodiumMgTarget)} mg/day</div>
          )}
          {Array.isArray(reqs.clinicianModifications) && reqs.clinicianModifications.length > 0 && (
            <div style={{ color: "#0369a1" }}>
              <strong>Clinical Modifications:</strong> {reqs.clinicianModifications.join(" • ")}
            </div>
          )}
        </div>
      )}

      {/* Plan Post-Generation Report (Phase A integration) */}
      {activePlan?.validationReport && (
        <PlanValidationReportCard reportJson={activePlan.validationReport} generationSource={activePlan.generationSource} />
      )}

      {/* Automated Nutrient Audit Banner */}
      {validationSummary && (
        <div style={{
          background: validationSummary.isFullyOptimal ? "#f0fdf4" : "#fffbeb",
          border: validationSummary.isFullyOptimal ? "1.5px solid #86efac" : "1.5px solid #fde68a",
          borderRadius: "14px",
          padding: "1.25rem"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              {validationSummary.isFullyOptimal ? <CheckCircle2 size={22} color="#16a34a" /> : <AlertTriangle size={22} color="#d97706" />}
              <div>
                <h3 style={{ margin: 0, fontSize: "1.02rem", fontWeight: 800, color: validationSummary.isFullyOptimal ? "#14532d" : "#78350f" }}>
                  Automated Nutritional Plan Validation & Safety Audit
                </h3>
                <p style={{ margin: "0.15rem 0 0 0", fontSize: "0.82rem", color: validationSummary.isFullyOptimal ? "#166534" : "#92400e" }}>
                  Clinical comparison of active diet plan meals against personalized nutritional targets.
                </p>
              </div>
            </div>
            <span style={{
              padding: "0.35rem 0.85rem", borderRadius: "9999px", fontSize: "0.82rem", fontWeight: 700,
              background: validationSummary.isFullyOptimal ? "#dcfce7" : "#fef3c7",
              color: validationSummary.isFullyOptimal ? "#15803d" : "#b45309"
            }}>
              {validationSummary.compliancePct}% Compliance ({validationSummary.optimalCount}/{validationSummary.totalEvaluated} Balanced)
            </span>
          </div>

          {(validationSummary.deficientItems.length > 0 || validationSummary.excessiveItems.length > 0) && (
            <div style={{ marginTop: "1rem", display: "grid", gap: "0.5rem" }}>
              {validationSummary.deficientItems.map((item, i) => (
                <div key={`def-${i}`} style={{ fontSize: "0.82rem", background: "#fff", padding: "0.6rem 0.85rem", borderRadius: "8px", border: "1px solid #fde68a" }}>
                  <strong>Low {item.name}:</strong> Actual {item.actual} vs Target {item.target} ({item.ratio}%) — <em>{item.remedy}</em>
                </div>
              ))}
              {validationSummary.excessiveItems.map((item, i) => (
                <div key={`exc-${i}`} style={{ fontSize: "0.82rem", background: "#fff", padding: "0.6rem 0.85rem", borderRadius: "8px", border: "1px solid #fecaca" }}>
                  <strong>Elevated {item.name}:</strong> Actual {item.actual} vs Target {item.target} ({item.ratio}%) — <em>{item.remedy}</em>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Inner Filter Pills */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        {[
          { id: "all", label: "All Nutrients (34)" },
          { id: "comparison", label: "ICMR-NIN Matrix" },
          { id: "macros", label: "Macros & Lipids (11)" },
          { id: "vitamins", label: "Vitamins (13)" },
          { id: "minerals", label: "Minerals (10)" }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setInnerTab(tab.id)}
            style={{
              padding: "0.5rem 0.95rem", borderRadius: "8px", border: "none", fontWeight: 600, fontSize: "0.84rem", cursor: "pointer",
              background: innerTab === tab.id ? "#0284c7" : "#f1f5f9",
              color: innerTab === tab.id ? "#ffffff" : "#475569"
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Comparison Matrix */}
      {(innerTab === "all" || innerTab === "comparison") && (
        <div className="ns-card" style={{ overflowX: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Activity size={18} color="var(--ns-primary)" />
              <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700 }}>
                {reqs?.referenceVersion || "ICMR-NIN 2020"} Reference vs Target vs Estimated Actual
              </h3>
            </div>
            {reqs?.referenceRowId && (
              <span className="ns-chip ns-chip-info">
                Row: {reqs.referenceRowId} ({reqs.lifeStageApplied || "ADULT"})
              </span>
            )}
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.84rem" }}>
            <thead>
              <tr>
                <th>Nutrient</th>
                <th>Reference RDA</th>
                <th>Patient Target</th>
                <th>Estimated Actual</th>
                <th>Unit</th>
                <th>Status</th>
                <th>Why It Matters</th>
                <th>Food Sources</th>
              </tr>
            </thead>
            <tbody>
              {(Array.isArray(reqs?.nutrientBreakdown) && reqs.nutrientBreakdown.length > 0
                ? reqs.nutrientBreakdown.map((n) => ({
                    name: n.name,
                    baselineRda: n.referenceValue,
                    target: n.patientTarget,
                    actual: n.estimatedActual,
                    unit: n.unit,
                    isCeiling: n.ceiling,
                    why: n.whyItMatters,
                    sources: n.foodSources
                  }))
                : [...macronutrientsList, ...vitaminsList, ...mineralsList]
              ).map((row, idx) => (
                <tr key={idx}>
                  <td><strong>{row.name}</strong></td>
                  <td className="text-muted">{row.baselineRda ?? "—"}</td>
                  <td style={{ fontWeight: 700, color: "var(--ns-primary)" }}>{row.target ?? "Not set"}</td>
                  <td>
                    {row.actual !== null && row.actual !== undefined
                      ? `${row.actual}`
                      : <span className="text-muted">Insufficient data</span>}
                  </td>
                  <td className="text-muted">{row.unit}</td>
                  <td>{renderStatusBadge(row)}</td>
                  <td style={{ fontSize: "0.78rem", color: "var(--ns-text-secondary)", maxWidth: "220px" }}>{row.why || row.role || row.fn || "—"}</td>
                  <td style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)", maxWidth: "220px" }}>{row.sources || row.remedy || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Structured Laboratory Findings */}
      {Array.isArray(reqs?.structuredLabFindings) && reqs.structuredLabFindings.length > 0 && (
        <div className="ns-card">
          <h3 style={{ margin: "0 0 0.75rem 0", fontSize: "1.02rem", fontWeight: 700 }}>
            Confirmed Laboratory Findings & Nutrient Impact
          </h3>
          <div style={{ display: "grid", gap: "0.6rem" }}>
            {reqs.structuredLabFindings.map((f, idx) => (
              <div key={idx} className="ns-item-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                  <strong>{f.parameterName}: {f.measuredValue} {f.unit} <span className="text-muted">(Ref: {f.referenceRange})</span></strong>
                  <span className={`ns-chip ${f.severity === "NORMAL" ? "ns-chip-success" : "ns-chip-warning"}`}>{f.severity}</span>
                </div>
                <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--ns-text-muted)" }}>{f.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clinical Assumptions & Data Gaps */}
      {((Array.isArray(reqs?.clinicalAssumptions) && reqs.clinicalAssumptions.length > 0) ||
        (Array.isArray(reqs?.dataGaps) && reqs.dataGaps.length > 0)) && (
        <div className="ns-card" style={{ display: "grid", gap: "0.75rem" }}>
          <h3 style={{ margin: 0, fontSize: "1.02rem", fontWeight: 700 }}>Clinical Calculation Assumptions & Data Gaps</h3>
          {Array.isArray(reqs?.clinicalAssumptions) && reqs.clinicalAssumptions.length > 0 && (
            <ul style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.82rem", color: "var(--ns-text-secondary)", display: "grid", gap: "0.25rem" }}>
              {reqs.clinicalAssumptions.map((a, idx) => <li key={`ca-${idx}`}>{a}</li>)}
            </ul>
          )}
          {Array.isArray(reqs?.dataGaps) && reqs.dataGaps.length > 0 && (
            <div style={{ fontSize: "0.82rem", color: "#92400e", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "8px", padding: "0.65rem 0.85rem" }}>
              <strong>Missing Data / Unverified Items:</strong> {reqs.dataGaps.join(" • ")}
            </div>
          )}
        </div>
      )}

      {/* Detailed Nutrient Spectrum Cards */}
      {(innerTab === "all" || innerTab === "macros") && (
        <section style={{ display: "grid", gap: "0.85rem" }}>
          <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700 }}>Macronutrients, Fatty Acids & Hydration</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "0.9rem" }}>
            {macronutrientsList.map((m) => (
              <div key={m.id} style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "12px", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
                  <strong style={{ fontSize: "0.94rem", color: "var(--ns-text)" }}>{m.name}</strong>
                  {renderStatusBadge(m)}
                </div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#0284c7", margin: "0.35rem 0" }}>
                  Target: {m.target != null ? `${m.target} ${m.unit}` : "Not set"}{" "}
                  {m.baselineRda != null && <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--ns-text-muted)" }}>(RDA: {m.baselineRda} {m.unit})</span>}
                </div>
                <p style={{ margin: "0 0 0.35rem 0", fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>{m.role}</p>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#059669" }}><strong>Guidance:</strong> {m.remedy}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {(innerTab === "all" || innerTab === "vitamins") && (
        <section style={{ display: "grid", gap: "0.85rem" }}>
          <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700 }}>Essential Vitamins (13)</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "0.9rem" }}>
            {vitaminsList.map((v) => (
              <div key={v.code} style={{ background: v.isDeficient ? "#fff1f2" : "#fff", border: v.isDeficient ? "1px solid #fecdd3" : "1px solid var(--ns-border)", borderRadius: "12px", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
                  <strong style={{ fontSize: "0.94rem", color: "var(--ns-text)" }}>{v.name}</strong>
                  {renderStatusBadge(v)}
                </div>
                <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0284c7", margin: "0.3rem 0" }}>
                  Target: {v.target != null ? `${v.target} ${v.unit}` : "Not set"}
                </div>
                <p style={{ margin: "0 0 0.3rem 0", fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>{v.fn}</p>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "var(--ns-text-muted)" }}><strong>Sources:</strong> {v.sources}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {(innerTab === "all" || innerTab === "minerals") && (
        <section style={{ display: "grid", gap: "0.85rem" }}>
          <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700 }}>Essential Minerals & Electrolytes (10)</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "0.9rem" }}>
            {mineralsList.map((m) => (
              <div key={m.code} style={{ background: m.isDeficient ? "#fff1f2" : "#fff", border: m.isDeficient ? "1px solid #fecdd3" : "1px solid var(--ns-border)", borderRadius: "12px", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
                  <strong style={{ fontSize: "0.94rem", color: "var(--ns-text)" }}>{m.name}</strong>
                  {renderStatusBadge(m)}
                </div>
                <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0284c7", margin: "0.3rem 0" }}>
                  Target: {m.target != null ? `${m.target} ${m.unit}` : "Not set"}
                </div>
                <p style={{ margin: "0 0 0.3rem 0", fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>{m.fn}</p>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "var(--ns-text-muted)" }}><strong>Sources:</strong> {m.sources}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
