import { useState, useEffect, useCallback } from "react";
import { Droplets, Plus, Edit2, Trash2, Check, X, ChevronLeft, ChevronRight } from "lucide-react";
import { waterLogService } from "../../services/waterLogService";

const DEFAULT_TARGET_ML = 2500;

// Local YYYY-MM-DD (toISOString would shift the date for timezones ahead of UTC, e.g. IST).
const toLocalDateString = (d) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const currentTimeHHmm = () => new Date().toTimeString().slice(0, 5);
const shiftDate = (dateStr, days) => {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toLocalDateString(d);
};
const formatTime = (t) => (t ? String(t).slice(0, 5) : "");
const amountOf = (log) => Number(log.amountMl ?? log.amount ?? 0);

export default function WaterLogging() {
  const today = toLocalDateString(new Date());
  const [selectedDate, setSelectedDate] = useState(today);
  const [logs, setLogs] = useState([]);
  const [targetMl, setTargetMl] = useState(DEFAULT_TARGET_ML);
  const [customMl, setCustomMl] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ amountMl: "", logTime: "", notes: "" });
  const [savingEdit, setSavingEdit] = useState(false);

  const isToday = selectedDate === today;

  const fetchWater = useCallback(async (date) => {
    setLoading(true);
    setError("");
    try {
      const [logsRes, summaryRes] = await Promise.all([
        waterLogService.getWaterLogsByDate(date),
        waterLogService.getWaterSummary(date).catch(() => null),
      ]);
      setLogs(logsRes.data?.data || []);
      const target = summaryRes?.data?.data?.targetMl;
      setTargetMl(target && target > 0 ? target : DEFAULT_TARGET_ML);
    } catch (err) {
      console.error("Failed to load water logs", err);
      setError("Failed to load hydration entries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setEditingId(null);
    fetchWater(selectedDate);
  }, [selectedDate, fetchWater]);

  const todayTotal = logs.reduce((acc, log) => acc + amountOf(log), 0);
  const pct = Math.min(100, Math.round((todayTotal / targetMl) * 100));

  const handleAddWater = async (amount) => {
    const ml = Number(amount);
    if (!ml || ml <= 0) return;
    setSubmitting(true);
    setError("");
    try {
      await waterLogService.logWater({
        amountMl: ml,
        logDate: selectedDate,
        logTime: isToday ? currentTimeHHmm() : "12:00",
      });
      await fetchWater(selectedDate);
      setCustomMl("");
    } catch (err) {
      console.error("Failed to log water", err);
      setError(err.response?.data?.message || "Failed to log hydration.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (log) => {
    setEditingId(log.id);
    setEditForm({
      amountMl: amountOf(log) || 250,
      logTime: formatTime(log.logTime),
      notes: log.notes || "",
    });
  };

  const handleSaveEdit = async (id) => {
    const ml = Number(editForm.amountMl);
    if (!ml || ml <= 0) {
      setError("Amount must be greater than 0 mL.");
      return;
    }
    setSavingEdit(true);
    setError("");
    try {
      const payload = { amountMl: ml, notes: editForm.notes };
      if (editForm.logTime) payload.logTime = editForm.logTime;
      await waterLogService.updateWaterLog(id, payload);
      setEditingId(null);
      await fetchWater(selectedDate);
    } catch (err) {
      console.error("Failed to update water log", err);
      setError(err.response?.data?.message || "Failed to update water entry.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this hydration entry?")) return;
    setError("");
    try {
      await waterLogService.deleteWaterLog(id);
      await fetchWater(selectedDate);
    } catch (err) {
      console.error("Failed to delete water log", err);
      setError(err.response?.data?.message || "Failed to delete water entry.");
    }
  };

  const dateLabel = isToday
    ? "Today"
    : new Date(`${selectedDate}T00:00:00`).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  return (
    <div style={{ maxWidth: "680px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div>
        <h2 style={{ margin: "0 0 0.25rem 0" }}>Hydration Tracker</h2>
        <p className="text-muted" style={{ margin: 0 }}>
          Track your daily water intake to maintain cellular hydration and metabolic health.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Progress Card */}
      <div className="glass-panel" style={{ padding: "2rem", borderRadius: "var(--radius-lg)", textAlign: "center" }}>
        <div style={{ display: "inline-flex", padding: "1rem", borderRadius: "50%", background: "rgba(59, 130, 246, 0.1)", color: "#3B82F6", marginBottom: "1rem" }}>
          <Droplets size={40} />
        </div>

        <p className="text-muted" style={{ margin: "0 0 0.25rem 0", fontSize: "0.85rem", fontWeight: 600 }}>{dateLabel}</p>
        <h3 style={{ fontSize: "2.25rem", margin: "0 0 0.25rem 0", color: "#3B82F6" }}>
          {todayTotal} <span style={{ fontSize: "1.25rem", color: "var(--text-muted)", fontWeight: 400 }}>/ {targetMl} mL</span>
        </h3>
        <p className="text-muted" style={{ margin: 0, fontSize: "0.9rem" }}>
          {pct}% of daily target reached
        </p>

        <div style={{ height: "10px", background: "var(--border-color)", borderRadius: "5px", overflow: "hidden", margin: "1.5rem 0 1rem 0" }}>
          <div
            style={{
              height: "100%",
              width: `${pct}%`,
              background: "linear-gradient(90deg, #3B82F6, #60A5FA)",
              borderRadius: "5px",
              transition: "width 0.4s ease",
            }}
          />
        </div>
      </div>

      {/* Quick Add Buttons */}
      <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)" }}>
        <h4 style={{ margin: "0 0 1rem 0" }}>
          Quick Add Hydration {!isToday && <span className="text-muted" style={{ fontWeight: 400, fontSize: "0.85rem" }}>({dateLabel})</span>}
        </h4>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem", marginBottom: "1.25rem" }}>
          {[
            { label: "Glass (250 mL)", amount: 250 },
            { label: "Bottle (500 mL)", amount: 500 },
            { label: "Flask (750 mL)", amount: 750 },
          ].map((item) => (
            <button
              key={item.amount}
              className="btn btn-outline"
              disabled={submitting}
              onClick={() => handleAddWater(item.amount)}
              style={{ padding: "1rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.25rem" }}
            >
              <Droplets size={20} color="#3B82F6" />
              <strong style={{ fontSize: "0.9rem" }}>+{item.amount} mL</strong>
              <span className="text-muted" style={{ fontSize: "0.75rem" }}>{item.label}</span>
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddWater(customMl);
          }}
          style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}
        >
          <input
            type="number"
            min="1"
            className="input-field"
            placeholder="Custom amount in mL (e.g. 350)"
            value={customMl}
            onChange={(e) => setCustomMl(e.target.value)}
            style={{ flex: 1, minWidth: "180px" }}
          />
          <button type="submit" className="btn btn-primary" disabled={submitting || !customMl}>
            <Plus size={16} /> Add Custom
          </button>
        </form>
      </div>

      {/* Update Water Logs */}
      <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
          <div>
            <h4 style={{ margin: 0 }}>Update Water Logs</h4>
            <p className="text-muted" style={{ margin: "0.2rem 0 0 0", fontSize: "0.8rem" }}>
              Pick a day to correct the amount, time or note of any entry.
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <button
              type="button"
              className="btn btn-outline"
              title="Previous day"
              aria-label="Previous day"
              onClick={() => setSelectedDate((d) => shiftDate(d, -1))}
              style={{ padding: "0.35rem 0.5rem" }}
            >
              <ChevronLeft size={16} />
            </button>
            <input
              type="date"
              className="form-input"
              value={selectedDate}
              max={today}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value > today ? today : e.target.value)}
              style={{ width: "auto" }}
            />
            <button
              type="button"
              className="btn btn-outline"
              title="Next day"
              aria-label="Next day"
              disabled={isToday}
              onClick={() => setSelectedDate((d) => shiftDate(d, 1))}
              style={{ padding: "0.35rem 0.5rem" }}
            >
              <ChevronRight size={16} />
            </button>
            {!isToday && (
              <button type="button" className="btn btn-outline" onClick={() => setSelectedDate(today)} style={{ padding: "0.35rem 0.7rem", fontSize: "0.8rem" }}>
                Today
              </button>
            )}
          </div>
        </div>

        <p style={{ margin: "0 0 0.75rem 0", fontSize: "0.85rem", fontWeight: 600 }}>
          {dateLabel}: {logs.length} {logs.length === 1 ? "entry" : "entries"}
        </p>

        {loading ? (
          <p className="text-muted" style={{ textAlign: "center", margin: 0, padding: "1rem" }}>Loading entries...</p>
        ) : logs.length === 0 ? (
          <p className="text-muted" style={{ textAlign: "center", margin: 0, padding: "1rem" }}>
            {isToday ? "No water logged yet today. Drink a glass of water to get started!" : "No water logged on this day."}
          </p>
        ) : (
          <div style={{ display: "grid", gap: "0.6rem" }}>
            {logs.map((log, idx) => {
              if (editingId === log.id) {
                return (
                  <form
                    key={log.id || idx}
                    onSubmit={(e) => { e.preventDefault(); handleSaveEdit(log.id); }}
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "flex-end",
                      gap: "0.6rem",
                      padding: "0.75rem 1rem",
                      background: "#eff6ff",
                      borderRadius: "var(--radius-md)",
                      border: "2px solid #3b82f6",
                    }}
                  >
                    <label style={{ display: "grid", gap: "0.2rem", fontSize: "0.75rem", color: "#64748b" }}>
                      Amount (mL)
                      <input
                        type="number"
                        min="1"
                        step="10"
                        required
                        className="form-input"
                        style={{ width: "110px" }}
                        value={editForm.amountMl}
                        onChange={(e) => setEditForm({ ...editForm, amountMl: e.target.value })}
                        autoFocus
                      />
                    </label>
                    <label style={{ display: "grid", gap: "0.2rem", fontSize: "0.75rem", color: "#64748b" }}>
                      Time
                      <input
                        type="time"
                        className="form-input"
                        style={{ width: "120px" }}
                        value={editForm.logTime}
                        onChange={(e) => setEditForm({ ...editForm, logTime: e.target.value })}
                      />
                    </label>
                    <label style={{ display: "grid", gap: "0.2rem", fontSize: "0.75rem", color: "#64748b", flex: 1, minWidth: "140px" }}>
                      Note
                      <input
                        type="text"
                        className="form-input"
                        maxLength={255}
                        placeholder="Optional"
                        value={editForm.notes}
                        onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      />
                    </label>
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      <button type="submit" className="btn btn-primary" disabled={savingEdit} style={{ padding: "0.45rem 0.8rem", fontSize: "0.8rem" }}>
                        <Check size={14} /> {savingEdit ? "Saving..." : "Save"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="btn btn-outline"
                        title="Cancel"
                        aria-label="Cancel edit"
                        style={{ padding: "0.45rem 0.7rem", fontSize: "0.8rem" }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </form>
                );
              }

              return (
                <div
                  key={log.id || idx}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem 1rem",
                    background: "var(--bg-surface)",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", minWidth: 0 }}>
                    <Droplets size={16} color="#3B82F6" />
                    <div style={{ minWidth: 0 }}>
                      <span style={{ fontWeight: 600 }}>{amountOf(log)} mL</span>
                      {log.notes && (
                        <div className="text-muted" style={{ fontSize: "0.78rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {log.notes}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexShrink: 0 }}>
                    <span className="text-muted" style={{ fontSize: "0.8rem" }}>{formatTime(log.logTime) || "—"}</span>
                    <button
                      onClick={() => handleStartEdit(log)}
                      className="btn btn-outline"
                      title="Edit water log"
                      aria-label="Edit water log"
                      style={{ padding: "0.3rem 0.5rem", fontSize: "0.75rem" }}
                    >
                      <Edit2 size={13} color="#3b82f6" />
                    </button>
                    <button
                      onClick={() => handleDelete(log.id)}
                      className="btn btn-outline"
                      title="Delete water log"
                      aria-label="Delete water log"
                      style={{ padding: "0.3rem 0.5rem", fontSize: "0.75rem", color: "#ef4444" }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
