import {  useState, useEffect  } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Edit2, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";
import Badge from "../../components/common/Badge";
import api from "../../services/api";

export default function Menu() {
  const navigate = useNavigate();
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const fetchMeals = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/hotel/meals");
      setMeals(res.data?.data || res.data || []);
    } catch (err) {
      setMeals([]);
      setError(err.response?.data?.message || "Unable to load kitchen menu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
 
    fetchMeals();
  }, []);

  const handleToggleAvailability = async (id, currentStatus) => {
    setActionError("");
    try {
      const res = await api.put(`/hotel/meals/${id}/availability`, {
        available: !currentStatus,
        isAvailable: !currentStatus,
      });
      const updated = res.data?.data || res.data;
      setMeals((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                ...(updated || {}),
                available: updated?.available ?? updated?.isAvailable ?? !currentStatus,
                isAvailable: updated?.isAvailable ?? updated?.available ?? !currentStatus,
              }
            : m
        )
      );
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to update meal availability.");
    }
  };

  const handleDeleteMeal = async (id) => {
    if (!window.confirm("Are you sure you want to remove this meal from the menu?")) return;
    setActionError("");
    try {
      await api.delete(`/hotel/meals/${id}`);
      setMeals((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to delete meal from menu.");
    }
  };

  if (loading) return <div className="loading-screen">Loading Kitchen Menu...</div>;

  return (
    <div style={{ maxWidth: "1050px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2>Kitchen Menu Catalog</h2>
          <p className="text-muted">Manage clinical meals offered to patients through NutriSphere delivery.</p>
        </div>
        <button
          onClick={() => navigate("/hotel/add-meal")}
          className="btn btn-primary"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
        >
          <Plus size={16} /> Add New Menu Item
        </button>
      </div>

      {error && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "8px", fontSize: "0.875rem" }}>
          {error}
        </div>
      )}
      {actionError && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "8px", fontSize: "0.875rem" }}>
          {actionError}
        </div>
      )}

      <div style={{ display: "grid", gap: "1rem" }}>
        {meals.map((meal) => {
          const isAvail = meal.isAvailable ?? meal.available ?? false;
          return (
          <div
            key={meal.id}
            className="glass-panel"
            style={{
              padding: "1.25rem 1.5rem",
              borderRadius: "var(--radius-lg)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1rem",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                <Badge variant="neutral">{meal.category}</Badge>
                <h3 style={{ margin: 0, fontSize: "1.1rem" }}>{meal.name}</h3>
              </div>
              <div style={{ display: "flex", gap: "1rem", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                <span>Price: <strong style={{ color: "var(--primary)" }}>{formatCurrency(meal.price)}</strong></span>
                <span>•</span>
                <span>{meal.calories} kcal</span>
                <span>•</span>
                <span>Protein: {meal.proteinG}g</span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <button
                onClick={() => handleToggleAvailability(meal.id, isAvail)}
                className={`btn btn-sm ${isAvail ? "btn-outline" : "btn-primary"}`}
                style={{ fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
              >
                {isAvail ? <CheckCircle2 size={14} color="#10B981" /> : <XCircle size={14} />}
                {isAvail ? "In Stock" : "Mark Available"}
              </button>

              <button
                onClick={() => navigate(`/hotel/edit-meal/${meal.id}`)}
                className="btn btn-sm btn-outline"
                style={{ padding: "0.4rem 0.6rem" }}
                title="Edit item"
              >
                <Edit2 size={14} />
              </button>

              <button
                onClick={() => handleDeleteMeal(meal.id)}
                className="btn btn-sm btn-outline"
                style={{ padding: "0.4rem 0.6rem", color: "#EF4444" }}
                title="Delete item"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}
