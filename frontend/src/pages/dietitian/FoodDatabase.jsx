import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../../context/AuthContext";
import { Heart, Plus, Trash2 } from "lucide-react";
import api from "../../services/api";
import { foodService } from "../../services/foodService";
import FoodSearch from "../../components/nutrition/FoodSearch";
import FoodCard from "../../components/nutrition/FoodCard";

export default function FoodDatabase() {
  const { user } = useContext(AuthContext);
  const canManage = user?.role === "ADMIN" || user?.role === "DIETITIAN";
  const isAdmin = user?.role === "ADMIN";

  const [selectedFood, setSelectedFood] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [favorites, setFavorites] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [form, setForm] = useState({
    name: "",
    category: "Grains",
    caloriesPer100g: "",
    proteinG: "",
    carbsG: "",
    fatG: "",
    fiberG: "",
    source: "IFCT_2017",
    sourceVersion: "IFCT-2017-v1",
  });

  const loadFavorites = () => {
    api.get("/food/favorites").then((res) => setFavorites(res.data?.data || [])).catch(() => {});
  };

  const loadCatalog = () => {
    setCatalogLoading(true);
    foodService.searchFoods("", undefined, 0, 50)
      .then((res) => {
        const raw = res.data?.data || res.data;
        const list = Array.isArray(raw) ? raw : (raw?.content || []);
        setCatalog(list);
      })
      .catch(() => setCatalog([]))
      .finally(() => setCatalogLoading(false));
  };

  useEffect(() => {
    loadFavorites();
    loadCatalog();
  }, []);

  const handleToggleFavorite = async (food) => {
    if (!food?.id) return;
    setErrorMsg("");
    try {
      const isFav = favorites.some((f) => f.id === food.id);
      if (isFav) {
        await api.delete(`/food/${food.id}/favorite`);
        setFeedback(`Removed "${food.name}" from favorites.`);
      } else {
        await api.post(`/food/${food.id}/favorite`);
        setFeedback(`Saved "${food.name}" to favorites.`);
      }
      loadFavorites();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to update favorites.");
    }
  };

  const handleCreateFood = async (e) => {
    e.preventDefault();
    setFeedback("");
    setErrorMsg("");
    try {
      const res = await api.post("/food", {
        ...form,
        caloriesPer100g: Number(form.caloriesPer100g),
        proteinG: Number(form.proteinG || 0),
        carbsG: Number(form.carbsG || 0),
        fatG: Number(form.fatG || 0),
        fiberG: Number(form.fiberG || 0),
      });
      setSelectedFood(res.data?.data || null);
      setShowAddForm(false);
      setForm({ name: "", category: "Grains", caloriesPer100g: "", proteinG: "", carbsG: "", fatG: "", fiberG: "", source: "IFCT_2017", sourceVersion: "IFCT-2017-v1" });
      setFeedback("Food item added to catalog.");
      loadCatalog();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to add food item to catalog.");
    }
  };

  const handleDeactivateFood = async (foodId) => {
    setErrorMsg("");
    try {
      await api.delete(`/food/${foodId}`);
      setSelectedFood(null);
      setFeedback("Food item deactivated from active catalog.");
      loadCatalog();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to deactivate food item.");
    }
  };

  return (
    <div style={{ maxWidth: "1050px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: 0 }}>Clinical Food &amp; Nutrient Database</h2>
          <p className="text-muted" style={{ margin: "0.25rem 0 0 0" }}>
            Authenticated therapeutic foods with source/version provenance (IFCT-2017 &amp; USDA FDC).
          </p>
        </div>
        {canManage && (
          <button type="button" className="btn btn-primary" onClick={() => setShowAddForm((s) => !s)}>
            <Plus size={16} /> Add Food Item
          </button>
        )}
      </div>

      {errorMsg && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "8px", fontSize: "0.875rem" }}>
          {errorMsg}
        </div>
      )}

      {feedback && <div className="ns-alert ns-alert-success">{feedback}</div>}

      {showAddForm && canManage && (
        <form onSubmit={handleCreateFood} className="ns-card" style={{ display: "grid", gap: "0.75rem" }}>
          <h4 style={{ margin: 0 }}>New Food Composition Entry</h4>
          <input type="text" className="input-field" placeholder="Food Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input type="text" className="input-field" placeholder="Category (e.g. Grains, Pulses, Vegetables)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "0.5rem" }}>
            <input type="number" step="0.1" className="input-field" placeholder="kcal / 100g *" value={form.caloriesPer100g} onChange={(e) => setForm({ ...form, caloriesPer100g: e.target.value })} required />
            <input type="number" step="0.1" className="input-field" placeholder="Protein g" value={form.proteinG} onChange={(e) => setForm({ ...form, proteinG: e.target.value })} />
            <input type="number" step="0.1" className="input-field" placeholder="Carbs g" value={form.carbsG} onChange={(e) => setForm({ ...form, carbsG: e.target.value })} />
            <input type="number" step="0.1" className="input-field" placeholder="Fat g" value={form.fatG} onChange={(e) => setForm({ ...form, fatG: e.target.value })} />
            <input type="number" step="0.1" className="input-field" placeholder="Fiber g" value={form.fiberG} onChange={(e) => setForm({ ...form, fiberG: e.target.value })} />
          </div>
          <div style={{ display: "flex", gap: "0.6rem" }}>
            <button type="submit" className="btn btn-primary btn-sm">Save Entry</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAddForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="ns-card">
        <h4 style={{ margin: "0 0 1rem 0" }}>Live Database Search</h4>
        <FoodSearch onSelectFood={setSelectedFood} />
      </div>

      {selectedFood && (
        <div className="ns-card" style={{ borderLeft: "4px solid var(--primary)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
            <div>
              <span className="ns-chip ns-chip-info">
                {selectedFood.source || "IFCT_2017"} ({selectedFood.sourceVersion || "IFCT-2017-v1"})
              </span>
              <h3 style={{ margin: "0.5rem 0 0.25rem 0" }}>{selectedFood.name}</h3>
              {selectedFood.brand && <span className="text-muted">{selectedFood.brand}</span>}
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button type="button" onClick={() => handleToggleFavorite(selectedFood)} className="btn btn-sm btn-outline">
                <Heart size={14} color="#ef4444" />
                {favorites.some((f) => f.id === selectedFood.id) ? "Favorited" : "Favorite"}
              </button>
              {isAdmin && (
                <button type="button" onClick={() => handleDeactivateFood(selectedFood.id)} className="btn btn-sm btn-outline">
                  <Trash2 size={14} color="#ef4444" /> Deactivate
                </button>
              )}
              <button type="button" onClick={() => setSelectedFood(null)} className="btn btn-sm btn-outline">Clear</button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "1rem", textAlign: "center", background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "8px" }}>
            <div>
              <span className="text-muted" style={{ fontSize: "0.75rem", display: "block" }}>Calories (per 100g)</span>
              <strong style={{ fontSize: "1.25rem" }}>{Math.round(selectedFood.caloriesPer100g || selectedFood.calories || 0)}</strong>
            </div>
            <div>
              <span className="text-muted" style={{ fontSize: "0.75rem", display: "block" }}>Protein</span>
              <strong style={{ fontSize: "1.25rem", color: "#3B82F6" }}>{selectedFood.proteinG || 0}g</strong>
            </div>
            <div>
              <span className="text-muted" style={{ fontSize: "0.75rem", display: "block" }}>Carbohydrates</span>
              <strong style={{ fontSize: "1.25rem", color: "#10B981" }}>{selectedFood.carbsG || 0}g</strong>
            </div>
            <div>
              <span className="text-muted" style={{ fontSize: "0.75rem", display: "block" }}>Lipids (Fat)</span>
              <strong style={{ fontSize: "1.25rem", color: "#F59E0B" }}>{selectedFood.fatG || 0}g</strong>
            </div>
          </div>
        </div>
      )}

      {favorites.length > 0 && (
        <div>
          <h4 style={{ margin: "0 0 0.85rem 0" }}>Your Saved Favorite Foods ({favorites.length})</h4>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
            {favorites.map((f) => (
              <FoodCard key={f.id} food={f} onSelect={setSelectedFood} showAddButton={false} />
            ))}
          </div>
        </div>
      )}

      <div>
        <h4 style={{ margin: "0 0 0.85rem 0" }}>
          Food Catalog ({catalogLoading ? "Loading..." : `${catalog.length} items`})
        </h4>
        {!catalogLoading && catalog.length === 0 ? (
          <div className="ns-card text-muted">No food items found in the catalog.</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
            {catalog.map((f) => (
              <FoodCard key={f.id} food={f} onSelect={setSelectedFood} showAddButton={false} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
