import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react";
import api from "../../services/api";
import { formatISODate } from "../../utils/dateUtils";

export default function CreateDietPlan() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPatientId = searchParams.get("patientId") || "";

  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState(preselectedPatientId);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(formatISODate(new Date()));
  const [endDate, setEndDate] = useState(() =>
    formatISODate(new Date(Date.now() + 86400000 * 30))
  );
  const [dailyCaloriesTarget, setDailyCaloriesTarget] = useState(2000);
  const [dailyProteinTarget, setDailyProteinTarget] = useState(75);
  const [dailyCarbsTarget, setDailyCarbsTarget] = useState(250);
  const [dailyFatTarget, setDailyFatTarget] = useState(55);
  const [dailyWaterTarget, setDailyWaterTarget] = useState(2500);
  const [planStatus, setPlanStatus] = useState("PENDING_REVIEW");
  const [notes, setNotes] = useState("");

  const [meals, setMeals] = useState([
    { mealType: "BREAKFAST", time: "08:00 AM", targetCalories: 420, description: "Moong Dal Chilla with Mint Chutney" },
    { mealType: "LUNCH", time: "01:00 PM", targetCalories: 620, description: "Yellow Dal Tadka, Brown Rice & Seasonal Sabzi" },
    { mealType: "DINNER", time: "07:30 PM", targetCalories: 520, description: "Jowar Bhakri, Bhindi Sabzi & Fresh Dahi" },
    { mealType: "SNACK", time: "04:30 PM", targetCalories: 240, description: "Roasted Makhana & Soaked Almonds" },
  ]);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await api.get("/dietitians/patients");
        const list = res.data?.data || res.data || [];
        setPatients(list);
        if (!patientId && list.length > 0) {
          setPatientId(String(list[0].patientUserId || list[0].userId || list[0].id || ""));
        }
      } catch (err) {
        console.error("Failed to load dietitian patients", err);
      }
    };
    fetchPatients();
  }, [patientId]);

  useEffect(() => {
    if (!patientId) return;
    api
      .get(`/nutrition/requirements/patient/${patientId}/detailed`)
      .then((res) => {
        const r = res.data?.data || res.data;
        if (r) {
          if (r.caloriesTarget) setDailyCaloriesTarget(Math.round(r.caloriesTarget));
          if (r.proteinGTarget) setDailyProteinTarget(Math.round(r.proteinGTarget));
          if (r.carbsGTarget) setDailyCarbsTarget(Math.round(r.carbsGTarget));
          if (r.fatGTarget) setDailyFatTarget(Math.round(r.fatGTarget));
          if (r.waterMlTarget) setDailyWaterTarget(Math.round(r.waterMlTarget));
        }
      })
      .catch(() => { /* patient may not have saved requirements yet */ });
  }, [patientId]);

  const handleAddMeal = () => {
    setMeals([
      ...meals,
      { mealType: "SNACK", time: "03:00 PM", targetCalories: 200, description: "" },
    ]);
  };

  const handleRemoveMeal = (idx) => {
    setMeals(meals.filter((_, i) => i !== idx));
  };

  const handleMealChange = (idx, field, val) => {
    setMeals(meals.map((m, i) => (i === idx ? { ...m, [field]: val } : m)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const payload = {
        patientUserId: Number(patientId),
        patientId: Number(patientId),
        title: name,
        name,
        startDate,
        endDate,
        targetCalories: Number(dailyCaloriesTarget),
        dailyCaloriesTarget: Number(dailyCaloriesTarget),
        targetProteinG: Number(dailyProteinTarget),
        dailyProteinTarget: Number(dailyProteinTarget),
        targetCarbsG: Number(dailyCarbsTarget),
        dailyCarbsTarget: Number(dailyCarbsTarget),
        targetFatG: Number(dailyFatTarget),
        dailyFatTarget: Number(dailyFatTarget),
        targetWaterMl: Number(dailyWaterTarget),
        dailyWaterTarget: Number(dailyWaterTarget),
        notes,
        meals,
        status: planStatus,
      };

      await api.post("/nutrition/diet-plans", payload);
      navigate("/dietitian/plans");
    } catch (err) {
      console.error("Failed to create diet plan", err);
      setErrorMsg(err.response?.data?.message || "Failed to create diet plan. Please check patient selection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <button
        onClick={() => navigate("/dietitian/plans")}
        className="btn btn-outline"
        style={{ width: "fit-content", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
      >
        <ArrowLeft size={16} /> Back to Plans
      </button>

      <h2>Create Clinical Diet Plan</h2>

      {errorMsg && (
        <div style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#ef4444", padding: "1rem", borderRadius: "8px", fontSize: "0.9rem" }}>
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1.5rem" }}>
        {/* Core Plan Details */}
        <div className="glass-panel" style={{ padding: "1.75rem", borderRadius: "var(--radius-lg)", display: "grid", gap: "1rem" }}>
          <h4 style={{ margin: 0 }}>Plan & Patient Assignment</h4>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label className="form-label">Assign to Patient</label>
              <select
                className="input-field"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                style={{ width: "100%" }}
                required
              >
                {patients.map((p) => {
                  const pid = p.patientUserId || p.userId || p.id;
                  return (
                    <option key={pid} value={pid}>
                      {p.patientName || `${p.firstName || ""} ${p.lastName || ""}`.trim() || `Patient #${pid}`} (ID: #{pid})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="form-label">Plan Title</label>
              <input
                type="text"
                className="input-field"
                required
                placeholder="e.g. Phase 1 Glycemic Control Plan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label className="form-label">Start Date</label>
              <input
                type="date"
                className="input-field"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="form-label">End Date</label>
              <input
                type="date"
                className="input-field"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
          </div>

          <div>
            <label className="form-label">Initial Review Status</label>
            <select
              className="input-field"
              value={planStatus}
              onChange={(e) => setPlanStatus(e.target.value)}
              style={{ width: "100%" }}
            >
              <option value="PENDING_REVIEW">Pending Review (Recommended — Review Before Activation)</option>
              <option value="APPROVED">Approved Immediately (Dietitian Clinical Sign-off)</option>
            </select>
          </div>

          <div>
            <label className="form-label">Clinical Directives & Instructions</label>
            <textarea
              className="input-field"
              rows={2}
              placeholder="Guidelines for patient regarding hydration, meal spacing, and food quality..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>
        </div>

        {/* Nutritional Targets */}
        <div className="glass-panel" style={{ padding: "1.75rem", borderRadius: "var(--radius-lg)", display: "grid", gap: "1rem" }}>
          <h4 style={{ margin: 0 }}>Daily Prescribed Targets</h4>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "1rem" }}>
            <div>
              <label className="form-label">Calories (kcal)</label>
              <input
                type="number"
                className="input-field"
                required
                value={dailyCaloriesTarget}
                onChange={(e) => setDailyCaloriesTarget(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="form-label">Protein (g)</label>
              <input
                type="number"
                className="input-field"
                required
                value={dailyProteinTarget}
                onChange={(e) => setDailyProteinTarget(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="form-label">Carbs (g)</label>
              <input
                type="number"
                className="input-field"
                required
                value={dailyCarbsTarget}
                onChange={(e) => setDailyCarbsTarget(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="form-label">Fat (g)</label>
              <input
                type="number"
                className="input-field"
                required
                value={dailyFatTarget}
                onChange={(e) => setDailyFatTarget(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="form-label">Water (mL)</label>
              <input
                type="number"
                className="input-field"
                required
                value={dailyWaterTarget}
                onChange={(e) => setDailyWaterTarget(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
          </div>
        </div>

        {/* Meal Slots */}
        <div className="glass-panel" style={{ padding: "1.75rem", borderRadius: "var(--radius-lg)", display: "grid", gap: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h4 style={{ margin: 0 }}>Meal Slots Schedule ({meals.length})</h4>
            <button
              type="button"
              onClick={handleAddMeal}
              className="btn btn-sm btn-outline"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
            >
              <Plus size={14} /> Add Meal Slot
            </button>
          </div>

          <div style={{ display: "grid", gap: "1rem" }}>
            {meals.map((meal, idx) => (
              <div
                key={idx}
                style={{
                  background: "rgba(255, 255, 255, 0.02)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "var(--radius-md)",
                  padding: "1rem",
                  display: "grid",
                  gap: "0.75rem",
                }}
              >
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: "0.75rem", alignItems: "center" }}>
                  <select
                    className="input-field"
                    value={meal.mealType}
                    onChange={(e) => handleMealChange(idx, "mealType", e.target.value)}
                  >
                    <option value="BREAKFAST">Breakfast</option>
                    <option value="MORNING_SNACK">Morning Snack</option>
                    <option value="LUNCH">Lunch</option>
                    <option value="AFTERNOON_SNACK">Afternoon Snack</option>
                    <option value="DINNER">Dinner</option>
                    <option value="EVENING_SNACK">Evening Snack</option>
                  </select>

                  <input
                    type="text"
                    className="input-field"
                    placeholder="Time (e.g. 08:00 AM)"
                    value={meal.time}
                    onChange={(e) => handleMealChange(idx, "time", e.target.value)}
                  />

                  <input
                    type="number"
                    className="input-field"
                    placeholder="Calories budget"
                    value={meal.targetCalories}
                    onChange={(e) => handleMealChange(idx, "targetCalories", e.target.value)}
                  />

                  <button
                    type="button"
                    onClick={() => handleRemoveMeal(idx)}
                    style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", padding: "0.5rem" }}
                    title="Remove Meal"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <input
                  type="text"
                  className="input-field"
                  placeholder="Meal items / instructions (e.g. Grilled salmon, quinoa, greens)..."
                  value={meal.description}
                  onChange={(e) => handleMealChange(idx, "description", e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "1rem" }}>
          <button type="button" className="btn btn-outline" onClick={() => navigate("/dietitian/plans")}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ padding: "0.75rem 2rem" }}>
            <Save size={16} style={{ marginRight: "0.4rem" }} />
            {loading ? "Activating Plan..." : "Publish & Prescribe Diet Plan"}
          </button>
        </div>
      </form>
    </div>
  );
}
