import React, { useEffect, useState } from "react";
import { CheckSquare, Printer, ShoppingCart, X } from "lucide-react";
import api from "../../../services/api";

interface GroceryListModalProps {
  planId: number | string | undefined;
  open: boolean;
  onClose: () => void;
}

export default function GroceryListModal({ planId, open, onClose }: GroceryListModalProps) {
  const [days, setDays] = useState(7);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!open || !planId) return;
    setLoading(true);
    api
      .get(`/nutrition/diet-plans/${planId}/grocery-list?days=${days}`)
      .then((res) => setData(res.data?.data || null))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [open, planId, days]);

  if (!open) return null;

  const categories = data?.byCategory ? Object.entries(data.byCategory) : [];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.6)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "1rem",
      }}
    >
      <div
        className="ns-card"
        style={{
          width: "100%",
          maxWidth: "700px",
          maxHeight: "88vh",
          overflowY: "auto",
          display: "grid",
          gap: "1rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <ShoppingCart size={20} color="var(--primary)" />
            <h3 style={{ margin: 0 }}>Grocery Shopping List</h3>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <select
              className="input-field"
              style={{ width: "auto", padding: "0.3rem 0.6rem" }}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              aria-label="Grocery list days"
            >
              <option value={7}>Next 7 Days</option>
              <option value={14}>Next 14 Days</option>
              <option value={30}>Full 30 Days</option>
            </select>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose} aria-label="Close grocery list">
              <X size={15} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-screen">Compiling grocery quantities from diet plan...</div>
        ) : categories.length === 0 ? (
          <p className="text-muted">No meal ingredients found in this diet plan yet.</p>
        ) : (
          <div style={{ display: "grid", gap: "1rem" }}>
            <div style={{ fontSize: "0.84rem", color: "var(--ns-text-muted)" }}>
              Plan: <strong>{data.planTitle}</strong> • {data.daysCovered} days • {data.totalUniqueItems} unique ingredients
            </div>
            {categories.map(([cat, items]: [string, any]) => (
              <div
                key={cat}
                style={{
                  border: "1px solid var(--ns-border)",
                  borderRadius: "var(--radius-md)",
                  padding: "0.85rem",
                  background: "var(--ns-surface-alt)",
                }}
              >
                <h4 style={{ margin: "0 0 0.6rem 0", fontSize: "0.92rem", color: "var(--primary)" }}>{cat}</h4>
                <div style={{ display: "grid", gap: "0.45rem" }}>
                  {items.map((item: any) => {
                    const isChecked = Boolean(checked[item.name]);
                    return (
                      <label
                        key={item.name}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "0.5rem",
                          cursor: "pointer",
                          textDecoration: isChecked ? "line-through" : "none",
                          opacity: isChecked ? 0.55 : 1,
                          fontSize: "0.86rem",
                        }}
                      >
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => setChecked((prev) => ({ ...prev, [item.name]: !isChecked }))}
                          />
                          <CheckSquare size={13} color="var(--primary)" aria-hidden="true" />
                          <span>{item.name}</span>
                        </span>
                        <span style={{ fontWeight: 700, color: "var(--ns-text)" }}>
                          {Math.round(item.totalGrams || 0)} g
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
