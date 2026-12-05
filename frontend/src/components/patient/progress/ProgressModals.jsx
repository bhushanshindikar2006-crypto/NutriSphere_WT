import {
  Scale, Droplet,
  X
} from "lucide-react";

const MACRO_COLORS = { protein: "#0284c7", carbs: "#0ea5e9", fat: "#6366f1", fiber: "#10b981" };
const PIE_COLORS = ["#0284c7", "#0ea5e9", "#6366f1"];

export default function ProgressModals({
  todayStr, periodPreset, startDate, setStartDate, endDate, setEndDate, analytics, loading, error, refreshing,
  calorieView, setCalorieView, selectedMacro, setSelectedMacro, adherenceTrendView, setAdherenceTrendView,
  hydrationView, setHydrationView, showWeightHistory, setShowWeightHistory, selectedHeatmapDay, setSelectedHeatmapDay,
  weightModalOpen, setWeightModalOpen, editingWeightId, setEditingWeightId, weightForm, setWeightForm, submittingWeight,
  waterModalOpen, setWaterModalOpen, waterForm, setWaterForm, submittingWater, deleteConfirmId, setDeleteConfirmId, deletingWeight,
  handleSelectPreset, loadAnalytics, handleSaveWeight, handleOpenEditWeight, handleDeleteWeight, handleSaveWater,
  calorieTrendData, macroTrendData, hydrationTrendData, activityTrendData, macroPieData, weightTrendData
}) {
  return (
    <>
      {weightModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "460px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-main)" }}>
                <Scale size={20} color="var(--primary)" />
                {editingWeightId ? "Edit Weight Entry" : "Record Weight Measurement"}
              </h3>
              <button
                type="button"
                onClick={() => setWeightModalOpen(false)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveWeight} style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Body Weight (kg) <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="20"
                  max="350"
                  required
                  className="input-field"
                  placeholder="e.g. 70.5"
                  value={weightForm.weightKg}
                  onChange={(e) => setWeightForm((prev) => ({ ...prev, weightKg: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Measurement Date <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="date"
                  required
                  max={todayStr}
                  className="input-field"
                  value={weightForm.measurementDate}
                  onChange={(e) => setWeightForm((prev) => ({ ...prev, measurementDate: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Clinical Note / Circumstance (Optional)
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Morning weigh-in before breakfast"
                  value={weightForm.notes}
                  onChange={(e) => setWeightForm((prev) => ({ ...prev, notes: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div className="ns-form-single">
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                    Waist Circumference (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    className="input-field"
                    placeholder="e.g. 84"
                    value={weightForm.waistCm}
                    onChange={(e) => setWeightForm((prev) => ({ ...prev, waistCm: e.target.value }))}
                    style={{ width: "100%" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                    Hip Circumference (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    className="input-field"
                    placeholder="e.g. 98"
                    value={weightForm.hipCm}
                    onChange={(e) => setWeightForm((prev) => ({ ...prev, hipCm: e.target.value }))}
                    style={{ width: "100%" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setWeightModalOpen(false)}
                  className="btn btn-outline"
                  disabled={submittingWeight}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingWeight}
                >
                  {submittingWeight ? "Saving..." : editingWeightId ? "Update Entry" : "Save Weigh-in"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: Log Water */}
      {/* ========================================================= */}
      {waterModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "440px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-main)" }}>
                <Droplet size={20} color="var(--primary)" /> Log Water Intake
              </h3>
              <button
                type="button"
                onClick={() => setWaterModalOpen(false)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveWater} style={{ display: "grid", gap: "0.85rem" }}>
              {/* Quick Volume Selectors */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.4rem" }}>
                  Quick Volume Select
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.4rem" }}>
                  {[250, 500, 750, 1000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setWaterForm((prev) => ({ ...prev, amountMl: amt }))}
                      style={{
                        background: waterForm.amountMl === amt ? "var(--primary, #0284c7)" : "#f8fafc",
                        color: waterForm.amountMl === amt ? "#ffffff" : "var(--text-main)",
                        border: "1px solid var(--border-color)",
                        borderRadius: "6px",
                        padding: "0.45rem 0.25rem",
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        cursor: "pointer"
                      }}
                    >
                      {amt >= 1000 ? `${amt / 1000}L` : `${amt}ml`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Water Volume (ml) <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="number"
                  step="50"
                  min="50"
                  max="5000"
                  required
                  className="input-field"
                  value={waterForm.amountMl}
                  onChange={(e) => setWaterForm((prev) => ({ ...prev, amountMl: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Date <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="date"
                  required
                  max={todayStr}
                  className="input-field"
                  value={waterForm.logDate}
                  onChange={(e) => setWaterForm((prev) => ({ ...prev, logDate: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Post-workout hydration"
                  value={waterForm.notes}
                  onChange={(e) => setWaterForm((prev) => ({ ...prev, notes: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setWaterModalOpen(false)}
                  className="btn btn-outline"
                  disabled={submittingWater}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingWater}
                >
                  {submittingWater ? "Logging..." : "Add Water"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: Delete Confirm */}
      {/* ========================================================= */}
      {deleteConfirmId && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "400px", background: "var(--ns-surface)", padding: "1.5rem", borderRadius: "12px" }}>
            <h4 style={{ margin: "0 0 0.5rem 0", fontSize: "1.1rem", fontWeight: 700, color: "#b91c1c" }}>
              Delete Weight Entry?
            </h4>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", margin: "0 0 1rem 0" }}>
              Are you sure you want to remove this measurement? This action cannot be undone.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="btn btn-outline"
                disabled={deletingWeight}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteWeight}
                className="btn"
                style={{ background: "#ef4444", color: "#ffffff", fontWeight: 700 }}
                disabled={deletingWeight}
              >
                {deletingWeight ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
