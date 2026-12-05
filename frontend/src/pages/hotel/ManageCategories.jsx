import { useEffect, useState } from "react";
import { Plus, Tag, Trash2, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

export default function ManageCategories() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchCategories = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/hotel/categories");
      setCategories(res.data?.data || res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load kitchen categories.");
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    setError("");
    setSaving(true);
    try {
      const res = await api.post("/hotel/categories", { name: trimmed });
      const created = res.data?.data || res.data;
      if (created) {
        setCategories((prev) => [...prev, created]);
      } else {
        await fetchCategories();
      }
      setNewCategory("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create category.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await api.delete(`/hotel/categories/${id}`);
      setCategories((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove category.");
    }
  };

  return (
    <div style={{ maxWidth: "750px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <button
        onClick={() => navigate("/hotel/menu")}
        className="btn btn-outline"
        style={{ width: "fit-content", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
      >
        <ArrowLeft size={16} /> Back to Menu
      </button>

      <h2>Manage Kitchen Categories</h2>

      {error && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "8px", fontSize: "0.875rem" }}>
          {error}
        </div>
      )}

      <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)" }}>
        <form onSubmit={handleAdd} style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem" }}>
          <input
            type="text"
            className="input-field"
            placeholder="New Category Name (e.g. Keto Friendly Bowls)..."
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            style={{ flex: 1 }}
            disabled={saving}
          />
          <button type="submit" className="btn btn-primary" disabled={saving || !newCategory.trim()}>
            <Plus size={16} /> {saving ? "Adding..." : "Add Category"}
          </button>
        </form>

        {loading ? (
          <p className="text-muted">Loading categories...</p>
        ) : categories.length === 0 ? (
          <p className="text-muted">No custom categories created yet.</p>
        ) : (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {categories.map((c) => (
              <div
                key={c.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.75rem 1rem",
                  borderRadius: "var(--radius-md)",
                  background: "rgba(255, 255, 255, 0.02)",
                  border: "1px solid var(--border-color)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Tag size={16} color="var(--primary)" />
                  <strong>{c.name}</strong>
                  {typeof c.count === "number" && (
                    <span className="text-muted" style={{ fontSize: "0.8rem" }}>({c.count} items)</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  aria-label={`Delete category ${c.name}`}
                  style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer" }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
