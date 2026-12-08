import { useState, useEffect } from "react";
import { Save, Sparkles } from "lucide-react";
import api from "../../services/api";

export default function RequirementCalculator() {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [weightKg, setWeightKg] = useState(78.5);
  const [heightCm, setHeightCm] = useState(178);
  const [age, setAge] = useState(32);
  const [gender, setGender] = useState("MALE");
  const [activityLevel, setActivityLevel] = useState(1.55); // Moderate
  const [goal, setGoal] = useState("FAT_LOSS"); // FAT_LOSS, MAINTENANCE, MUSCLE_GAIN
  const [proteinRatio, setProteinRatio] = useState(2.0); // g per kg
  const [serverCalc, setServerCalc] = useState(null);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    api
      .get("/dietitians/patients")
      .then((res) => {
        const list = res.data?.data || res.data || [];
        setPatients(Array.isArray(list) ? list : []);
        if (list.length > 0) {
          setSelectedPatientId(String(list[0].patientUserId || list[0].userId || list[0].id || ""));
        }
      })
      .catch(() => setPatients([]));
  }, []);

  const activityEnum =
    activityLevel <= 1.25 ? "SEDENTARY" :
    activityLevel <= 1.45 ? "LIGHTLY_ACTIVE" :
    activityLevel <= 1.65 ? "MODERATELY_ACTIVE" :
    activityLevel <= 1.8 ? "VERY_ACTIVE" : "EXTRA_ACTIVE";

  const handleCalculateBlueprint = async (targetPid = selectedPatientId) => {
    setCalculating(true);
    setError("");
    try {
      const res = await api.post("/nutrition/requirements/calculate", {
        weightKg: Number(weightKg) || 70,
        heightCm: Number(heightCm) || 170,
        ageYears: Number(age) || 30,
        gender,
        activityLevel: activityEnum,
        goal,
        formula: "MIFFLIN_ST_JEOR",
        patientUserId: targetPid ? Number(targetPid) : null,
      });
      setServerCalc(res.data?.data || res.data || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to calculate ICMR-NIN requirements.");
    } finally {
      setCalculating(false);
    }
  };

  useEffect(() => {
    if (!selectedPatientId) return;
    const p = patients.find((pt) => String(pt.patientUserId || pt.userId || pt.id) === String(selectedPatientId));
    if (p) {
      if (p.weightKg) setWeightKg(p.weightKg);
      if (p.heightCm) setHeightCm(p.heightCm);
      if (p.ageYears) setAge(p.ageYears);
      if (p.gender) setGender(p.gender);
    }
  }, [selectedPatientId, patients]);

  // Live preview fallback while clinician adjusts sliders before clicking Calculate Blueprint
  const bmr =
    serverCalc?.bmr ??
    (gender === "MALE"
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : gender === "FEMALE"
        ? 10 * weightKg + 6.25 * heightCm - 5 * age - 161
        : 10 * weightKg + 6.25 * heightCm - 5 * age - 78);

  const tdee = serverCalc?.tdee ?? bmr * activityLevel;

  let localTargetCalories = tdee;
  if (goal === "FAT_LOSS") localTargetCalories = tdee * 0.8;
  if (goal === "AGGRESSIVE_LOSS") localTargetCalories = tdee * 0.75;
  if (goal === "MUSCLE_GAIN") localTargetCalories = tdee * 1.1;

  const targetCalories = serverCalc?.caloriesTarget ?? localTargetCalories;
  const targetProteinG = serverCalc?.proteinGTarget != null ? Math.round(serverCalc.proteinGTarget) : Math.round(weightKg * proteinRatio);
  const proteinKcal = targetProteinG * 4;
  const targetFatG = serverCalc?.fatGTarget != null ? Math.round(serverCalc.fatGTarget) : Math.round((targetCalories * 0.25) / 9);
  const fatKcal = targetFatG * 9;
  const remainingKcal = Math.max(0, targetCalories - (proteinKcal + fatKcal));
  const targetCarbsG = serverCalc?.carbsGTarget != null ? Math.round(serverCalc.carbsGTarget) : Math.round(remainingKcal / 4);
  const waterTargetMl = serverCalc?.waterMlTarget != null ? Math.round(serverCalc.waterMlTarget) : Math.round(weightKg * 35);

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSaveToPatient = async () => {
    if (!selectedPatientId) {
      setError("Please select an assigned patient before saving targets.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      await api.post("/nutrition/requirements", {
        patientUserId: Number(selectedPatientId),
        caloriesTarget: Math.round(targetCalories),
        proteinGTarget: targetProteinG,
        carbsGTarget: targetCarbsG,
        fatGTarget: targetFatG,
        fiberGTarget: serverCalc?.fiberGTarget ?? null,
        waterMlTarget: waterTargetMl,
        bmr: Math.round(bmr),
        tdee: Math.round(tdee),
        referenceVersion: serverCalc?.referenceVersion ?? null,
        referenceRowId: serverCalc?.referenceRowId ?? null,
        calculationMethod: serverCalc?.calculationMethod ?? "MIFFLIN_ST_JEOR",
        notes: serverCalc?.clinicalRationale || `Mifflin-St Jeor calculation (BMR: ${Math.round(bmr)} kcal, TDEE: ${Math.round(tdee)} kcal, Goal: ${goal})`,
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save nutritional requirements for patient.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>Clinical Nutrition Requirement Calculator</h2>
          <p className="text-muted">
            Evidence-based Mifflin-St Jeor metabolic expenditure and macronutrient partitioning engine.
          </p>
        </div>
        <select
          className="input-field"
          value={selectedPatientId}
          onChange={(e) => setSelectedPatientId(e.target.value)}
          style={{ width: "240px" }}
          aria-label="Select Patient"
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

      {error && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.85rem 1rem", borderRadius: "var(--radius-md)", fontSize: "0.875rem" }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{ background: "rgba(16, 185, 129, 0.15)", color: "#10B981", padding: "1rem", borderRadius: "var(--radius-md)" }}>
          Calculated requirement profile saved to patient record!
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "1.5rem" }}>
        {/* Input Parameters */}
        <div className="glass-panel" style={{ padding: "1.75rem", borderRadius: "var(--radius-lg)", display: "grid", gap: "1rem" }}>
          <h4 style={{ margin: 0 }}>Biometric Inputs</h4>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label className="form-label">Body Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                className="input-field"
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="form-label">Height (cm)</label>
              <input
                type="number"
                className="input-field"
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label className="form-label">Age (years)</label>
              <input
                type="number"
                className="input-field"
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="form-label">Biological Sex</label>
              <select
                className="input-field"
                value={gender}
                onChange={(e) => { setGender(e.target.value); setServerCalc(null); }}
                style={{ width: "100%" }}
              >
                <option value="MALE">Male (+5 kcal)</option>
                <option value="FEMALE">Female (-161 kcal)</option>
                <option value="OTHER">Other / Neutral (-78 kcal)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="form-label">Physical Activity Level (PAL)</label>
            <select
              className="input-field"
              value={activityLevel}
              onChange={(e) => setActivityLevel(Number(e.target.value))}
              style={{ width: "100%" }}
            >
              <option value={1.2}>Sedentary (Desk work, no exercise) - 1.2x</option>
              <option value={1.375}>Light Active (1-3 days light exercise) - 1.375x</option>
              <option value={1.55}>Moderately Active (3-5 days moderate) - 1.55x</option>
              <option value={1.725}>Very Active (6-7 days intense) - 1.725x</option>
              <option value={1.9}>Extra Active (Athletic training twice daily) - 1.9x</option>
            </select>
          </div>

          <div>
            <label className="form-label">Clinical Objective</label>
            <select
              className="input-field"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              style={{ width: "100%" }}
            >
              <option value="FAT_LOSS">Moderate Fat Loss (-20% caloric deficit)</option>
              <option value="AGGRESSIVE_LOSS">Aggressive Fat Loss (-25% caloric deficit)</option>
              <option value="MAINTENANCE">Weight Maintenance & Glycemic Stability</option>
              <option value="MUSCLE_GAIN">Lean Hypertrophy (+10% caloric surplus)</option>
            </select>
          </div>

          <div>
            <label className="form-label">Protein Target (g / kg bodyweight)</label>
            <input
              type="number"
              step="0.1"
              className="input-field"
              value={proteinRatio}
              onChange={(e) => { setProteinRatio(Number(e.target.value)); setServerCalc(null); }}
              style={{ width: "100%" }}
            />
          </div>

          <button
            type="button"
            onClick={() => handleCalculateBlueprint()}
            disabled={calculating}
            className="btn btn-outline"
            style={{ width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: "0.45rem" }}
          >
            <Sparkles size={16} />
            {calculating ? "Running Clinical Blueprint..." : "Calculate ICMR-NIN Clinical Blueprint"}
          </button>
        </div>

        {/* Calculated Results */}
        <div className="glass-panel" style={{ padding: "1.75rem", borderRadius: "var(--radius-lg)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <h4 style={{ margin: "0 0 1.25rem 0", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Sparkles size={18} color="var(--primary)" /> Metabolic Output Targets
            </h4>

            <div style={{ display: "grid", gap: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "0.75rem 1rem", background: "rgba(255, 255, 255, 0.02)", borderRadius: "6px" }}>
                <span className="text-muted">Basal Metabolic Rate (BMR):</span>
                <strong>{Math.round(bmr)} kcal/day</strong>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", padding: "0.75rem 1rem", background: "rgba(255, 255, 255, 0.02)", borderRadius: "6px" }}>
                <span className="text-muted">Total Energy Expenditure (TDEE):</span>
                <strong>{Math.round(tdee)} kcal/day</strong>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", padding: "1rem", background: "rgba(99, 102, 241, 0.1)", borderRadius: "8px", border: "1px solid rgba(99, 102, 241, 0.3)" }}>
                <span style={{ fontWeight: 600 }}>Target Prescribed Calorie Intake:</span>
                <strong style={{ fontSize: "1.25rem", color: "var(--primary)" }}>
                  {Math.round(targetCalories)} kcal/day
                </strong>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem", textAlign: "center" }}>
                <div style={{ background: "rgba(255, 255, 255, 0.02)", padding: "0.75rem 0.5rem", borderRadius: "6px" }}>
                  <span className="text-muted" style={{ fontSize: "0.75rem", display: "block" }}>Protein</span>
                  <strong style={{ color: "#3B82F6" }}>{targetProteinG}g</strong>
                  <span className="text-muted" style={{ fontSize: "0.7rem", display: "block" }}>({Math.round((proteinKcal / targetCalories) * 100)}%)</span>
                </div>
                <div style={{ background: "rgba(255, 255, 255, 0.02)", padding: "0.75rem 0.5rem", borderRadius: "6px" }}>
                  <span className="text-muted" style={{ fontSize: "0.75rem", display: "block" }}>Carbs</span>
                  <strong style={{ color: "#10B981" }}>{targetCarbsG}g</strong>
                  <span className="text-muted" style={{ fontSize: "0.7rem", display: "block" }}>({Math.round(((targetCarbsG * 4) / targetCalories) * 100)}%)</span>
                </div>
                <div style={{ background: "rgba(255, 255, 255, 0.02)", padding: "0.75rem 0.5rem", borderRadius: "6px" }}>
                  <span className="text-muted" style={{ fontSize: "0.75rem", display: "block" }}>Fat</span>
                  <strong style={{ color: "#F59E0B" }}>{targetFatG}g</strong>
                  <span className="text-muted" style={{ fontSize: "0.7rem", display: "block" }}>({Math.round((fatKcal / targetCalories) * 100)}%)</span>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", padding: "0.75rem 1rem", background: "rgba(59, 130, 246, 0.05)", borderRadius: "6px" }}>
                <span className="text-muted">Hydration Baseline Target:</span>
                <strong style={{ color: "#3B82F6" }}>{waterTargetMl} mL/day</strong>
              </div>

              {serverCalc && (
                <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "0.85rem", fontSize: "0.8rem", display: "grid", gap: "0.45rem" }}>
                  <div style={{ fontWeight: 700 }}>
                    Formula &amp; Reference: {serverCalc.formulaUsed || serverCalc.referenceVersion || "Mifflin-St Jeor + ICMR-NIN 2020"}{" "}
                    {serverCalc.referenceRowId ? `(${serverCalc.referenceRowId})` : ""}
                  </div>
                  {serverCalc.inputSummary && (
                    <div className="text-muted"><strong>Inputs Applied:</strong> {serverCalc.inputSummary}</div>
                  )}
                  {serverCalc.sodiumMgTarget != null && (
                    <div><strong>Sodium Guideline:</strong> ≤{Math.round(serverCalc.sodiumMgTarget)} mg/day</div>
                  )}
                  {serverCalc.clinicalRationale && <div className="text-muted">{serverCalc.clinicalRationale}</div>}
                  {Array.isArray(serverCalc.clinicianModifications) && serverCalc.clinicianModifications.length > 0 && (
                    <div style={{ color: "#0369a1", fontWeight: 600 }}>
                      Condition &amp; Lab Modifications: {serverCalc.clinicianModifications.join(" • ")}
                    </div>
                  )}
                  {Array.isArray(serverCalc.clinicalAssumptions) && serverCalc.clinicalAssumptions.length > 0 && (
                    <ul style={{ margin: 0, paddingLeft: "1.1rem", color: "var(--text-muted)" }}>
                      {serverCalc.clinicalAssumptions.map((a, idx) => <li key={idx}>{a}</li>)}
                    </ul>
                  )}
                  {Array.isArray(serverCalc.missingCriticalInputs) && serverCalc.missingCriticalInputs.length > 0 && (
                    <div style={{ color: "#dc2626", fontWeight: 600 }}>
                      Missing Critical Inputs: {serverCalc.missingCriticalInputs.join(", ")}
                    </div>
                  )}
                  {Array.isArray(serverCalc.dataGaps) && serverCalc.dataGaps.length > 0 && (
                    <div style={{ color: "#b45309", fontWeight: 600 }}>
                      Data Gaps: {serverCalc.dataGaps.join(" • ")}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <button
            onClick={handleSaveToPatient}
            className="btn btn-primary"
            disabled={saving}
            style={{ width: "100%", marginTop: "1.5rem", display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem" }}
          >
            <Save size={16} />
            {saving ? "Saving Targets..." : "Apply to Patient Requirement Profile"}
          </button>
        </div>
      </div>
    </div>
  );
}
