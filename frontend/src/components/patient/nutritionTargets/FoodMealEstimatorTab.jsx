import { Calculator, Search, Plus, Trash2, CheckCircle, Utensils, Layers } from "lucide-react";
import { COMMON_QUICK_FOODS } from "../../../hooks/useNutritionTargets";

export default function FoodMealEstimatorTab({
  foodQuery, setFoodQuery, calcQuantity, setCalcQuantity, calcUnit, setCalcUnit,
  calculating, calcResult, calcError, handleCalculateSingle, handleAddCalculatedToMeal,
  mealName, setMealName, mealType, setMealType, mealDate, setMealDate, mealNotes, setMealNotes,
  ingredients, removeIngredient, savingMeal, saveSuccessMsg, handleSaveMealToDiary
}) {
  const totalCalories = ingredients.reduce((s, it) => s + (Number(it.calories) || 0), 0);
  const totalProtein = ingredients.reduce((s, it) => s + (Number(it.proteinG) || 0), 0);
  const totalCarbs = ingredients.reduce((s, it) => s + (Number(it.carbsG) || 0), 0);
  const totalFat = ingredients.reduce((s, it) => s + (Number(it.fatG) || 0), 0);

  return (
    <div style={{ display: "grid", gap: "1.75rem", maxWidth: "820px", margin: "0 auto" }}>
      {/* Single Food Nutrient Estimator */}
      <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", padding: "1.5rem", borderRadius: "16px" }}>
        <h3 style={{ margin: "0 0 1rem 0", fontSize: "1.1rem", fontWeight: 700 }}>Estimate Food Nutrients</h3>
        <form onSubmit={handleCalculateSingle} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label style={{ fontSize: "0.84rem", fontWeight: 600, display: "block", marginBottom: "0.35rem" }}>Food Item Name:</label>
            <input
              type="text"
              value={foodQuery}
              onChange={(e) => setFoodQuery(e.target.value)}
              placeholder="e.g. Paneer, Multigrain Phulka, Moong Dal Khichdi, Poha, Makhana..."
              className="form-control"
              style={{ width: "100%" }}
              required
            />
          </div>

          <div>
            <span style={{ fontSize: "0.75rem", color: "var(--ns-text-muted)", display: "block", marginBottom: "0.4rem" }}>Quick Suggestions:</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {COMMON_QUICK_FOODS.map((cf) => (
                <button
                  key={cf.name}
                  type="button"
                  onClick={() => { setFoodQuery(cf.name); setCalcQuantity(String(cf.defaultQty)); setCalcUnit(cf.defaultUnit); }}
                  style={{
                    background: foodQuery.toLowerCase() === cf.name.toLowerCase() ? "#d1fae5" : "#f8fafc",
                    border: "1px solid var(--ns-border)",
                    borderRadius: "20px",
                    padding: "0.25rem 0.65rem",
                    fontSize: "0.75rem",
                    cursor: "pointer"
                  }}
                >
                  {cf.name} ({cf.defaultQty} {cf.defaultUnit})
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ fontSize: "0.84rem", fontWeight: 600, display: "block", marginBottom: "0.35rem" }}>Quantity:</label>
            <input type="number" step="any" min="0.1" value={calcQuantity} onChange={(e) => setCalcQuantity(e.target.value)} className="form-control" style={{ width: "100%" }} required />
          </div>

          <div>
            <label style={{ fontSize: "0.84rem", fontWeight: 600, display: "block", marginBottom: "0.35rem" }}>Serving Unit:</label>
            <select value={calcUnit} onChange={(e) => setCalcUnit(e.target.value)} className="form-control" style={{ width: "100%" }}>
              <option value="pieces">Pieces / Units</option>
              <option value="slices">Slices</option>
              <option value="g">Grams (g)</option>
              <option value="ml">Milliliters (ml)</option>
              <option value="tbsp">Tablespoons (tbsp)</option>
              <option value="cups">Cups</option>
              <option value="handful">Handful</option>
            </select>
          </div>

          {calcError && <div style={{ color: "#dc2626", fontSize: "0.85rem" }}>{calcError}</div>}

          <button type="submit" disabled={calculating || !foodQuery.trim()} className="btn btn-primary" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem" }}>
            <Calculator size={18} />
            {calculating ? "Calculating..." : "Calculate Nutrition"}
          </button>
        </form>

        {calcResult && (
          <div style={{ marginTop: "1.25rem", paddingTop: "1.25rem", borderTop: "1px solid var(--ns-border)", display: "grid", gap: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <div>
                <h4 style={{ margin: 0, textTransform: "capitalize" }}>{calcResult.foodName}</h4>
                <span style={{ fontSize: "0.8rem", color: "var(--ns-text-muted)" }}>
                  Portion: {calcResult.quantity} {calcResult.unit} ({calcResult.calculatedGrams || 100}g)
                </span>
              </div>
              <div style={{ textAlign: "right" }}>
                <strong style={{ fontSize: "1.4rem", color: "#0284c7" }}>{calcResult.calories}</strong> <span style={{ fontSize: "0.75rem", color: "var(--ns-text-muted)" }}>kcal</span>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem", textAlign: "center" }}>
              <div style={{ background: "#ecfdf5", padding: "0.65rem", borderRadius: "8px" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--ns-text-muted)", display: "block" }}>Protein</span>
                <strong style={{ color: "#059669" }}>{calcResult.proteinG}g</strong>
              </div>
              <div style={{ background: "#eff6ff", padding: "0.65rem", borderRadius: "8px" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--ns-text-muted)", display: "block" }}>Carbs</span>
                <strong style={{ color: "#0284c7" }}>{calcResult.carbsG}g</strong>
              </div>
              <div style={{ background: "#fefce8", padding: "0.65rem", borderRadius: "8px" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--ns-text-muted)", display: "block" }}>Fats</span>
                <strong style={{ color: "#d97706" }}>{calcResult.fatG}g</strong>
              </div>
            </div>
            <button type="button" onClick={() => handleAddCalculatedToMeal()} className="btn btn-outline" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.45rem" }}>
              <Plus size={16} /> Add to Meal Builder
            </button>
          </div>
        )}
      </div>

      {/* Ingredient Meal Builder */}
      <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", padding: "1.5rem", borderRadius: "16px", display: "grid", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Layers size={18} color="#0284c7" />
          <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700 }}>Ingredient Meal Builder ({ingredients.length})</h3>
        </div>

        {ingredients.length === 0 ? (
          <div style={{ textAlign: "center", padding: "1.5rem", color: "var(--ns-text-muted)" }}>
            <Search size={28} style={{ opacity: 0.45, marginBottom: "0.5rem" }} />
            <p style={{ margin: 0, fontSize: "0.86rem" }}>Calculate a food item above and click &quot;Add to Meal Builder&quot; to assemble a custom meal.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "0.6rem" }}>
            {ingredients.map((ing) => (
              <div key={ing.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", borderRadius: "8px", padding: "0.75rem 1rem" }}>
                <div>
                  <strong style={{ fontSize: "0.92rem", textTransform: "capitalize", display: "block" }}>{ing.foodName}</strong>
                  <span style={{ fontSize: "0.75rem", color: "var(--ns-text-muted)" }}>
                    {ing.quantity} {ing.unit} ({ing.grams}g) • P: {ing.proteinG}g | C: {ing.carbsG}g | F: {ing.fatG}g
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <strong style={{ color: "#0284c7" }}>{ing.calories} kcal</strong>
                  <button type="button" onClick={() => removeIngredient(ing.id)} style={{ background: "transparent", border: "none", color: "#ef4444", cursor: "pointer" }} aria-label="Remove ingredient">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ background: "var(--ns-surface-alt)", borderRadius: "10px", padding: "0.85rem 1rem", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
          <span>Total: <strong>{totalCalories} kcal</strong></span>
          <span style={{ fontSize: "0.84rem", color: "var(--ns-text-muted)" }}>P: <strong>{totalProtein.toFixed(1)}g</strong> • C: <strong>{totalCarbs.toFixed(1)}g</strong> • F: <strong>{totalFat.toFixed(1)}g</strong></span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          <div>
            <label style={{ fontSize: "0.84rem", fontWeight: 600, display: "block", marginBottom: "0.35rem" }}>Custom Meal Name:</label>
            <input type="text" value={mealName} onChange={(e) => setMealName(e.target.value)} placeholder="e.g. High-Protein Moong Chilla, Khichdi with Dahi" className="form-control" style={{ width: "100%" }} />
          </div>
          <div>
            <label style={{ fontSize: "0.84rem", fontWeight: 600, display: "block", marginBottom: "0.35rem" }}>Meal Type:</label>
            <select value={mealType} onChange={(e) => setMealType(e.target.value)} className="form-control" style={{ width: "100%" }}>
              <option value="BREAKFAST">Breakfast</option>
              <option value="LUNCH">Lunch</option>
              <option value="DINNER">Dinner</option>
              <option value="SNACK">Snack</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: "0.84rem", fontWeight: 600, display: "block", marginBottom: "0.35rem" }}>Diary Date:</label>
            <input type="date" value={mealDate} onChange={(e) => setMealDate(e.target.value)} className="form-control" style={{ width: "100%" }} />
          </div>
          <div>
            <label style={{ fontSize: "0.84rem", fontWeight: 600, display: "block", marginBottom: "0.35rem" }}>Preparation Notes:</label>
            <textarea value={mealNotes} onChange={(e) => setMealNotes(e.target.value)} placeholder="Optional recipe notes..." className="form-control" rows={2} style={{ width: "100%" }} />
          </div>

          {saveSuccessMsg && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#059669", fontSize: "0.85rem", fontWeight: 600 }}>
              <CheckCircle size={16} /> <span>{saveSuccessMsg}</span>
            </div>
          )}

          <button type="button" onClick={handleSaveMealToDiary} disabled={savingMeal || ingredients.length === 0} className="btn btn-primary" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem" }}>
            <Utensils size={18} />
            {savingMeal ? "Logging to Food Diary..." : "Save Meal to Food Diary"}
          </button>
        </div>
      </div>
    </div>
  );
}
