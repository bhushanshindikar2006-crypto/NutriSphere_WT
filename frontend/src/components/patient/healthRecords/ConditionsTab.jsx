import { AlertTriangle, CheckCircle2, ChevronRight, Search, Stethoscope } from "lucide-react";
import Card from "../../common/Card";

import { DEFAULT_CONDITIONS } from "../../../data/medicalConditionsData";
export default function ConditionsTab({
  profile,
  conditionsList,
  myConditions,
  searchQuery,
  setSearchQuery,
  selectedCondition,
  setSelectedCondition
}) {
  const effectiveConditions = conditionsList.length > 0 ? conditionsList : DEFAULT_CONDITIONS;
  const filteredConditions = effectiveConditions.filter((c) =>
    c.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.dietaryRestrictions?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const myConditionNames = new Set((myConditions || []).map((mc) => mc.conditionName?.toLowerCase().trim()));

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <Card style={{ padding: "1.25rem", background: "var(--ns-surface)" }}>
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

        <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "0.75rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
          <div>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Flagged Allergies</span>
            <p style={{ margin: "0.2rem 0 0 0", fontWeight: 600, color: "#b91c1c" }}>{profile?.allergies || "None reported"}</p>
          </div>
          <div>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Dietary Preference</span>
            <p style={{ margin: "0.2rem 0 0 0", fontWeight: 600, color: "var(--primary)" }}>{profile?.dietaryPreference || "Vegetarian"}</p>
          </div>
        </div>
      </Card>

      <div style={{ background: "linear-gradient(135deg, rgba(2,132,199,0.08) 0%, rgba(16,185,129,0.06) 100%)", border: "1px solid rgba(2,132,199,0.25)", padding: "1rem 1.25rem", borderRadius: "12px", display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <Stethoscope size={22} color="#0284c7" style={{ flexShrink: 0 }} />
        <div style={{ fontSize: "0.85rem", color: "var(--ns-text-secondary)", lineHeight: 1.5 }}>
          <strong>Clinical Supervision Notice:</strong> NutriSphere maps your diagnosed conditions to personalized dietary protocols. Restrictive diets always require dietitian review and approval before activation.
        </div>
      </div>

      <Card style={{ padding: "1.25rem", background: "var(--ns-surface)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.75rem" }}>
          <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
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

        <div style={{ display: "grid", gap: "0.85rem" }}>
          {filteredConditions.map((cond) => {
            const isExpanded = selectedCondition?.id === cond.id;
            const isActiveForPatient = myConditionNames.has(cond.name?.toLowerCase().trim());
            return (
              <div
                key={cond.id || cond.name}
                style={{
                  border: isExpanded || isActiveForPatient ? "2px solid var(--primary)" : "1px solid var(--border-color)",
                  borderRadius: "10px",
                  padding: "1rem",
                  background: isExpanded ? "rgba(2,132,199,0.02)" : "#fff"
                }}
              >
                <div onClick={() => setSelectedCondition(isExpanded ? null : cond)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", gap: "0.75rem" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                      <h4 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>{cond.name}</h4>
                      {cond.icdCode && <span style={{ fontSize: "0.72rem", background: "var(--ns-bg-subtle)", padding: "0.15rem 0.45rem", borderRadius: "4px", color: "var(--ns-text-muted)" }}>ICD: {cond.icdCode}</span>}
                      <span style={{ fontSize: "0.72rem", background: "rgba(2,132,199,0.08)", color: "var(--primary)", padding: "0.15rem 0.5rem", borderRadius: "4px", fontWeight: 600 }}>{cond.category}</span>
                      {isActiveForPatient && <span style={{ fontSize: "0.72rem", background: "#0284c7", color: "#fff", padding: "0.15rem 0.5rem", borderRadius: "4px", fontWeight: 700 }}>Active in Profile</span>}
                    </div>
                    <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: "0.3rem 0 0 0" }}>{cond.description}</p>
                  </div>
                  <ChevronRight size={18} style={{ transform: isExpanded ? "rotate(90deg)" : "none", transition: "transform 0.15s ease", color: "var(--text-muted)", flexShrink: 0 }} />
                </div>

                {isExpanded && (
                  <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--border-color)", display: "grid", gap: "0.75rem", fontSize: "0.85rem" }}>
                    {cond.dietaryRestrictions && (
                      <div style={{ background: "#f0f9ff", padding: "0.75rem", borderRadius: "6px", border: "1px solid #bae6fd" }}>
                        <strong style={{ color: "#0369a1" }}>Dietary Protocol: </strong>
                        <span>{cond.dietaryRestrictions}</span>
                      </div>
                    )}
                    <div style={{ background: "#fef2f2", padding: "0.75rem", borderRadius: "6px", border: "1px solid #fee2e2" }}>
                      <strong style={{ color: "#991b1b" }}>Foods to Avoid: </strong>
                      <span style={{ color: "#7f1d1d" }}>{cond.foodsToAvoid}</span>
                    </div>
                    <div style={{ background: "#ecfdf5", padding: "0.75rem", borderRadius: "6px", border: "1px solid #d1fae5" }}>
                      <strong style={{ color: "#065f46" }}><CheckCircle2 size={14} style={{ verticalAlign: "middle", marginRight: "4px" }} />Recommended Foods: </strong>
                      <span style={{ color: "#064e3b" }}>{cond.recommendedFoods}</span>
                    </div>
                    {cond.recommendedAlternatives && (
                      <div style={{ background: "#fffbeb", padding: "0.75rem", borderRadius: "6px", border: "1px solid #fde68a" }}>
                        <strong style={{ color: "#92400e" }}>Healthy Swaps: </strong>
                        <span>{cond.recommendedAlternatives}</span>
                      </div>
                    )}
                    {cond.clinicalGuidelines && (
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                        Care Team Guideline: {cond.clinicalGuidelines}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
