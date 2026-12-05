import { useEffect, useState } from "react";
import Modal from "../common/Modal";
import WaterGlassIcon from "./WaterGlassIcon";
import {
  DEFAULT_WATER_SETTINGS,
  UNIT_LABELS,
  formatAmount,
  unitToMl,
  unitLabel,
} from "../../utils/waterSettings";

const ACCENT = "#0284c7";

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      style={{
        width: "52px",
        height: "28px",
        borderRadius: "999px",
        border: checked ? `1px solid ${ACCENT}` : "1px solid var(--ns-border)",
        background: checked ? ACCENT : "#f1f5f9",
        position: "relative",
        cursor: "pointer",
        transition: "background 0.2s ease",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: "3px",
          left: checked ? "27px" : "3px",
          width: "20px",
          height: "20px",
          borderRadius: "50%",
          background: checked ? "#ffffff" : "#94a3b8",
          transition: "left 0.2s ease",
        }}
      />
    </button>
  );
}

function Row({ label, children, indent }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1rem",
        flexWrap: "wrap",
        padding: "0.75rem 0",
        paddingLeft: indent ? "1.25rem" : 0,
      }}
    >
      <span style={{ fontWeight: 600, fontSize: "0.95rem", color: "var(--text-main, #0f172a)" }}>{label}</span>
      {children}
    </div>
  );
}

export default function WaterSettingsModal({ isOpen, onClose, settings, onSave }) {
  const [draft, setDraft] = useState(settings);
  const [containerInput, setContainerInput] = useState("");

  useEffect(() => {
    if (isOpen) {
      setDraft(settings);
      setContainerInput(formatAmount(settings.containerMl, settings.unit));
    }
  }, [isOpen, settings]);

  const update = (patch) => setDraft((d) => ({ ...d, ...patch }));

  const changeUnit = (unit) => {
    update({ unit });
    setContainerInput(formatAmount(draft.containerMl, unit));
  };

  const changeContainer = (value) => {
    setContainerInput(value);
    const n = Number(value);
    if (n > 0) update({ containerMl: Math.round(unitToMl(n, draft.unit)) });
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  const handleReset = () => {
    setDraft({ ...DEFAULT_WATER_SETTINGS });
    setContainerInput(formatAmount(DEFAULT_WATER_SETTINGS.containerMl, DEFAULT_WATER_SETTINGS.unit));
  };

  const goalOptions = Array.from({ length: 17 }, (_, i) => i + 4); // 4..20 glasses

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Water Settings" maxWidth="560px">
      <div style={{ display: "grid" }}>
        <Row label="Show water widget">
          <Toggle label="Show water widget" checked={draft.showWidget} onChange={(v) => update({ showWidget: v })} />
        </Row>
        <Row label="Show water entries list">
          <Toggle label="Show water entries list" checked={draft.showEntries} onChange={(v) => update({ showEntries: v })} />
        </Row>
        <Row label="Show total water target bar">
          <Toggle label="Show total water target bar" checked={draft.showTargetBar} onChange={(v) => update({ showTargetBar: v })} />
        </Row>

        <Row label="Units">
          <div
            role="radiogroup"
            aria-label="Units"
            style={{ display: "flex", border: "1px solid var(--ns-border)", borderRadius: "999px", padding: "3px", background: "var(--ns-surface-alt)" }}
          >
            {Object.keys(UNIT_LABELS).map((u) => {
              const active = draft.unit === u;
              return (
                <button
                  key={u}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => changeUnit(u)}
                  style={{
                    border: "none",
                    borderRadius: "999px",
                    padding: "0.4rem 1.1rem",
                    fontWeight: 700,
                    fontSize: "0.9rem",
                    cursor: "pointer",
                    background: active ? "#0f172a" : "transparent",
                    color: active ? "#ffffff" : "#0f172a",
                  }}
                >
                  {UNIT_LABELS[u]}
                </button>
              );
            })}
          </div>
        </Row>

        <Row label="Daily drinking water goal">
          <select
            className="form-input"
            value={draft.goalGlasses}
            onChange={(e) => update({ goalGlasses: Number(e.target.value) })}
            style={{ width: "auto", minWidth: "200px" }}
          >
            {goalOptions.map((g) => (
              <option key={g} value={g}>
                {formatAmount(g * draft.containerMl, draft.unit)} {unitLabel(draft.unit)} / {g} Glasses
              </option>
            ))}
          </select>
        </Row>

        <Row label="Container size">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <WaterGlassIcon fill={1} size={30} />
            <span style={{ fontWeight: 600 }}>1 Water Glass =</span>
            <input
              type="number"
              min="0"
              step={draft.unit === "ml" ? 10 : 0.25}
              className="form-input"
              aria-label={`Container size in ${unitLabel(draft.unit)}`}
              value={containerInput}
              onChange={(e) => changeContainer(e.target.value)}
              style={{ width: "90px", textAlign: "center" }}
            />
            <span>{unitLabel(draft.unit)}</span>
          </div>
        </Row>
        {draft.unit !== "ml" && (
          <p className="text-muted" style={{ margin: "0 0 0.5rem 0", fontSize: "0.8rem", textAlign: "right" }}>
            ≈ {Math.round(draft.containerMl)} mL per glass
          </p>
        )}

        <p className="text-muted" style={{ margin: "0.75rem 0 1.25rem 0", fontSize: "0.85rem" }}>
          Water added in the water widget will contribute to your total water target.
        </p>

        <div style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-outline" onClick={handleReset}>
            Reset to defaults
          </button>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              Save Settings
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
