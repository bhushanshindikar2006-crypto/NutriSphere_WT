import { useNavigate } from "react-router-dom";
import { Activity, HeartPulse, PieChart, ShieldAlert, Save, Sparkles, ArrowRight } from "lucide-react";
import { CALCULATOR_CONDITIONS, CALCULATOR_DEFICIENCIES } from "../../../hooks/useNutritionTargets";

export default function BmrCalculatorTab({
  age, setAge, gender, setGender, heightCm, setHeightCm, weightKg, setWeightKg,
  activityLevel, setActivityLevel, healthGoal, setHealthGoal,
  selectedConditions, toggleCondition, selectedDeficiencies, toggleDeficiency,
  hasBodyInputs, calculationResults, applyingTargets, applySuccessMsg, handleApplyTargetsToProfile
}) {
  const navigate = useNavigate();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", maxWidth: "820px", margin: "0 auto" }}>
      <div className="glass-panel" style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem", color: "var(--ns-text)" }}>
          <Activity size={20} color="#0284c7" />
          <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700 }}>Personal Biometrics & Activity</h3>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-muted)", display: "block", marginBottom: "0.35rem" }}>Age (Years):</label>
            <input type="number" min="10" max="110" value={age} onChange={(e) => setAge(Number(e.target.value))} className="form-control" style={{ width: "100%" }} />
          </div>
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-muted)", display: "block", marginBottom: "0.35rem" }}>Biological Sex:</label>
            <select value={gender} onChange={(e) => setGender(e.target.value)} className="form-control" style={{ width: "100%" }}>
              <option value="FEMALE">Female</option>
              <option value="MALE">Male</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-muted)", display: "block", marginBottom: "0.35rem" }}>Height (cm):</label>
            <input type="number" step="0.5" min="80" max="240" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="form-control" style={{ width: "100%" }} />
          </div>
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-muted)", display: "block", marginBottom: "0.35rem" }}>Weight (kg):</label>
            <input type="number" step="0.5" min="30" max="250" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="form-control" style={{ width: "100%" }} />
          </div>
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-muted)", display: "block", marginBottom: "0.35rem" }}>Physical Activity Level:</label>
            <select value={activityLevel} onChange={(e) => setActivityLevel(e.target.value)} className="form-control" style={{ width: "100%" }}>
              <option value="SEDENTARY">Sedentary (Desk work, minimal exercise • 1.2x)</option>
              <option value="LIGHTLY_ACTIVE">Lightly Active (1–3 days/week exercise • 1.375x)</option>
              <option value="MODERATELY_ACTIVE">Moderately Active (3–5 days/week exercise • 1.55x)</option>
              <option value="VERY_ACTIVE">Very Active (6–7 days/week hard exercise • 1.725x)</option>
              <option value="EXTRA_ACTIVE">Extra Active (Athletic training / physical labor • 1.9x)</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--ns-text-muted)", display: "block", marginBottom: "0.35rem" }}>Health & Fitness Goal:</label>
            <select value={healthGoal} onChange={(e) => setHealthGoal(e.target.value)} className="form-control" style={{ width: "100%" }}>
              <option value="FAT_LOSS">Fat Loss (-500 kcal daily deficit)</option>
              <option value="MILD_LOSS">Gradual Weight Loss (-250 kcal daily deficit)</option>
              <option value="MAINTENANCE">Maintenance & Metabolic Health (0 kcal balance)</option>
              <option value="MUSCLE_BUILD">Lean Muscle Building (+300 kcal surplus)</option>
              <option value="WEIGHT_GAIN">Weight Gain & Nutritional Recovery (+500 kcal surplus)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.6rem", color: "var(--ns-text)" }}>
          <HeartPulse size={20} color="#e11d48" />
          <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700 }}>Medical Conditions & Deficiencies</h3>
        </div>
        <p style={{ margin: "0 0 1rem 0", fontSize: "0.82rem", color: "var(--ns-text-muted)" }}>
          Select diagnosed conditions and bloodwork deficiencies to dynamically adapt clinical macro and micronutrient targets.
        </p>
        <div style={{ marginBottom: "1.1rem" }}>
          <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--ns-text-secondary)", display: "block", marginBottom: "0.45rem" }}>Diagnosed Conditions:</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {CALCULATOR_CONDITIONS.map((c) => {
              const isSelected = selectedConditions.includes(c);
              return (
                <button key={c} type="button" onClick={() => toggleCondition(c)} style={{ padding: "0.35rem 0.75rem", borderRadius: "20px", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", border: isSelected ? "1.5px solid #0284c7" : "1px solid var(--ns-border)", background: isSelected ? "#f0f9ff" : "#f8fafc", color: isSelected ? "#0284c7" : "#475569" }}>
                  {isSelected ? "✓ " : "+ "}{c}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--ns-text-secondary)", display: "block", marginBottom: "0.45rem" }}>Clinical Biomarker Deficiencies:</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {CALCULATOR_DEFICIENCIES.map((d) => {
              const isSelected = selectedDeficiencies.includes(d);
              return (
                <button key={d} type="button" onClick={() => toggleDeficiency(d)} style={{ padding: "0.35rem 0.75rem", borderRadius: "20px", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", border: isSelected ? "1.5px solid #e11d48" : "1px solid var(--ns-border)", background: isSelected ? "#fff1f2" : "#f8fafc", color: isSelected ? "#e11d48" : "#475569" }}>
                  {isSelected ? "! " : "+ "}{d}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {!hasBodyInputs ? (
        <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
          Enter your age, height and weight (or complete your profile) to calculate your nutrition requirements.
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <div style={{ background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)", color: "#ffffff", borderRadius: "16px", padding: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <span style={{ fontSize: "0.8rem", textTransform: "uppercase", color: "#e0f2fe", fontWeight: 700 }}>Personalized Daily Target Intake</span>
                <div style={{ fontSize: "2.4rem", fontWeight: 900, lineHeight: 1.1, margin: "0.25rem 0" }}>
                  {calculationResults.targetCalories} <span style={{ fontSize: "1.1rem", fontWeight: 500, color: "#e0f2fe" }}>kcal / day</span>
                </div>
              </div>
              <div style={{ textAlign: "right", background: "rgba(255,255,255,0.15)", padding: "0.6rem 1rem", borderRadius: "12px" }}>
                <div style={{ fontSize: "0.75rem", color: "#e0f2fe" }}>Body Mass Index</div>
                <div style={{ fontSize: "1.25rem", fontWeight: 800 }}>{calculationResults.bmi}</div>
                <div style={{ fontSize: "0.72rem", color: "#bae6fd", fontWeight: 600 }}>{calculationResults.bmiCategory}</div>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "0.75rem", background: "rgba(0,0,0,0.15)", padding: "0.85rem 1rem", borderRadius: "12px" }}>
              <div><div style={{ fontSize: "0.75rem", color: "#bae6fd" }}>BMR:</div><strong>{calculationResults.bmr} kcal</strong></div>
              <div><div style={{ fontSize: "0.75rem", color: "#bae6fd" }}>TDEE:</div><strong>{calculationResults.tdee} kcal</strong></div>
              <div><div style={{ fontSize: "0.75rem", color: "#bae6fd" }}>Hydration:</div><strong>{calculationResults.targetWaterL} L ({calculationResults.targetWaterMl} ml)</strong></div>
            </div>
          </div>

          <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <PieChart size={20} color="#059669" />
                <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700 }}>Calculated Macronutrient Distribution</h3>
              </div>
              <span style={{ fontSize: "0.8rem", color: "var(--ns-text-muted)" }}>Fiber Target: <strong style={{ color: "#059669" }}>{calculationResults.targetFiberG}g / day</strong></span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem" }}>
              <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "1rem", borderRadius: "12px" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#166534" }}>PROTEIN</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#15803d" }}>{calculationResults.targetProteinG}g</div>
                <div style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>{calculationResults.proteinPercent}% energy • {(calculationResults.targetProteinG / (Number(weightKg) || 1)).toFixed(1)}g/kg</div>
              </div>
              <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", padding: "1rem", borderRadius: "12px" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#1e40af" }}>CARBOHYDRATES</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#1d4ed8" }}>{calculationResults.targetCarbsG}g</div>
                <div style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>{calculationResults.carbPercent}% energy • {calculationResults.hasDiabetes ? "Low-GI Complex" : "Balanced"}</div>
              </div>
              <div style={{ background: "#fefce8", border: "1px solid #fef08a", padding: "1rem", borderRadius: "12px" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#854d0e" }}>HEALTHY FATS</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#a16207" }}>{calculationResults.targetFatG}g</div>
                <div style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>{calculationResults.fatPercent}% energy • {calculationResults.hasHighCholesterol ? "Sat Fat <7%" : "MUFA/PUFA"}</div>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.5rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
              <ShieldAlert size={20} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700 }}>Clinical Micronutrient & Electrolyte Targets</h3>
            </div>
            <div style={{ display: "grid", gap: "0.65rem" }}>
              {calculationResults.micronutrients.map((m, idx) => (
                <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "0.75rem", background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border-subtle)", borderRadius: "10px", gap: "1rem" }}>
                  <div>
                    <div style={{ fontWeight: 700, color: "var(--ns-text)", fontSize: "0.86rem" }}>{m.name}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>{m.clinicalNote}</div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, color: "#0284c7", fontSize: "0.9rem" }}>{m.target}</div>
                    <span style={{ fontSize: "0.68rem", fontWeight: 700, padding: "0.1rem 0.4rem", borderRadius: "9999px", background: m.status.includes("DEFICIENCY") || m.status.includes("RESTRICTED") ? "#fee2e2" : "#e0f2fe", color: m.status.includes("DEFICIENCY") || m.status.includes("RESTRICTED") ? "#dc2626" : "#0369a1" }}>
                      {m.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <button type="button" onClick={handleApplyTargetsToProfile} disabled={applyingTargets} className="btn btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                <Save size={16} />
                {applyingTargets ? "Saving Targets..." : "Apply & Save to My Daily Targets"}
              </button>
              {applySuccessMsg && <div style={{ fontSize: "0.82rem", color: "#059669", marginTop: "0.45rem", fontWeight: 600 }}>{applySuccessMsg}</div>}
            </div>
            <button type="button" onClick={() => navigate("/patient/diet-plan")} className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
              <Sparkles size={16} /> Open Diet Plan <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
