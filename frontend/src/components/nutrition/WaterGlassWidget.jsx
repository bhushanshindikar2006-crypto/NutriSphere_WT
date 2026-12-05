import { useState } from "react";
import { ChevronUp, ChevronDown, X, Plus, Settings } from "lucide-react";
import WaterGlassIcon from "./WaterGlassIcon";
import { formatAmount, unitLabel, unitToMl } from "../../utils/waterSettings";

const ACCENT = "#0f766e";

/**
 * Glass-based water tracker.
 *
 * Props:
 *  - totalMl: water logged for the day
 *  - planTargetMl: total water target from the diet plan (optional)
 *  - settings: water settings (unit, goalGlasses, containerMl, ...)
 *  - onChangeWater(deltaMl): positive adds water, negative removes it
 *  - onAddCustom(ml)
 *  - onOpenSettings()
 *  - onDismissBanner()
 *  - busy: disables interaction while saving
 */
export default function WaterGlassWidget({
  totalMl,
  planTargetMl,
  settings,
  onChangeWater,
  onAddCustom,
  onOpenSettings,
  onDismissBanner,
  busy = false,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [customValue, setCustomValue] = useState("");

  const { unit, goalGlasses, containerMl } = settings;
  const exactGlasses = containerMl > 0 ? totalMl / containerMl : 0;
  const fullGlasses = Math.floor(exactGlasses + 1e-6);
  const partial = exactGlasses - fullGlasses;
  // Always show at least one empty glass after the last filled one so the user can keep adding.
  const glassCount = Math.max(goalGlasses, Math.ceil(exactGlasses - 1e-6) + 1);

  const goalMl = goalGlasses * containerMl;
  const totalTargetMl = planTargetMl > 0 ? planTargetMl : goalMl;
  const totalPct = totalTargetMl > 0 ? Math.min(100, Math.round((totalMl / totalTargetMl) * 100)) : 0;
  const lastFilledIndex = Math.ceil(exactGlasses - 1e-6) - 1; // index of last (partly) filled glass
  const nextIndex = lastFilledIndex + 1;

  const handleGlassClick = (index) => {
    if (busy) return;
    let delta;
    if (index === lastFilledIndex) {
      delta = -Math.min(containerMl, totalMl); // "-" removes one glass
    } else if (index === nextIndex) {
      delta = containerMl; // "+" adds one glass
    } else if (index < lastFilledIndex) {
      delta = index * containerMl - totalMl; // empty down to this glass
    } else {
      delta = (index + 1) * containerMl - totalMl; // fill up to this glass
    }
    delta = Math.round(delta);
    if (delta !== 0) onChangeWater(delta);
  };

  const submitCustom = (e) => {
    e.preventDefault();
    const n = Number(customValue);
    if (!(n > 0)) return;
    onAddCustom(Math.round(unitToMl(n, unit)));
    setCustomValue("");
    setShowCustom(false);
  };

  const linkBtn = {
    background: "transparent",
    border: "none",
    color: ACCENT,
    fontWeight: 800,
    fontSize: "0.85rem",
    letterSpacing: "0.03em",
    textTransform: "uppercase",
    display: "inline-flex",
    alignItems: "center",
    gap: "0.35rem",
    cursor: "pointer",
    padding: "0.25rem 0",
  };

  return (
    <div className="glass-panel" style={{ padding: "1.25rem 1.5rem", borderRadius: "var(--radius-lg)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "0.6rem" }}>
          <h4 style={{ margin: 0, fontSize: "1.2rem" }}>Water</h4>
          <span className="text-muted" style={{ fontSize: "0.95rem" }}>
            {formatAmount(totalMl, unit)} / {formatAmount(goalMl, unit)} {unitLabel(unit)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand water widget" : "Collapse water widget"}
          aria-expanded={!collapsed}
          style={{ background: "transparent", border: "none", cursor: "pointer", color: ACCENT, padding: "0.25rem" }}
        >
          {collapsed ? <ChevronDown size={22} /> : <ChevronUp size={22} />}
        </button>
      </div>

      {!collapsed && (
        <>
          <div
            style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", margin: "0.9rem 0", opacity: busy ? 0.6 : 1 }}
            role="group"
            aria-label="Water glasses"
          >
            {Array.from({ length: glassCount }, (_, i) => {
              const fill = i < fullGlasses ? 1 : i === fullGlasses ? partial : 0;
              const symbol = i === lastFilledIndex ? "-" : i === nextIndex ? "+" : null;
              const label =
                i <= lastFilledIndex
                  ? i === lastFilledIndex
                    ? "Remove one glass"
                    : `Set to ${i} glasses`
                  : i === nextIndex
                    ? "Add one glass"
                    : `Set to ${i + 1} glasses`;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleGlassClick(i)}
                  disabled={busy}
                  title={label}
                  aria-label={label}
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: "2px",
                    cursor: busy ? "wait" : "pointer",
                    borderRadius: "6px",
                    lineHeight: 0,
                  }}
                >
                  <WaterGlassIcon fill={fill} symbol={symbol} />
                </button>
              );
            })}
          </div>

          {settings.showInfoBanner && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "1rem",
                background: "#cff4f6",
                border: "1px solid #a5e8ec",
                borderRadius: "12px",
                padding: "0.75rem 1rem",
                marginBottom: "0.75rem",
                fontSize: "0.92rem",
                color: "var(--ns-text)",
              }}
            >
              <span>Water added here will contribute to your total water target.</span>
              <button
                type="button"
                onClick={onDismissBanner}
                aria-label="Dismiss"
                style={{ background: "transparent", border: "none", cursor: "pointer", color: ACCENT, padding: 0, lineHeight: 0 }}
              >
                <X size={20} />
              </button>
            </div>
          )}

          {settings.showTargetBar && (
            <div
              style={{
                border: "1px solid var(--border-color, #e2e8f0)",
                borderRadius: "12px",
                padding: "0.75rem 1rem",
                background: "var(--ns-surface-alt)",
                marginBottom: "0.75rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.92rem", marginBottom: "0.45rem" }}>
                <span>
                  Total Water - {formatAmount(totalMl, unit)} / {formatAmount(totalTargetMl, unit)} {unitLabel(unit)}
                  {!(planTargetMl > 0) && <span className="text-muted" style={{ fontSize: "0.78rem" }}> (daily goal)</span>}
                </span>
                <span>{totalPct}%</span>
              </div>
              <div style={{ height: "12px", background: "#e2e8f0", borderRadius: "999px", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${totalPct}%`,
                    height: "100%",
                    background: totalPct >= 100 ? "#22c55e" : "#94a3b8",
                    borderRadius: "999px",
                    transition: "width 0.4s ease",
                  }}
                />
              </div>
            </div>
          )}

          {showCustom && (
            <form onSubmit={submitCustom} style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.5rem" }}>
              <input
                type="number"
                min="0"
                step="any"
                className="form-input"
                placeholder={`Amount in ${unitLabel(unit)}`}
                value={customValue}
                onChange={(e) => setCustomValue(e.target.value)}
                autoFocus
                style={{ width: "170px" }}
              />
              <span className="text-muted">{unitLabel(unit)}</span>
              <button type="submit" className="btn btn-primary" disabled={busy || !(Number(customValue) > 0)} style={{ padding: "0.45rem 0.9rem" }}>
                Add
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setShowCustom(false)} style={{ padding: "0.45rem 0.9rem" }}>
                Cancel
              </button>
            </form>
          )}

          <div style={{ display: "flex", gap: "1.75rem", flexWrap: "wrap" }}>
            <button type="button" style={linkBtn} onClick={() => setShowCustom((s) => !s)}>
              <Plus size={18} /> Add Custom
            </button>
            <button type="button" style={linkBtn} onClick={onOpenSettings}>
              <Settings size={18} /> Water Settings
            </button>
          </div>
        </>
      )}
    </div>
  );
}
