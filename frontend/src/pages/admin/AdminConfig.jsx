import { useEffect, useState } from "react";
import { CheckCircle2, Plus, Save, SlidersHorizontal } from "lucide-react";
import api from "../../services/api";

export default function AdminConfig() {
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedMsg, setSavedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [newKey, setNewKey] = useState("");
  const [newVal, setNewVal] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const loadConfigs = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await api.get("/admin/config");
      setConfigs(res.data?.data || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load platform configuration.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfigs();
  }, []);

  const handleSave = async (cfg) => {
    setSavedMsg("");
    setErrorMsg("");
    try {
      await api.put("/admin/config", cfg);
      setSavedMsg(`Updated "${cfg.configKey}".`);
      await loadConfigs();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || `Failed to save "${cfg.configKey}".`);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newKey.trim()) return;
    setSavedMsg("");
    setErrorMsg("");
    try {
      await api.put("/admin/config", { configKey: newKey.trim(), configValue: newVal, description: newDesc });
      setNewKey("");
      setNewVal("");
      setNewDesc("");
      setSavedMsg("Added new configuration setting.");
      await loadConfigs();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to add configuration setting.");
    }
  };

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <div style={{ background: "var(--ns-surface-alt)", padding: "0.55rem", borderRadius: "10px", color: "var(--primary)" }}>
          <SlidersHorizontal size={22} />
        </div>
        <div>
          <h2 style={{ margin: 0 }}>Platform Content &amp; Policy Configuration</h2>
          <p className="text-muted" style={{ margin: "0.2rem 0 0 0" }}>
            Manage global clinical banners, reminder scheduler switches, and reassessment trigger thresholds.
          </p>
        </div>
      </div>

      {savedMsg && (
        <div className="ns-alert ns-alert-success">
          <CheckCircle2 size={16} /> <span>{savedMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="ns-alert ns-alert-danger">
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="ns-card" style={{ display: "grid", gap: "1rem" }}>
        {loading ? (
          <div className="loading-screen">Loading configuration...</div>
        ) : (
          configs.map((cfg, idx) => (
            <div key={cfg.configKey} style={{ padding: "0.9rem", borderRadius: "var(--radius-md)", border: "1px solid var(--ns-border)", display: "grid", gap: "0.5rem" }}>
              <div style={{ fontWeight: 700, fontFamily: "monospace", fontSize: "0.9rem" }}>{cfg.configKey}</div>
              {cfg.description && <div className="text-muted" style={{ fontSize: "0.8rem" }}>{cfg.description}</div>}
              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                <input
                  type="text"
                  className="input-field"
                  style={{ flex: 1, minWidth: "220px" }}
                  value={cfg.configValue || ""}
                  onChange={(e) => setConfigs(configs.map((c, i) => (i === idx ? { ...c, configValue: e.target.value } : c)))}
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSave(cfg)}>
                  <Save size={14} /> Save
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleAdd} className="ns-card" style={{ display: "grid", gap: "0.75rem" }}>
        <h3 style={{ margin: 0, fontSize: "1rem" }}>Add Config Key</h3>
        <input type="text" className="input-field" placeholder="config.key" value={newKey} onChange={(e) => setNewKey(e.target.value)} required />
        <input type="text" className="input-field" placeholder="Value" value={newVal} onChange={(e) => setNewVal(e.target.value)} />
        <input type="text" className="input-field" placeholder="Description" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
        <button type="submit" className="btn btn-outline" style={{ justifySelf: "start" }}>
          <Plus size={15} /> Create / Update Setting
        </button>
      </form>
    </div>
  );
}
