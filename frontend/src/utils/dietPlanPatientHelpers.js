export const getKolkataDate = () => {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
  } catch (_e) {
    return new Date().toISOString().split("T")[0];
  }
};

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const SERVING_UNITS = [
  { label: "Grams (g)", value: "g" },
  { label: "Handful (~28g)", value: "handful" },
  { label: "Tablespoon (~15g)", value: "tbsp" },
  { label: "Teaspoon (~5g)", value: "tsp" },
  { label: "Piece / Whole Fruit", value: "piece" },
  { label: "Cup (~240g)", value: "cup" },
];

export const MEAL_CATEGORIES = [
  { label: "Early Morning", value: "EARLY_MORNING" },
  { label: "Breakfast", value: "BREAKFAST" },
  { label: "Mid-Morning Snack", value: "MID_MORNING" },
  { label: "Lunch", value: "LUNCH" },
  { label: "Evening Snack", value: "EVENING_SNACK" },
  { label: "Dinner", value: "DINNER" },
  { label: "Bedtime Snack", value: "BEDTIME" },
  { label: "Extra / Add-on", value: "ADDITIONAL" },
];

export const formatMealType = (type) => {
  if (!type) return "";
  const map = {
    EARLY_MORNING: "Early Morning",
    BREAKFAST: "Breakfast",
    MID_MORNING: "Mid-Morning Snack",
    LUNCH: "Lunch",
    EVENING_SNACK: "Evening Snack",
    DINNER: "Dinner",
    BEDTIME: "Bedtime Snack",
    ADDITIONAL: "Additional Food"
  };
  return map[type] || type.replace(/_/g, " ");
};

export const cleanMealName = (name) => {
  if (!name) return "";
  return String(name).replace(/^Day\s*\d+\s*([•\-–—:.]\s*)?/i, "").trim();
};

export const formatScheduledTime = (timeStr) => {
  if (!timeStr) return "";
  const trimmed = String(timeStr).trim();
  if (trimmed.includes("IST")) return trimmed;
  // If it matches 24-hr format like "06:30" or "14:30"
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    let hours = parseInt(match24[1], 10);
    const mins = match24[2];
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    const padHours = String(hours).padStart(2, "0");
    return `${padHours}:${mins} ${ampm} IST`;
  }
  return `${trimmed} IST`;
};

export const formatReviewDateTime = (dtStr) => {
  if (!dtStr) return "";
  try {
    const d = new Date(dtStr);
    return d.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }) + " IST";
  } catch (_e) {
    return dtStr;
  }
};

export const formatDateDisplay = (dateStr) => {
  if (!dateStr) return "";
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  } catch (_e) {
    return dateStr;
  }
};

export const formatClinicianDisplay = (name, role) => {
  if (!name) return "";
  let cleanName = name.trim();
  // Strip any trailing role in parenthesis if already present in name
  cleanName = cleanName.replace(/\s*\((Doctor|Dietitian|Clinician|Medical Administrator|Admin)\)$/i, "").trim();

  const roleNormalized = (role || "").toUpperCase();
  let title = cleanName;
  if (roleNormalized === "DOCTOR") {
    if (!cleanName.toLowerCase().startsWith("dr.") && !cleanName.toLowerCase().startsWith("dr ")) {
      title = `Dr. ${cleanName}`;
    }
  }
  const roleLabel = roleNormalized === "DOCTOR" 
    ? "Doctor" 
    : roleNormalized === "DIETITIAN" 
      ? "Dietitian" 
      : roleNormalized === "ADMIN" 
        ? "Medical Administrator" 
        : role ? (role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()) : "";

  return roleLabel ? `${title} (${roleLabel})` : title;
};