import { Fragment } from "react";
import { Utensils, Edit3, ShieldAlert, ChevronDown, ChevronRight } from "lucide-react";
import Card from "../../common/Card";
import LoadingSkeleton from "../../common/LoadingSkeleton";
import { formatMealType, formatScheduledTime, cleanMealName } from "../../../utils/dietPlanFormatters";

export default function PrescribedMealsList({
  selectedDate,
  loadingMeals,
  dateMeals,
  patientAllergens,
  expandedItems,
  toggleItemExpand,
  onEditMeal,
}) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <div>
          <h3 style={{ fontSize: "1.25rem", fontWeight: 800, margin: 0, color: "var(--text-main)" }}>
            Prescribed Meals for {selectedDate}
          </h3>
          <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
            Inspect ingredients, quantities, and macronutrient balance. Use &quot;Edit Ingredients&quot; to modify quantities with automated nutritional recalculation.
          </p>
        </div>
        <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--primary)" }}>{dateMeals.length} Structured Meals</span>
      </div>

      {loadingMeals ? (
        <LoadingSkeleton count={4} />
      ) : dateMeals.length === 0 ? (
        <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)", borderRadius: "14px", background: "var(--ns-surface)" }}>
          <Utensils size={40} style={{ color: "#94a3b8", opacity: 0.6, marginBottom: "0.75rem" }} />
          <h4 style={{ margin: 0, color: "var(--ns-text)", fontWeight: 700 }}>No meals generated for {selectedDate}</h4>
          <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem" }}>This date is outside the active plan&apos;s scheduled window.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          {dateMeals.map((meal) => {
            const allergenDetected = patientAllergens.find(
              (al) => (meal.mealName || "").toLowerCase().includes(al) || (meal.items || []).some((it) => (it.foodName || "").toLowerCase().includes(al))
            );
            return (
              <Card key={meal.id} style={{ padding: "1.25rem 1.5rem", background: "var(--ns-surface)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
                  <div>
                    <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "0.25rem" }}>
                      {formatMealType(meal.mealType)} | {formatScheduledTime(meal.scheduledTime)} | <span style={{ color: "var(--primary)" }}>{meal.totalCalories ?? meal.calories ?? 0} kcal</span>
                    </div>
                    <h4 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)" }}>{cleanMealName(meal.mealName)}</h4>
                    {allergenDetected && (
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", color: "#b91c1c", background: "#fef2f2", padding: "0.2rem 0.5rem", borderRadius: "4px", marginTop: "0.35rem" }}>
                        <ShieldAlert size={14} />
                        <span>Allergen Caution: Contains patient allergen &apos;{allergenDetected}&apos;. Modify ingredients accordingly.</span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => onEditMeal(meal)}
                    className="btn btn-outline"
                    style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.8rem", padding: "0.35rem 0.75rem" }}
                  >
                    <Edit3 size={14} /> Edit Ingredients
                  </button>
                </div>

                <div style={{ display: "flex", gap: "1.25rem", fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "0.75rem", flexWrap: "wrap" }}>
                  <span>Protein: <strong style={{ color: "var(--primary)" }}>{meal.totalProteinG ?? meal.proteinG ?? 0}g</strong></span>
                  <span>•</span>
                  <span>Carbs: <strong style={{ color: "var(--primary)" }}>{meal.totalCarbsG ?? meal.carbsG ?? 0}g</strong></span>
                  <span>•</span>
                  <span>Fats: <strong style={{ color: "var(--primary)" }}>{meal.totalFatG ?? meal.fatG ?? 0}g</strong></span>
                  <span>•</span>
                  <span>Fibre: <strong style={{ color: "var(--primary)" }}>{meal.totalFiberG ?? meal.fiberG ?? 0}g</strong></span>
                </div>

                {meal.items && meal.items.length > 0 && (
                  <div style={{ background: "var(--ns-surface-alt)", borderRadius: "8px", border: "1px solid var(--ns-border)", overflowX: "auto" }}>
                    <table style={{ width: "100%", minWidth: "540px", tableLayout: "fixed", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                      <colgroup>
                        <col style={{ width: "40%" }} />
                        <col style={{ width: "12%" }} />
                        <col style={{ width: "12%" }} />
                        <col style={{ width: "12%" }} />
                        <col style={{ width: "12%" }} />
                        <col style={{ width: "12%" }} />
                      </colgroup>
                      <thead>
                        <tr style={{ background: "var(--ns-bg-subtle)", borderBottom: "1px solid var(--ns-border)", color: "var(--text-muted)" }}>
                          <th style={{ padding: "0.5rem 0.75rem", fontWeight: 600, textAlign: "left" }}>Food Item</th>
                          <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center" }}>Quantity</th>
                          <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center" }}>Calories</th>
                          <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center" }}>Protein</th>
                          <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center" }}>Carbs</th>
                          <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center" }}>Fat</th>
                        </tr>
                      </thead>
                      <tbody>
                        {meal.items.map((it, idx) => {
                          const itemKey = `${meal.id || meal.mealType}-${it.id || idx}`;
                          const isExpanded = Boolean(expandedItems[itemKey]);
                          return (
                            <Fragment key={it.id || idx}>
                              <tr style={{ borderBottom: !isExpanded && idx === meal.items.length - 1 ? "none" : "1px solid var(--ns-border)" }}>
                                <td style={{ padding: "0.5rem 0.75rem", fontWeight: 600, color: "var(--text-main)", wordBreak: "break-word" }}>
                                  <button
                                    type="button"
                                    onClick={() => toggleItemExpand(itemKey)}
                                    style={{ background: "none", border: "none", padding: 0, font: "inherit", color: "inherit", textAlign: "left", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.35rem", width: "100%" }}
                                  >
                                    <span style={{ display: "inline-flex", color: "var(--primary, #0284c7)" }}>
                                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                    </span>
                                    <span>{it.foodName}</span>
                                  </button>
                                </td>
                                <td style={{ padding: "0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center" }}>{it.quantityG}g</td>
                                <td style={{ padding: "0.5rem", color: "var(--primary, #0284c7)", fontWeight: 700, textAlign: "center" }}>{it.calories ? `${Math.round(it.calories)} kcal` : "—"}</td>
                                <td style={{ padding: "0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center" }}>{it.proteinG ? `${it.proteinG}g` : "—"}</td>
                                <td style={{ padding: "0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center" }}>{it.carbsG ? `${it.carbsG}g` : "—"}</td>
                                <td style={{ padding: "0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center" }}>{it.fatG ? `${it.fatG}g` : "—"}</td>
                              </tr>
                              {isExpanded && (
                                <tr style={{ background: "rgba(2, 132, 199, 0.02)", borderBottom: idx === meal.items.length - 1 ? "none" : "1px solid var(--ns-border)" }}>
                                  <td colSpan={6} style={{ padding: "0.6rem 0.85rem 0.75rem 1.25rem" }}>
                                    <div style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", padding: "0.65rem 0.85rem", maxWidth: "480px" }}>
                                      <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.4rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                                        <Utensils size={12} color="var(--primary)" /> Recipe Ingredients ({it.foodName})
                                      </div>
                                      {it.ingredients && Array.isArray(it.ingredients) && it.ingredients.length > 0 ? (
                                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.78rem" }}>
                                          <tbody>
                                            {it.ingredients.map((ing, ingIdx) => (
                                              <tr key={ingIdx} style={{ borderBottom: ingIdx === it.ingredients.length - 1 ? "none" : "1px solid #f8fafc" }}>
                                                <td style={{ padding: "0.3rem 0.4rem", color: "var(--text-main)", fontWeight: 500 }}>{ing.name}</td>
                                                <td style={{ padding: "0.3rem 0.4rem", color: "var(--primary, #0284c7)", fontWeight: 700, textAlign: "right" }}>{ing.quantity}</td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      ) : (
                                        <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontStyle: "italic" }}>Ingredient details unavailable</div>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {meal.cookingInstructions && (
                  <div style={{ marginTop: "0.6rem", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    <strong>Culinary Note:</strong> {meal.cookingInstructions}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
