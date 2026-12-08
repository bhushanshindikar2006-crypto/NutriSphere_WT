import { 
  Sparkles, 
  X, 
  Utensils,
  Search
} from "lucide-react";


export default function DietPlanActionModals({ todayStr, handleGenerate30DayPlan, handleSaveAddFood, targetCalories, profile, genModalOpen, setGenModalOpen, genStartDate, setGenStartDate, genMode, setGenMode, addFoodModalOpen, setAddFoodModalOpen, editingLogId, foodSearchQuery, setFoodSearchQuery, searchResults, setSearchResults, searchingFoods, setSelectedFoodItem, addFoodForm, setAddFoodForm, calcPreview, savingAddFood, SERVING_UNITS, MEAL_CATEGORIES }) {
  return (
    <>
      {/* ============================================================== */}
      {/* MODAL 1: 30-DAY AI PLAN GENERATION MODAL */}
      {/* ============================================================== */}
      {genModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "520px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Sparkles size={20} color="var(--primary)" />
                <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--text-main)", margin: 0 }}>
                  Generate My 30-Day Diet Plan
                </h3>
              </div>
              <button 
                onClick={() => setGenModalOpen(false)} 
                className="btn btn-outline" 
                style={{ padding: "0.25rem", borderRadius: "50%" }}
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>
              Synthesizes your health biomarkers, allergies, medical conditions, and Indian regional cuisine variety into a validated 30-day nutrition calendar (requiring dietitian approval).
            </p>

            <div style={{ display: "grid", gap: "1rem" }}>
              {/* Profile Readiness Warning if missing critical fields */}
              {profile && profile.profileComplete === false && Array.isArray(profile.missingCriticalFields) && profile.missingCriticalFields.length > 0 && (
                <div role="alert" style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", padding: "0.75rem 0.9rem", color: "#991b1b", fontSize: "0.82rem" }}>
                  <strong>Profile Incomplete — Generation Blocked:</strong> Missing {profile.missingCriticalFields.join(", ")}. Complete these fields in My Profile first.
                </div>
              )}

              {/* Generation Engine Mode */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.35rem" }}>
                  Generation Method
                </label>
                <select
                  className="input-field"
                  style={{ width: "100%" }}
                  value={genMode}
                  onChange={(e) => setGenMode(e.target.value)}
                >
                  <option value="AI">AI Personalized 30-Day Engine (3-Day Batched, OpenAI Key Required)</option>
                  <option value="RULE_BASED">Rule-Based ICMR-NIN Clinical Catalog Engine</option>
                </select>
                <span style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginTop: "0.25rem", display: "block" }}>
                  {genMode === "AI"
                    ? "Strictly invokes the configured AI provider across 10 incremental 3-day batches and saves partial days safely."
                    : "Deterministically constructs 30 non-repeating days from verified ICMR-NIN Indian therapeutic meal templates."}
                </span>
              </div>

              {/* Start Date Picker */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.35rem" }}>
                  Calendar Start Date
                </label>
                <input
                  type="date"
                  className="input-field"
                  style={{ width: "100%" }}
                  value={genStartDate}
                  onChange={(e) => setGenStartDate(e.target.value)}
                  min={todayStr}
                  required
                />
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem", display: "block" }}>
                  A full 30-day calendar schedule will be created starting {genStartDate}.
                </span>
              </div>

              {/* Patient Profile Context Snapshot */}
              <div style={{ background: "var(--ns-surface-alt)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--border-color)", fontSize: "0.8rem", color: "var(--ns-text-muted)" }}>
                <div style={{ fontWeight: 700, marginBottom: "0.3rem", color: "var(--text-main)" }}>
                  Verified Patient Context:
                </div>
                <div>• Dietary Preference: <strong>{profile?.dietaryPreference || "Not specified"}</strong></div>
                <div>• Health Conditions: <strong>{profile?.diagnosedConditions || "None reported"}</strong></div>
                <div>• Allergies: <strong>{profile?.allergies || "None reported"}</strong></div>
                <div>• Daily Energy Target: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{targetCalories != null ? `${Math.round(targetCalories)} kcal` : "Calculated automatically"}</strong></div>
              </div>

              {/* Modal Actions */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setGenModalOpen(false)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleGenerate30DayPlan}
                  disabled={Boolean(profile && profile.profileComplete === false && profile.missingCriticalFields?.length > 0)}
                  className="btn btn-primary"
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
                >
                  <Sparkles size={16} />
                  {genMode === "RULE_BASED" ? "Generate Rule-Based Plan" : "Generate 30-Day AI Plan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: ADD / EDIT EXTRA FOOD CONSUMPTION */}
      {/* ============================================================== */}
      {addFoodModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "520px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "var(--radius-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Utensils size={18} color="var(--primary)" />
                {editingLogId ? "Edit Food Entry" : "Add Food Entry"}
              </h3>
              <button 
                onClick={() => setAddFoodModalOpen(false)} 
                className="btn btn-outline" 
                style={{ padding: "0.25rem", borderRadius: "50%" }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveAddFood} style={{ display: "grid", gap: "0.85rem" }}>
              {/* Food Search Input */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                  Food Item Name
                </label>
                <div style={{ position: "relative" }}>
                  <Search size={15} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Almonds"
                    style={{ paddingLeft: "2.2rem", width: "100%" }}
                    value={foodSearchQuery}
                    onChange={(e) => {
                      setFoodSearchQuery(e.target.value);
                      setAddFoodForm(prev => ({ ...prev, foodName: e.target.value }));
                      setSelectedFoodItem(null);
                    }}
                    required
                  />
                </div>

                {/* Live Search Results Dropdown */}
                {searchingFoods && (
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                    Searching ICMR-NIN food database...
                  </div>
                )}
                {searchResults.length > 0 && (
                  <div style={{
                    marginTop: "0.35rem",
                    border: "1px solid var(--border-color)",
                    borderRadius: "6px",
                    maxHeight: "150px",
                    overflowY: "auto",
                    background: "var(--ns-surface)",
                    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)"
                  }}>
                    {searchResults.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          setSelectedFoodItem(item);
                          setFoodSearchQuery(item.name);
                          setAddFoodForm(prev => ({ ...prev, foodName: item.name }));
                          setSearchResults([]);
                        }}
                        style={{
                          padding: "0.5rem 0.75rem",
                          borderBottom: "1px solid var(--ns-border-subtle)",
                          cursor: "pointer",
                          fontSize: "0.82rem",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center"
                        }}
                        className="hover:bg-slate-50"
                      >
                        <span style={{ fontWeight: 600, color: "var(--text-main)" }}>{item.name}</span>
                        <span style={{ fontSize: "0.72rem", color: item.caloriesPer100g ? "var(--primary)" : "var(--text-muted)", fontWeight: item.caloriesPer100g ? 700 : 400 }}>
                          {item.caloriesPer100g ? `${Math.round(item.caloriesPer100g)} kcal/100g` : item.category}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quantity and Serving Unit */}
              <div className="ns-form-single">
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className="input-field"
                    placeholder="e.g. 25"
                    style={{ width: "100%" }}
                    value={addFoodForm.quantity}
                    onChange={(e) => setAddFoodForm(prev => ({ ...prev, quantity: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                    Serving Unit
                  </label>
                  <select
                    className="input-field"
                    style={{ width: "100%" }}
                    value={addFoodForm.unit}
                    onChange={(e) => setAddFoodForm(prev => ({ ...prev, unit: e.target.value }))}
                    required
                  >
                    <option value="" disabled>Select unit</option>
                    {SERVING_UNITS.map(u => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Category and Time */}
              <div className="ns-form-single">
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                    Meal Category
                  </label>
                  <select
                    className="input-field"
                    style={{ width: "100%" }}
                    value={addFoodForm.mealType}
                    onChange={(e) => setAddFoodForm(prev => ({ ...prev, mealType: e.target.value }))}
                    required
                  >
                    <option value="" disabled>Select meal category</option>
                    {MEAL_CATEGORIES.map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                    Time of Intake
                  </label>
                  <input
                    type="time"
                    className="input-field"
                    style={{ width: "100%" }}
                    value={addFoodForm.logTime || ""}
                    onChange={(e) => setAddFoodForm(prev => ({ ...prev, logTime: e.target.value }))}
                  />
                </div>
              </div>

              {/* Live Nutrition Calculation Preview */}
              {calcPreview && (
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "0.65rem 0.85rem", borderRadius: "8px", fontSize: "0.8rem", color: "#166534" }}>
                  <div style={{ fontWeight: 700, marginBottom: "0.2rem", display: "flex", justifyContent: "space-between" }}>
                    <span>Calculated Nutrition (<strong style={{ color: "var(--primary)" }}>{calcPreview.calculatedGrams}g</strong>):</span>
                    <span style={{ color: "#15803d" }}>{calcPreview.unmatched ? "Estimated" : "ICMR-NIN Verified"}</span>
                  </div>
                  <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", fontWeight: 600 }}>
                    <span style={{ color: "var(--primary)", fontWeight: 700 }}>{Math.round(calcPreview.calories)} kcal</span>
                    <span>Protein: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{calcPreview.proteinG}g</strong></span>
                    <span>Carbs: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{calcPreview.carbsG}g</strong></span>
                    <span>Fat: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{calcPreview.fatG}g</strong></span>
                    <span>Fiber: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{calcPreview.fiberG}g</strong></span>
                  </div>
                </div>
              )}

              {/* Optional Notes */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. With evening tea"
                  className="input-field"
                  style={{ width: "100%" }}
                  value={addFoodForm.notes}
                  onChange={(e) => setAddFoodForm(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setAddFoodModalOpen(false)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddFood}
                  className="btn btn-primary"
                >
                  {savingAddFood ? "Saving..." : (editingLogId ? "Update Entry" : "Save Food Entry")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
