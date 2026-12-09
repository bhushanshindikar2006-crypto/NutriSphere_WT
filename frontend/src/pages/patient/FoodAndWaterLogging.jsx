import { useState, useEffect, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Utensils, Droplets, Plus, Trash2, CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react";
import { foodLogService } from "../../services/foodLogService";
import FoodSearch from "../../components/nutrition/FoodSearch";
import WaterLogging from "./WaterLogging";

const toLocalDate = (d = new Date()) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function FoodAndWaterLogging() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "water" ? "water" : "food";
  const [activeTab, setActiveTab] = useState(initialTab);

  const [selectedDate, setSelectedDate] = useState(toLocalDate());
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [form, setForm] = useState({
    foodItemId: null,
    foodName: "",
    mealType: "BREAKFAST",
    quantityG: "150",
    calories: "",
    proteinG: "",
    carbsG: "",
    fatG: "",
    fiberG: "",
    notes: "",
  });

  const loadFoodLogs = useCallback(async (date) => {
    setLoadingLogs(true);
    try {
      const res = await foodLogService.getFoodLogsByDate(date);
      const list = res.data?.data || res.data || [];
      setLogs(Array.isArray(list) ? list : []);
    } catch (_err) {
      setLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    loadFoodLogs(selectedDate);
  }, [selectedDate, loadFoodLogs]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleSelectFood = (item) => {
    const qty = Number(form.quantityG) || 100;
    const factor = qty / 100;
    const cal100 = Number(item.caloriesPer100g ?? item.calories ?? 0);
    const prot100 = Number(item.proteinG ?? 0);
    const carbs100 = Number(item.carbsG ?? 0);
    const fat100 = Number(item.fatG ?? 0);
    const fib100 = Number(item.fiberG ?? 0);

    setForm((prev) => ({
      ...prev,
      foodItemId: item.id || null,
      foodName: item.name || "",
      calories: cal100 ? String(Math.round(cal100 * factor)) : prev.calories,
      proteinG: prot100 ? String(Math.round(prot100 * factor * 10) / 10) : prev.proteinG,
      carbsG: carbs100 ? String(Math.round(carbs100 * factor * 10) / 10) : prev.carbsG,
      fatG: fat100 ? String(Math.round(fat100 * factor * 10) / 10) : prev.fatG,
      fiberG: fib100 ? String(Math.round(fib100 * factor * 10) / 10) : prev.fiberG,
    }));
  };

  const handleLogFood = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setFeedback("");
    if (!form.foodName.trim()) {
      setErrorMsg("Please select or enter a food name.");
      return;
    }
    setSubmitting(true);
    try {
      await foodLogService.logFood({
        foodItemId: form.foodItemId || undefined,
        foodName: form.foodName.trim(),
        mealType: form.mealType,
        logDate: selectedDate,
        quantityG: Number(form.quantityG) || 100,
        calories: Number(form.calories) || 0,
        proteinG: Number(form.proteinG) || 0,
        carbsG: Number(form.carbsG) || 0,
        fatG: Number(form.fatG) || 0,
        fiberG: Number(form.fiberG) || 0,
        notes: form.notes.trim() || undefined,
      });
      setFeedback(`Logged "${form.foodName.trim()}" for ${selectedDate}.`);
      setForm({
        foodItemId: null,
        foodName: "",
        mealType: form.mealType,
        quantityG: "150",
        calories: "",
        proteinG: "",
        carbsG: "",
        fatG: "",
        fiberG: "",
        notes: "",
      });
      await loadFoodLogs(selectedDate);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to log food entry.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (id) => {
    setErrorMsg("");
    try {
      await foodLogService.deleteFoodLog(id);
      await loadFoodLogs(selectedDate);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to delete food log.");
    }
  };

  const totalCalories = logs.reduce((s, l) => s + (Number(l.calories) || 0), 0);

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", display: "grid", gap: "1.25rem", paddingBottom: "3rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.65rem", fontWeight: 800 }}>Log Food &amp; Water</h1>
          <p className="text-muted" style={{ margin: "0.25rem 0 0 0", fontSize: "0.9rem" }}>
            Record your daily meals, snacks, and hydration intake.
          </p>
        </div>
        <Link to="/patient/diet-plan" className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
          <ArrowLeft size={15} /> View Nutrition Plan
        </Link>
      </div>

      {/* Mode Switcher */}
      <div style={{ display: "flex", gap: "0.6rem", borderBottom: "1px solid var(--ns-border)", paddingBottom: "0.75rem" }}>
        <button
          type="button"
          onClick={() => handleTabChange("food")}
          className={`btn ${activeTab === "food" ? "btn-primary" : "btn-outline"}`}
          style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
        >
          <Utensils size={16} /> Log Food
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("water")}
          className={`btn ${activeTab === "water" ? "btn-primary" : "btn-outline"}`}
          style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
        >
          <Droplets size={16} /> Log Water
        </button>
      </div>

      {activeTab === "water" ? (
        <WaterLogging />
      ) : (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          {feedback && (
            <div className="ns-alert ns-alert-success" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <CheckCircle2 size={16} /> <span>{feedback}</span>
            </div>
          )}
          {errorMsg && (
            <div role="alert" style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: "0.75rem 1rem", borderRadius: "10px", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <AlertCircle size={16} /> <span>{errorMsg}</span>
            </div>
          )}

          <div className="ns-card" style={{ display: "grid", gap: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
              <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700 }}>Add Food Entry</h3>
              <input
                type="date"
                className="input-field"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                style={{ width: "auto" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                Search Food Database (optional auto-fill)
              </label>
              <FoodSearch onSelectFood={handleSelectFood} />
            </div>

            <form onSubmit={handleLogFood} style={{ display: "grid", gap: "0.85rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "0.25rem" }}>Food Name *</label>
                  <input
                    type="text"
                    className="input-field"
                    value={form.foodName}
                    onChange={(e) => setForm({ ...form, foodName: e.target.value })}
                    placeholder="e.g., Moong Dal Chilla"
                    required
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "0.25rem" }}>Meal Slot</label>
                  <select
                    className="input-field"
                    value={form.mealType}
                    onChange={(e) => setForm({ ...form, mealType: e.target.value })}
                  >
                    <option value="BREAKFAST">Breakfast</option>
                    <option value="LUNCH">Lunch</option>
                    <option value="SNACK">Snack</option>
                    <option value="DINNER">Dinner</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "0.25rem" }}>Quantity (g)</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className="input-field"
                    value={form.quantityG}
                    onChange={(e) => setForm({ ...form, quantityG: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: "0.65rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, marginBottom: "0.2rem" }}>Calories (kcal) *</label>
                  <input type="number" step="0.1" className="input-field" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} required />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, marginBottom: "0.2rem" }}>Protein (g)</label>
                  <input type="number" step="0.1" className="input-field" value={form.proteinG} onChange={(e) => setForm({ ...form, proteinG: e.target.value })} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, marginBottom: "0.2rem" }}>Carbs (g)</label>
                  <input type="number" step="0.1" className="input-field" value={form.carbsG} onChange={(e) => setForm({ ...form, carbsG: e.target.value })} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, marginBottom: "0.2rem" }}>Fat (g)</label>
                  <input type="number" step="0.1" className="input-field" value={form.fatG} onChange={(e) => setForm({ ...form, fatG: e.target.value })} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, marginBottom: "0.2rem" }}>Fiber (g)</label>
                  <input type="number" step="0.1" className="input-field" value={form.fiberG} onChange={(e) => setForm({ ...form, fiberG: e.target.value })} />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button type="submit" disabled={submitting} className="btn btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                  <Plus size={16} /> {submitting ? "Logging..." : "Log Food Entry"}
                </button>
              </div>
            </form>
          </div>

          <div className="ns-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
              <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700 }}>Food Logs for {selectedDate}</h3>
              <span className="ns-chip ns-chip-info">{Math.round(totalCalories)} kcal total</span>
            </div>
            {loadingLogs ? (
              <p className="text-muted">Loading food logs...</p>
            ) : logs.length === 0 ? (
              <p className="text-muted" style={{ margin: 0 }}>No food entries logged for {selectedDate} yet.</p>
            ) : (
              <div style={{ display: "grid", gap: "0.6rem" }}>
                {logs.map((log) => (
                  <div key={log.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.75rem 1rem", border: "1px solid var(--ns-border)", borderRadius: "10px", background: "var(--ns-surface-alt)" }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{log.foodName}</div>
                      <div className="text-muted" style={{ fontSize: "0.82rem" }}>
                        {log.mealType || "MEAL"} • {log.quantityG || 0}g • {Math.round(log.calories || 0)} kcal
                        {log.proteinG != null ? ` • P: ${log.proteinG}g` : ""}
                        {log.carbsG != null ? ` • C: ${log.carbsG}g` : ""}
                        {log.fatG != null ? ` • F: ${log.fatG}g` : ""}
                      </div>
                    </div>
                    <button type="button" onClick={() => handleDeleteLog(log.id)} className="btn btn-outline btn-sm" aria-label="Delete food log">
                      <Trash2 size={14} color="#ef4444" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
