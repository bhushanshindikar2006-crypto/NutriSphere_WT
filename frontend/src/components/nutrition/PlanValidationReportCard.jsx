import { useState } from "react";
import { ShieldCheck, AlertTriangle, CheckCircle2, Cpu, BookOpen, ChevronDown, ChevronUp } from "lucide-react";

export function GenerationSourceBadge({ source, model }) {
  const isAi = source === "AI";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.35rem",
        padding: "0.2rem 0.65rem",
        borderRadius: "9999px",
        fontSize: "0.75rem",
        fontWeight: 700,
        background: isAi ? "#eef2ff" : "#ecfdf5",
        color: isAi ? "#4338ca" : "#047857",
        border: `1px solid ${isAi ? "#c7d2fe" : "#a7f3d0"}`,
      }}
    >
      {isAi ? <Cpu size={13} /> : <BookOpen size={13} />}
      {isAi ? "AI Generated" : "Rule-Based Catalog"}
      {model ? ` (${model})` : ""}
    </span>
  );
}

export default function PlanValidationReportCard({ report: rawReport = null, reportJson = null, generationSource = null }) {
  const [showDays, setShowDays] = useState(false);

  let report = rawReport ?? reportJson;
  if (typeof report === "string") {
    try {
      report = JSON.parse(report);
    } catch (_e) {
      report = null;
    }
  }

  if (!report || typeof report !== "object") return null;

  const isClean = report.overallStatus === "PASSED";
  const hasWarnings = report.overallStatus === "WARNINGS";

  return (
    <div
      style={{
        background: "var(--ns-surface)",
        border: `1px solid ${hasWarnings ? "#fecaca" : isClean ? "#bbf7d0" : "#fde68a"}`,
        borderRadius: "12px",
        padding: "1rem 1.25rem",
        marginTop: "0.75rem",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          {hasWarnings ? (
            <AlertTriangle size={18} color="#dc2626" />
          ) : (
            <ShieldCheck size={18} color={isClean ? "#059669" : "#d97706"} />
          )}
          <strong style={{ fontSize: "0.95rem", color: "var(--ns-text)" }}>Post-Generation Safety & Validation Report</strong>
          <span
            style={{
              padding: "0.15rem 0.55rem",
              borderRadius: "9999px",
              fontSize: "0.72rem",
              fontWeight: 700,
              background: hasWarnings ? "#fef2f2" : isClean ? "#ecfdf5" : "#fffbeb",
              color: hasWarnings ? "#b91c1c" : isClean ? "#047857" : "#b45309",
            }}
          >
            {(report.overallStatus || "UNKNOWN").replace(/_/g, " ")}
          </span>
          <GenerationSourceBadge source={generationSource || report.primarySource} />
        </div>

        {Array.isArray(report.dayReports) && report.dayReports.length > 0 && (
          <button
            type="button"
            onClick={() => setShowDays((p) => !p)}
            style={{
              background: "transparent",
              border: "1px solid var(--ns-border)",
              borderRadius: "6px",
              padding: "0.25rem 0.6rem",
              fontSize: "0.78rem",
              fontWeight: 600,
              color: "#0284c7",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.3rem",
              cursor: "pointer",
            }}
          >
            {showDays ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showDays ? "Hide Daily Checks" : `Inspect ${report.dayReports.length} Days`}
          </button>
        )}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
          gap: "0.6rem",
          marginTop: "0.85rem",
          fontSize: "0.8rem",
        }}
      >
        <div style={{ background: "var(--ns-surface-alt)", padding: "0.5rem 0.75rem", borderRadius: "8px" }}>
          <div style={{ color: "var(--ns-text-muted)", fontSize: "0.7rem", fontWeight: 700 }}>PASSED FIRST TRY</div>
          <div style={{ fontWeight: 800, color: "#059669" }}>
            {report.passedDays ?? 0} / {report.totalDays ?? 0} days
          </div>
        </div>
        <div style={{ background: "var(--ns-surface-alt)", padding: "0.5rem 0.75rem", borderRadius: "8px" }}>
          <div style={{ color: "var(--ns-text-muted)", fontSize: "0.7rem", fontWeight: 700 }}>AI RETRIED</div>
          <div style={{ fontWeight: 800, color: "#4338ca" }}>{report.aiRegeneratedDays ?? 0} days</div>
        </div>
        <div style={{ background: "var(--ns-surface-alt)", padding: "0.5rem 0.75rem", borderRadius: "8px" }}>
          <div style={{ color: "var(--ns-text-muted)", fontSize: "0.7rem", fontWeight: 700 }}>RULE-BASED FALLBACK</div>
          <div style={{ fontWeight: 800, color: "#b45309" }}>{report.ruleBasedFallbackDays ?? 0} days</div>
        </div>
        <div style={{ background: "var(--ns-surface-alt)", padding: "0.5rem 0.75rem", borderRadius: "8px" }}>
          <div style={{ color: "var(--ns-text-muted)", fontSize: "0.7rem", fontWeight: 700 }}>TOLERANCE / WINDOW</div>
          <div style={{ fontWeight: 700, color: "var(--ns-text-secondary)" }}>
            ±{Math.round((report.calorieTolerancePct || 0.15) * 100)}% kcal • {report.noRepeatWindowDays || 3}d repeat
          </div>
        </div>
      </div>

      {((report.enforcedAllergens && report.enforcedAllergens.length > 0) ||
        (report.detectedConditions && report.detectedConditions.length > 0)) && (
        <div style={{ marginTop: "0.65rem", display: "flex", gap: "1rem", flexWrap: "wrap", fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>
          {report.enforcedAllergens?.length > 0 && (
            <span>
              <strong>Allergens Blocked:</strong> {report.enforcedAllergens.join(", ")}
            </span>
          )}
          {report.detectedConditions?.length > 0 && (
            <span>
              <strong>Clinical Rules Enforced:</strong> {report.detectedConditions.join(", ")}
            </span>
          )}
        </div>
      )}

      {report.fallbackReason && (
        <div style={{ marginTop: "0.6rem", fontSize: "0.78rem", color: "#92400e", background: "#fffbeb", padding: "0.45rem 0.7rem", borderRadius: "6px" }}>
          <strong>Generation Note:</strong> {report.fallbackReason}
        </div>
      )}

      {Array.isArray(report.globalWarnings) && report.globalWarnings.length > 0 && (
        <ul style={{ margin: "0.5rem 0 0 1.2rem", padding: 0, fontSize: "0.78rem", color: "#991b1b" }}>
          {report.globalWarnings.map((w, idx) => (
            <li key={idx}>{w}</li>
          ))}
        </ul>
      )}

      {showDays && Array.isArray(report.dayReports) && (
        <div style={{ marginTop: "0.75rem", maxHeight: "240px", overflowY: "auto", border: "1px solid var(--ns-border)", borderRadius: "8px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.75rem" }}>
            <thead style={{ background: "var(--ns-surface-alt)", textAlign: "left" }}>
              <tr>
                <th style={{ padding: "0.45rem 0.6rem" }}>Date</th>
                <th style={{ padding: "0.45rem 0.6rem" }}>Source</th>
                <th style={{ padding: "0.45rem 0.6rem" }}>Status</th>
                <th style={{ padding: "0.45rem 0.6rem" }}>Calories</th>
                <th style={{ padding: "0.45rem 0.6rem" }}>Macros (P/C/F)</th>
                <th style={{ padding: "0.45rem 0.6rem" }}>Notes</th>
              </tr>
            </thead>
            <tbody>
              {report.dayReports.map((d, idx) => (
                <tr key={d.date || idx} style={{ borderTop: "1px solid var(--ns-border-subtle)" }}>
                  <td style={{ padding: "0.4rem 0.6rem", fontWeight: 600 }}>{d.date}</td>
                  <td style={{ padding: "0.4rem 0.6rem" }}>{d.daySource}</td>
                  <td style={{ padding: "0.4rem 0.6rem" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", fontWeight: 600 }}>
                      <CheckCircle2 size={12} color={d.status === "PASSED" ? "#059669" : "#d97706"} />
                      {d.status}
                      {d.regenerationAttempts > 0 ? ` (${d.regenerationAttempts} retries)` : ""}
                    </span>
                  </td>
                  <td style={{ padding: "0.4rem 0.6rem" }}>
                    {Math.round(d.actualCalories || 0)} / {Math.round(d.targetCalories || 0)} kcal
                  </td>
                  <td style={{ padding: "0.4rem 0.6rem" }}>
                    {Math.round(d.actualProteinG || 0)}g / {Math.round(d.actualCarbsG || 0)}g / {Math.round(d.actualFatG || 0)}g
                  </td>
                  <td style={{ padding: "0.4rem 0.6rem", color: "var(--ns-text-muted)" }}>
                    {d.residualWarnings?.length > 0
                      ? d.residualWarnings.join("; ")
                      : d.violationsResolved?.length > 0
                        ? `Resolved: ${d.violationsResolved.join("; ")}`
                        : "Clean"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
