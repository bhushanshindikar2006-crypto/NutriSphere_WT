import { Plus, Clock, Leaf, Flame } from "lucide-react";
import { formatCurrency } from "../../../utils/formatters";

export default function MenuCard({ meal, onAdd }) {
  return (
            <div
              key={meal.id}
              style={{
                padding: "1.15rem",
                borderRadius: "20px",
                border: "1.5px solid #fef3c7",
                background: "var(--ns-surface)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: "0 4px 14px rgba(0, 0, 0, 0.05)",
                transition: "transform 0.2s ease, box-shadow 0.2s ease",
                boxSizing: "border-box"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-4px)";
                e.currentTarget.style.boxShadow = "0 14px 28px -6px rgba(217, 119, 6, 0.14)";
                e.currentTarget.style.borderColor = "#fcd34d";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "none";
                e.currentTarget.style.boxShadow = "0 4px 14px rgba(0, 0, 0, 0.05)";
                e.currentTarget.style.borderColor = "#fef3c7";
              }}
            >
              <div>
                {/* Meal Image with Accurate Matching Photos */}
                <div style={{ position: "relative", marginBottom: "0.85rem", overflow: "hidden", borderRadius: "14px" }}>
                  <img
                    src={meal.imageUrl}
                    alt={meal.name}
                    style={{
                      width: "100%",
                      height: "190px",
                      objectFit: "cover",
                      display: "block",
                      borderRadius: "14px",
                      transition: "transform 0.3s ease"
                    }}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600";
                    }}
                  />
                  
                  {/* Category Pill */}
                  <span style={{
                    position: "absolute",
                    top: "10px",
                    left: "10px",
                    background: "rgba(15, 23, 42, 0.75)",
                    backdropFilter: "blur(4px)",
                    color: "#ffffff",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    padding: "0.2rem 0.65rem",
                    borderRadius: "9999px",
                    letterSpacing: "0.03em"
                  }}>
                    {meal.category || "THERAPEUTIC"}
                  </span>

                  {/* Veg / Non-Veg Badge */}
                  <span style={{
                    position: "absolute",
                    bottom: "10px",
                    left: "10px",
                    background: meal.vegetarian ? "rgba(16, 185, 129, 0.92)" : "rgba(180, 83, 9, 0.92)",
                    backdropFilter: "blur(4px)",
                    color: "#ffffff",
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    padding: "0.15rem 0.6rem",
                    borderRadius: "6px",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.3rem"
                  }}>
                    {meal.vegetarian ? <Leaf size={11} /> : <Flame size={11} />}
                    <span>{meal.vegetarian ? (meal.vegan ? "Pure Vegan" : "Vegetarian") : "Non-Veg Protein"}</span>
                  </span>

                  {/* Prep Time */}
                  {meal.preparationTimeMin && (
                    <span style={{
                      position: "absolute",
                      bottom: "10px",
                      right: "10px",
                      background: "rgba(0, 0, 0, 0.65)",
                      color: "#fef3c7",
                      fontSize: "0.68rem",
                      fontWeight: 600,
                      padding: "0.15rem 0.5rem",
                      borderRadius: "6px",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.25rem"
                    }}>
                      <Clock size={11} /> {meal.preparationTimeMin}m
                    </span>
                  )}
                </div>

                {/* Title & Price in INR */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem", marginBottom: "0.4rem" }}>
                  <h3 style={{ margin: 0, fontSize: "1.08rem", fontWeight: 700, color: "var(--ns-text)", lineHeight: 1.35 }}>
                    {meal.name}
                  </h3>
                  <span style={{
                    fontSize: "1.25rem",
                    fontWeight: 800,
                    color: "#b45309",
                    whiteSpace: "nowrap"
                  }}>
                    {formatCurrency(meal.price)}
                  </span>
                </div>

                <p style={{
                  color: "var(--ns-text-muted)",
                  fontSize: "0.83rem",
                  lineHeight: 1.5,
                  margin: "0 0 0.85rem 0",
                  minHeight: "42px"
                }}>
                  {meal.description}
                </p>

                {/* Nutritional Macro Strip (Warm Cream & Saffron - Appetizing) */}
                <div style={{
                  background: "linear-gradient(135deg, #fffbeb 0%, #fefce8 100%)",
                  padding: "0.6rem 0.85rem",
                  borderRadius: "12px",
                  border: "1px solid #fef3c7",
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  textAlign: "center",
                  gap: "0.25rem",
                  marginBottom: "1rem"
                }}>
                  <div>
                    <div style={{ fontSize: "0.67rem", color: "#92400e", fontWeight: 600 }}>Energy</div>
                    <div style={{ fontSize: "0.86rem", fontWeight: 800, color: "#78350f" }}>{Math.round(meal.calories || 0)} kcal</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.67rem", color: "#92400e", fontWeight: 600 }}>Protein</div>
                    <div style={{ fontSize: "0.86rem", fontWeight: 800, color: "#059669" }}>{Math.round(meal.proteinG || 0)}g</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.67rem", color: "#92400e", fontWeight: 600 }}>Carbs</div>
                    <div style={{ fontSize: "0.86rem", fontWeight: 800, color: "#78350f" }}>{Math.round(meal.carbsG || 0)}g</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.67rem", color: "#92400e", fontWeight: 600 }}>Fats</div>
                    <div style={{ fontSize: "0.86rem", fontWeight: 800, color: "#78350f" }}>{Math.round(meal.fatG || 0)}g</div>
                  </div>
                </div>
              </div>

              {/* Add to Plate Button */}
              <button
                onClick={() => onAdd(meal)}
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  borderRadius: "12px",
                  background: "linear-gradient(135deg, #d97706 0%, #f59e0b 100%)",
                  color: "#ffffff",
                  border: "none",
                  fontWeight: 700,
                  fontSize: "0.88rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  boxShadow: "0 3px 10px rgba(217, 119, 6, 0.25)",
                  transition: "all 0.15s ease"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-1px)";
                  e.currentTarget.style.boxShadow = "0 6px 14px rgba(217, 119, 6, 0.32)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "none";
                  e.currentTarget.style.boxShadow = "0 3px 10px rgba(217, 119, 6, 0.25)";
                }}
              >
                <Plus size={18} /> Add to Therapeutic Plate
              </button>
            </div>
  );
}
