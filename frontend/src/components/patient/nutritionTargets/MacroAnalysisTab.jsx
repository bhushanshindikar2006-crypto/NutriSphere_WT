import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { Award, Zap } from "lucide-react";

export default function MacroAnalysisTab({ analysis }) {
  if (!analysis) {
    return (
      <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)", background: "#fff", borderRadius: "14px", border: "1px solid var(--ns-border)" }}>
        No food logs in the last 7 days. Log your meals to see your nutrition analysis.
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem" }}>
        <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "16px", background: "#fff", border: "1px solid var(--ns-border)" }}>
          <h4 style={{ margin: "0 0 1rem 0" }}>7-Day Macronutrient Energy Distribution</h4>
          <div style={{ height: "240px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analysis.macroSplit || []} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value">
                  {(analysis.macroSplit || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: "1.25rem", marginTop: "0.75rem", flexWrap: "wrap" }}>
            {(analysis.macroSplit || []).map((item) => (
              <div key={item.name} style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.85rem" }}>
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: item.color }} />
                <span>{item.name}: <strong>{item.value}%</strong></span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "16px", background: "#fff", border: "1px solid var(--ns-border)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <h4 style={{ margin: "0 0 1.25rem 0" }}>Fiber Intake (7-day average)</h4>
            <div style={{ display: "grid", gap: "1rem" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "0.25rem" }}>
                  <span>Dietary Fiber</span>
                  <strong>{analysis.fiberG} {analysis.fiberTargetG ? `/ ${analysis.fiberTargetG}` : ""} g/day</strong>
                </div>
                {analysis.fiberTargetG > 0 && (
                  <div style={{ height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                    <div style={{ width: `${Math.min(100, (analysis.fiberG / analysis.fiberTargetG) * 100)}%`, height: "100%", background: "#10B981" }} />
                  </div>
                )}
              </div>
              <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--ns-text-muted)" }}>
                Sodium and potassium are not tracked in food logs yet, so only reliably logged fiber and macronutrients are shown here.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "16px", background: "#fff", border: "1px solid var(--ns-border)" }}>
        <h4 style={{ margin: "0 0 1rem 0", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Zap size={20} color="#0284c7" /> Clinical Intake Insights
        </h4>
        <div style={{ display: "grid", gap: "0.75rem" }}>
          {(analysis.insights || []).map((insight, idx) => (
            <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", fontSize: "0.9rem" }}>
              <Award size={18} color="#10B981" style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{insight}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
