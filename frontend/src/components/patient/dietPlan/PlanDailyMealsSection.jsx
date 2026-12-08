import { Fragment } from "react";
import { 
  ChevronRight, 
  Sparkles, 
  Utensils, 
  ShieldAlert, 
  Edit3,
  Plus,
  Trash2,
  ChevronDown
} from "lucide-react";

import Card from "../../common/Card";
import EmptyState from "../../common/EmptyState";
import LoadingSkeleton from "../../common/LoadingSkeleton";

export default function PlanDailyMealsSection({ toggleItemExpand, isDietitian, isAdmin, patientAllergens, handleRegenerateDate, handleTrackMeal, handleDeleteFoodLog, handleOpenEditFoodLog, formattedSelectedDate, selectedDate, dateMeals, dateFoodLogs, activePlan, loadingDateMeals, dailyReview, expandedItems, regeneratingDate, trackingLoading, setGenModalOpen, setGenStartDate, setReplaceModalMeal, setReplaceFoodName, setReplaceReason, setEditMealModal, setEditMealForm, setAddFoodModalOpen, setEditingLogId, setFoodSearchQuery, setSelectedFoodItem, setAddFoodForm, formatMealType, cleanMealName, formatScheduledTime }) {
  return (
    <>
      {/* Selected Date's Scheduled Meals & Extra Food Logging */}
      <div style={{ display: "grid", gap: "1.25rem" }}>
        
        {/* Daily Scheduled Meals List */}
          {loadingDateMeals ? (
            <Card style={{ padding: "2rem" }}>
              <LoadingSkeleton count={4} />
            </Card>
          ) : dateMeals.length === 0 ? (
            <Card style={{ padding: "2.5rem 1.5rem" }}>
              <EmptyState
                icon={<Utensils size={40} color="var(--primary)" />}
                title="No meal plan available for this date."
                description="This date currently does not have a meal plan scheduled. You can generate meals specifically for this date or generate a fresh 30-day plan."
                action={
                  <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", marginTop: "1rem" }}>
                    <button
                      onClick={handleRegenerateDate}
                      disabled={regeneratingDate}
                      className="btn btn-primary"
                    >
                      <Sparkles size={16} />
                      {regeneratingDate ? "Generating Date..." : `Generate Meals for ${selectedDate}`}
                    </button>
                    <button
                      onClick={() => {
                        setGenStartDate(selectedDate);
                        setGenModalOpen(true);
                      }}
                      className="btn btn-outline"
                    >
                      Generate My 30-Day Diet Plan
                    </button>
                  </div>
                }
              />
            </Card>
          ) : (
            <div style={{ display: "grid", gap: "1rem" }}>
              {dateMeals.map((meal) => {
                const tracking = meal.trackingStatus || "PENDING";
                const isEaten = tracking === "COMPLETED";
                const isReplaced = tracking === "REPLACED";
                const isSkipped = tracking === "SKIPPED";
                const isPending = !isEaten && !isReplaced && !isSkipped;
                const isBusy = trackingLoading[meal.id];
                const isPlanApproved = Boolean(activePlan && activePlan.status === "APPROVED");
                const isDayApproved = dailyReview?.status === "APPROVED";
                const canTrack = isDayApproved || isPlanApproved || isDietitian || isAdmin;

                const allergenDetected = patientAllergens.find(al => 
                  meal.mealName?.toLowerCase().includes(al)
                );

                const mealCalories = (meal.items && meal.items.length > 0 && meal.items.some(it => it.calories != null))
                  ? Math.round(meal.items.reduce((sum, it) => sum + (Number(it.calories) || 0), 0))
                  : (meal.estimatedCalories != null ? Math.round(meal.estimatedCalories) : (meal.totalCalories != null ? Math.round(meal.totalCalories) : null));

                let statusText = "Unlogged";
                let statusColor = "#64748b";
                if (isEaten) {
                  statusText = "Eaten";
                  statusColor = "#059669";
                } else if (isReplaced) {
                  statusText = meal.actualFood ? `Replaced: ${meal.actualFood}` : "Replaced";
                  statusColor = "#d97706";
                } else if (isSkipped) {
                  statusText = "Skipped";
                  statusColor = "#dc2626";
                } else if (isPending) {
                  statusText = "Unlogged";
                  statusColor = "#64748b";
                }

                return (
                  <Card 
                    key={meal.id} 
                    style={{ 
                      padding: "1.25rem", 
                      background: "var(--ns-surface)",
                      borderLeft: isEaten ? "4px solid #10b981" : isReplaced ? "4px solid #f59e0b" : isSkipped ? "4px solid #ef4444" : "4px solid var(--border-color)"
                    }}
                  >
                    {/* Meal Header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
                      <div>
                        {/* Top Information Row */}
                        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", fontSize: "0.82rem", lineHeight: 1.5, marginBottom: "0.35rem" }}>
                          <span style={{ fontWeight: 700, color: "var(--text-main)", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                            {formatMealType(meal.mealType)}
                          </span>

                          {meal.scheduledTime && (
                            <>
                              <span style={{ color: "var(--border-color, #cbd5e1)", margin: "0 0.5rem", userSelect: "none" }}>|</span>
                              <span style={{ color: "var(--text-muted)", fontWeight: 500 }}>
                                {formatScheduledTime(meal.scheduledTime)}
                              </span>
                            </>
                          )}

                          {mealCalories !== null && (
                            <>
                              <span style={{ color: "var(--border-color, #cbd5e1)", margin: "0 0.5rem", userSelect: "none" }}>|</span>
                              <span style={{ color: "var(--primary)", fontWeight: 700 }}>
                                {mealCalories} kcal
                              </span>
                            </>
                          )}

                          <span style={{ color: "var(--border-color, #cbd5e1)", margin: "0 0.5rem", userSelect: "none" }}>|</span>
                          <span style={{ color: statusColor, fontWeight: 600 }}>
                            {statusText}
                          </span>
                        </div>

                        <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
                          {cleanMealName(meal.mealName)}
                        </h3>

                        {meal.clinicalSuitabilityExplanation && (
                          <div style={{ fontSize: "0.78rem", color: "#0369a1", background: "rgba(14, 165, 233, 0.07)", borderLeft: "3px solid var(--primary, #0284c7)", padding: "0.28rem 0.55rem", borderRadius: "4px", marginTop: "0.3rem" }}>
                            {meal.clinicalSuitabilityExplanation}
                          </div>
                        )}

                        {allergenDetected && (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", color: "#b91c1c", background: "#fef2f2", padding: "0.2rem 0.5rem", borderRadius: "4px", marginTop: "0.25rem" }}>
                            <ShieldAlert size={13} />
                            <span>Caution: Contains patient allergen '{allergenDetected}'.</span>
                          </div>
                        )}
                      </div>

                      {/* Meal Tracking Actions */}
                      <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flexWrap: "wrap" }}>
                        {/* Eaten - Plain Text */}
                        <button
                          type="button"
                          onClick={() => handleTrackMeal(meal.id, "COMPLETED")}
                          disabled={isBusy || !canTrack}
                          title={!canTrack ? "Intake tracking activates once your plan is approved by your clinician" : ""}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "var(--primary, #0284c7)",
                            padding: "0.25rem 0.4rem",
                            fontSize: "0.82rem",
                            fontWeight: 600,
                            cursor: !canTrack ? "not-allowed" : "pointer",
                            opacity: !canTrack ? 0.6 : 1,
                            fontFamily: "inherit",
                            lineHeight: 1.4,
                            transition: "opacity 0.15s ease"
                          }}
                        >
                          Eaten
                        </button>

                        {/* Replace - Plain Text */}
                        <button
                          type="button"
                          onClick={() => {
                            setReplaceModalMeal(meal);
                            setReplaceFoodName(meal.actualFood || "");
                            setReplaceReason(meal.deviationReason || "");
                          }}
                          disabled={isBusy || !canTrack}
                          title={!canTrack ? "Intake tracking activates once your plan is approved by your clinician" : ""}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "var(--primary, #0284c7)",
                            padding: "0.25rem 0.4rem",
                            fontSize: "0.82rem",
                            fontWeight: 600,
                            cursor: !canTrack ? "not-allowed" : "pointer",
                            opacity: !canTrack ? 0.6 : 1,
                            fontFamily: "inherit",
                            lineHeight: 1.4,
                            transition: "opacity 0.15s ease"
                          }}
                        >
                          Replace
                        </button>

                        {/* Skipped - Plain Text */}
                        <button
                          type="button"
                          onClick={() => handleTrackMeal(meal.id, "SKIPPED", { deviationReason: "Skipped by patient" })}
                          disabled={isBusy || !canTrack}
                          title={!canTrack ? "Intake tracking activates once your plan is approved by your clinician" : ""}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "var(--primary, #0284c7)",
                            padding: "0.25rem 0.4rem",
                            fontSize: "0.82rem",
                            fontWeight: 600,
                            cursor: !canTrack ? "not-allowed" : "pointer",
                            opacity: !canTrack ? 0.6 : 1,
                            fontFamily: "inherit",
                            lineHeight: 1.4,
                            transition: "opacity 0.15s ease"
                          }}
                        >
                          Skipped
                        </button>

                        {!isPending && canTrack && (
                          <button
                            type="button"
                            onClick={() => handleTrackMeal(meal.id, "PENDING")}
                            disabled={isBusy}
                            style={{
                              background: "transparent",
                              border: "none",
                              color: "var(--text-muted, #64748b)",
                              padding: "0.25rem 0.4rem",
                              fontSize: "0.78rem",
                              fontWeight: 500,
                              cursor: "pointer",
                              fontFamily: "inherit"
                            }}
                            title="Reset to Unlogged"
                          >
                            Reset
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isPlanApproved && !isDietitian && !isAdmin}
                          title={isPlanApproved && !isDietitian && !isAdmin ? "Approved diet plans can only be modified by your dietitian" : "Edit Meal Details"}
                          onClick={() => {
                            setEditMealModal(meal);
                            setEditMealForm({
                              mealName: cleanMealName(meal.mealName) || "",
                              scheduledTime: meal.scheduledTime || "",
                              cookingInstructions: meal.cookingInstructions || "",
                              notes: meal.notes || ""
                            });
                          }}
                          className="btn btn-outline"
                          style={{ padding: "0.25rem 0.45rem", display: "inline-flex", opacity: isPlanApproved && !isDietitian && !isAdmin ? 0.5 : 1 }}
                        >
                          <Edit3 size={13} />
                        </button>
                      </div>
                    </div>

                    {meal.deviationReason && (
                      <div style={{ background: "#fffbeb", border: "1px solid #fef3c7", padding: "0.45rem 0.75rem", borderRadius: "6px", fontSize: "0.78rem", color: "#92400e", marginBottom: "0.65rem" }}>
                        <strong>Tracking Note:</strong> {meal.deviationReason}
                      </div>
                    )}

                    {/* Prescribed Items Table */}
                    {meal.items && meal.items.length > 0 && (
                      <div style={{ background: "var(--ns-surface-alt)", borderRadius: "8px", overflowX: "auto", border: "1px solid var(--border-color)", marginBottom: "0.65rem" }}>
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
                            <tr style={{ background: "var(--ns-bg-subtle)", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)" }}>
                              <th style={{ padding: "0.5rem 0.75rem", fontWeight: 600, textAlign: "left", width: "40%" }}>Food Item</th>
                              <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Quantity</th>
                              <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Calories</th>
                              <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Protein</th>
                              <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Carbs</th>
                              <th style={{ padding: "0.5rem 0.5rem", fontWeight: 600, textAlign: "center", width: "12%" }}>Fat</th>
                            </tr>
                          </thead>
                          <tbody>
                            {meal.items.map((item, idx) => {
                              const itemKey = `${meal.id || meal.mealType}-${item.id || idx}`;
                              const isExpanded = Boolean(expandedItems[itemKey]);

                              return (
                                <Fragment key={item.id || idx}>
                                  <tr style={{ borderBottom: (!isExpanded && idx === meal.items.length - 1) ? "none" : "1px solid var(--ns-border-subtle)" }}>
                                    <td style={{ padding: "0.5rem 0.75rem", fontWeight: 600, color: "var(--text-main)", textAlign: "left", width: "40%", wordBreak: "break-word" }}>
                                      <button
                                        type="button"
                                        onClick={() => toggleItemExpand(itemKey)}
                                        style={{
                                          background: "none",
                                          border: "none",
                                          padding: 0,
                                          margin: 0,
                                          font: "inherit",
                                          color: "inherit",
                                          textAlign: "left",
                                          cursor: "pointer",
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: "0.35rem",
                                          width: "100%",
                                          outline: "none"
                                        }}
                                        title={isExpanded ? "Collapse ingredient details" : "View ingredient details"}
                                      >
                                        <span style={{ display: "inline-flex", alignItems: "center", color: "var(--primary, #0284c7)", flexShrink: 0 }}>
                                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                        </span>
                                        <span style={{ fontWeight: 600, color: "var(--text-main)", textDecoration: "underline", textDecorationColor: "transparent", transition: "text-decoration-color 0.15s" }}>
                                          {item.foodName}
                                        </span>
                                      </button>
                                      {item.unmatchedIngredient && (
                                        <span style={{ display: "inline-block", fontSize: "0.68rem", fontWeight: 700, color: "#b45309", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "999px", padding: "0.08rem 0.45rem", marginTop: "0.2rem", marginLeft: "1.25rem" }}>
                                          Unmatched Food DB Item — Clinician Review Required
                                        </span>
                                      )}
                                      {item.servingDescription && (
                                        <span style={{ display: "block", fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 400, marginTop: "0.15rem", paddingLeft: "1.25rem" }}>
                                          {item.servingDescription}
                                        </span>
                                      )}
                                    </td>
                                    <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                                      {item.quantityG !== undefined && item.quantityG !== null && item.quantityG !== "" ? `${item.quantityG}g` : (item.portion || "1 portion")}
                                    </td>
                                    <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 700, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                                      {item.calories !== undefined && item.calories !== null && !isNaN(item.calories) ? `${Math.round(item.calories)} kcal` : "—"}
                                    </td>
                                    <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                                      {item.proteinG !== undefined && item.proteinG !== null && !isNaN(item.proteinG) ? `${item.proteinG}g` : "—"}
                                    </td>
                                    <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                                      {item.carbsG !== undefined && item.carbsG !== null && !isNaN(item.carbsG) ? `${item.carbsG}g` : "—"}
                                    </td>
                                    <td style={{ padding: "0.5rem 0.5rem", color: "var(--primary, #0284c7)", fontWeight: 600, textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                                      {item.fatG !== undefined && item.fatG !== null && !isNaN(item.fatG) ? `${item.fatG}g` : "—"}
                                    </td>
                                  </tr>

                                  {isExpanded && (
                                    <tr style={{ background: "rgba(2, 132, 199, 0.02)", borderBottom: idx === meal.items.length - 1 ? "none" : "1px solid var(--ns-border-subtle)" }}>
                                      <td colSpan={6} style={{ padding: "0.6rem 0.85rem 0.75rem 1.25rem" }}>
                                        <div style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "8px", padding: "0.65rem 0.85rem", maxWidth: "480px", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
                                          <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.03em", color: "var(--text-muted)", marginBottom: "0.4rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                                            <Utensils size={12} color="var(--primary)" /> Recipe Ingredients ({item.foodName})
                                          </div>
                                          {item.ingredients && Array.isArray(item.ingredients) && item.ingredients.length > 0 ? (
                                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.78rem" }}>
                                              <thead>
                                                <tr style={{ borderBottom: "1px solid var(--ns-border)", color: "var(--text-muted)", textAlign: "left" }}>
                                                  <th style={{ padding: "0.35rem 0.45rem", fontWeight: 600 }}>Ingredient</th>
                                                  <th style={{ padding: "0.35rem 0.45rem", fontWeight: 600, textAlign: "right" }}>Quantity</th>
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {item.ingredients.map((ing, ingIdx) => (
                                                  <tr key={ingIdx} style={{ borderBottom: ingIdx === item.ingredients.length - 1 ? "none" : "1px solid #f8fafc" }}>
                                                    <td style={{ padding: "0.35rem 0.45rem", color: "var(--text-main)", fontWeight: 500 }}>{ing.name}</td>
                                                    <td style={{ padding: "0.35rem 0.45rem", color: "var(--primary, #0284c7)", fontWeight: 700, textAlign: "right", whiteSpace: "nowrap" }}>{ing.quantity}</td>
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          ) : (
                                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontStyle: "italic", padding: "0.25rem 0.15rem" }}>
                                              Ingredient details unavailable
                                            </div>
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
                      <div style={{ background: "rgba(2, 132, 199, 0.04)", border: "1px dashed rgba(2, 132, 199, 0.2)", padding: "0.55rem 0.75rem", borderRadius: "6px", fontSize: "0.8rem", color: "var(--ns-text-secondary)" }}>
                        <strong style={{ color: "var(--primary)", fontSize: "0.72rem", textTransform: "uppercase" }}>Preparation: </strong>
                        {meal.cookingInstructions}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}

          {/* Extra Food & Snacks Consumed (Add Food feature) */}
          <Card style={{ padding: "1.25rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.85rem" }}>
              <div>
                <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <Utensils size={16} color="var(--primary)" /> Record Non-Prescribed Foods Consumed
                </h3>
              </div>

              <button
                onClick={() => {
                  setEditingLogId(null);
                  setSelectedFoodItem(null);
                  setFoodSearchQuery("");
                  setAddFoodForm({ foodName: "", quantity: "", unit: "", mealType: "", logTime: "", notes: "" });
                  setAddFoodModalOpen(true);
                }}
                className="btn btn-outline"
                style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.82rem", borderColor: "var(--primary)", color: "var(--primary)" }}
              >
                <Plus size={15} /> Add Food
              </button>
            </div>

            {/* List of Extra Food Logs */}
            {dateFoodLogs.length === 0 ? (
              <div style={{ background: "var(--ns-surface-alt)", border: "1px dashed #cbd5e1", borderRadius: "8px", padding: "1.25rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem" }}>
                No extra snacks or foods logged for {formattedSelectedDate}. Click <strong>Add Food</strong> to log extra items like a handful of peanuts or seasonal fruits.
              </div>
            ) : (
              <div style={{ display: "grid", gap: "0.6rem" }}>
                {dateFoodLogs.map((log) => {
                  // Filter out notes if they only duplicate the quantity (e.g. "6 g", "6g", "(6 g)")
                  const isNoteOnlyQuantity = log.notes && /^\(?\d+(\.\d+)?\s*(g|ml|portion|serving|cup|tbsp|tsp)s?\)?$/i.test(log.notes.trim());
                  const cleanNote = log.notes && !isNoteOnlyQuantity
                    ? log.notes.replace(/\(\d+(\.\d+)?\s*(g|ml|portion|serving|cup|tbsp|tsp)s?\)$/i, "").trim()
                    : null;

                  return (
                    <div 
                      key={log.id} 
                      style={{ 
                        display: "flex", 
                        justifyContent: "space-between", 
                        alignItems: "center", 
                        padding: "0.85rem 1rem", 
                        background: "var(--ns-surface-alt)", 
                        borderRadius: "8px", 
                        border: "1px solid var(--border-color)",
                        flexWrap: "wrap",
                        gap: "0.75rem"
                      }}
                    >
                      <div style={{ display: "grid", gap: "0.35rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 700, fontSize: "1rem", color: "var(--text-main)" }}>
                            {log.foodName}
                          </span>
                          <span style={{ fontSize: "0.88rem", color: "var(--ns-text-muted)", fontWeight: 600 }}>
                            Quantity: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{log.quantityG ? `${log.quantityG} g` : `${log.quantity || 1} portion`}</strong>
                          </span>
                          <span style={{ fontSize: "0.82rem", color: "var(--ns-text-muted)", fontWeight: 600, textTransform: "uppercase" }}>
                            {log.mealType?.replace(/_/g, " ")} • {log.logTime ? log.logTime.slice(0, 5) : ""}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", fontSize: "0.85rem", color: "var(--ns-text-muted)", flexWrap: "wrap" }}>
                          <span style={{ color: "var(--primary)", fontWeight: 700, fontSize: "0.92rem" }}>
                            {Math.round(log.calories || 0)} kcal
                          </span>
                          <span>Protein: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{log.proteinG || 0} g</strong></span>
                          <span>Carbohydrates: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{log.carbsG || 0} g</strong></span>
                          <span>Fats: <strong style={{ color: "var(--primary)", fontWeight: 700 }}>{log.fatG || 0} g</strong></span>
                          {cleanNote && <span style={{ color: "var(--text-muted)", fontStyle: "italic", fontSize: "0.82rem" }}>"{cleanNote}"</span>}
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                        <button
                          onClick={() => handleOpenEditFoodLog(log)}
                          className="btn btn-outline"
                          style={{ padding: "0.35rem 0.55rem", display: "inline-flex" }}
                          title="Edit Entry"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteFoodLog(log.id, log.foodName)}
                          className="btn btn-outline"
                          style={{ padding: "0.35rem 0.55rem", display: "inline-flex", color: "#ef4444" }}
                          title="Delete Entry"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
    </>
  );
}
