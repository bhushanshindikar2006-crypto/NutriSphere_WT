import { useEffect, useState } from "react";
import { Activity, Cpu, Database, RefreshCw, ShieldCheck } from "lucide-react";
import api from "../../services/api";

export default function AdminSystemHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHealth = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/admin/system-health");
      setHealth(res.data?.data || null);
    } catch (err) {
      setHealth(null);
      setError(err.response?.data?.message || "Unable to retrieve system health metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHealth();
  }, []);

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ background: "var(--ns-surface-alt)", padding: "0.55rem", borderRadius: "10px", color: "var(--primary)" }}>
            <Activity size={22} />
          </div>
          <div>
            <h2 style={{ margin: 0 }}>Platform System Health</h2>
            <p className="text-muted" style={{ margin: "0.2rem 0 0 0" }}>
              Live database readiness, JVM memory telemetry, active clinical datasets, and scheduled background jobs.
            </p>
          </div>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadHealth}>
          <RefreshCw size={15} /> Refresh Telemetry
        </button>
      </div>

      {loading ? (
        <div className="loading-screen">Checking system telemetry...</div>
      ) : !health ? (
        <div className="ns-alert ns-alert-danger">{error || "Unable to retrieve system health metrics."}</div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
            <div className="ns-card">
              <div className="text-muted" style={{ fontSize: "0.8rem" }}>Overall Status</div>
              <div style={{ marginTop: "0.5rem" }}>
                <span className={`ns-chip ${health.status === "HEALTHY" ? "ns-chip-success" : "ns-chip-warning"}`}>
                  <ShieldCheck size={14} /> {health.status}
                </span>
              </div>
            </div>

            <div className="ns-card">
              <div className="text-muted" style={{ fontSize: "0.8rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <Database size={14} /> Database Connectivity
              </div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, marginTop: "0.35rem" }}>{health.databaseStatus}</div>
              <div className="text-muted" style={{ fontSize: "0.78rem" }}>{health.totalUserRecords} registered accounts</div>
            </div>

            <div className="ns-card">
              <div className="text-muted" style={{ fontSize: "0.8rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <Cpu size={14} /> JVM Heap Usage
              </div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, marginTop: "0.35rem" }}>
                {health.jvmUsedMemoryMb} / {health.jvmMaxMemoryMb} MB
              </div>
              <div className="text-muted" style={{ fontSize: "0.78rem" }}>{health.availableProcessors} vCPUs • Uptime {health.uptimeSeconds}s</div>
            </div>
          </div>

          <div className="ns-card">
            <h3 style={{ marginTop: 0 }}>Versioned Nutrition Reference Datasets</h3>
            <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
              {(health.referenceDatasets || []).map((ds) => (
                <span key={ds} className="ns-chip ns-chip-info">{ds}</span>
              ))}
            </div>
          </div>

          <div className="ns-card">
            <h3 style={{ marginTop: 0 }}>Active @Scheduled Jobs</h3>
            <ul style={{ margin: 0, paddingLeft: "1.25rem", display: "grid", gap: "0.45rem" }}>
              {(health.scheduledJobs || []).map((job) => (
                <li key={job} style={{ fontSize: "0.9rem" }}>{job}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
