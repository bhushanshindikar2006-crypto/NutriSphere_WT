// Per-user water widget preferences, stored in the browser.

export const ML_PER_UNIT = {
  ml: 1,
  floz: 29.5735,
  cups: 240,
};

export const UNIT_LABELS = {
  floz: "fl oz",
  ml: "mL",
  cups: "cups",
};

export const DEFAULT_WATER_SETTINGS = {
  showWidget: true,
  showEntries: true,
  showTargetBar: true,
  showInfoBanner: true,
  unit: "cups",
  goalGlasses: 8,
  containerMl: 240,
};

const storageKey = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    return `waterSettings:${user?.userId ?? "anon"}`;
  } catch {
    return "waterSettings:anon";
  }
};

export const loadWaterSettings = () => {
  try {
    const raw = localStorage.getItem(storageKey());
    if (!raw) return { ...DEFAULT_WATER_SETTINGS };
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_WATER_SETTINGS, ...parsed };
    if (!ML_PER_UNIT[merged.unit]) merged.unit = DEFAULT_WATER_SETTINGS.unit;
    if (!(merged.containerMl > 0)) merged.containerMl = DEFAULT_WATER_SETTINGS.containerMl;
    if (!(merged.goalGlasses > 0)) merged.goalGlasses = DEFAULT_WATER_SETTINGS.goalGlasses;
    return merged;
  } catch {
    return { ...DEFAULT_WATER_SETTINGS };
  }
};

export const saveWaterSettings = (settings) => {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(settings));
  } catch {
    // Storage unavailable (private mode etc.) - settings apply for this session only.
  }
};

export const mlToUnit = (ml, unit) => ml / (ML_PER_UNIT[unit] || 1);
export const unitToMl = (value, unit) => value * (ML_PER_UNIT[unit] || 1);

/** Formats a mL amount in the chosen unit, e.g. "5", "11.41", "250". */
export const formatAmount = (ml, unit) => {
  const v = mlToUnit(ml, unit);
  if (unit === "ml") return String(Math.round(v));
  const decimals = unit === "cups" ? 2 : 1;
  return String(Number(v.toFixed(decimals)));
};

export const unitLabel = (unit) => UNIT_LABELS[unit] || unit;
