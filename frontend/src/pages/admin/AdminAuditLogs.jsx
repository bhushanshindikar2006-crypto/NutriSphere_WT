import { useEffect, useState } from "react";
import { ScrollText, RefreshCw } from "lucide-react";
import api from "../../services/api";

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [entityTypeFilter, setEntityTypeFilter] = useState("");
  const [userIdFilter, setUserIdFilter] = useState("");

  const fetchLogs = async (p = page, overrides = null) => {
    setLoading(true);
    setError("");
    const act = overrides ? overrides.action : actionFilter;
    const ent = overrides ? overrides.entityType : entityTypeFilter;
    const uid = overrides ? overrides.userId : userIdFilter;
    try {
      const params = new URLSearchParams({ page: String(p), size: "25" });
      if (act.trim()) params.set("action", act.trim());
      if (ent.trim()) params.set("entityType", ent.trim());
      if (uid.trim()) params.set("userId", uid.trim());
      const res = await api.get(`/admin/audit-logs?${params.toString()}`);
      const data = res.data?.data;
      setLogs(data?.content || []);
      setTotalPages(data?.totalPages || 0);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return (
    <div style={{ maxWidth: "1150px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ background: "var(--ns-surface-alt)", padding: "0.55rem", borderRadius: "10px", color: "var(--primary)" }}>
            <ScrollText size={22} />
          </div>
          <div>
            <h2 style={{ margin: 0 }}>Security &amp; Clinical Audit Logs</h2>
            <p className="text-muted" style={{ margin: "0.2rem 0 0 0" }}>
              Immutable chronological trail of authentications, approvals, consent changes, and DPDP data events.
            </p>
          </div>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => fetchLogs(page)}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <div className="ns-alert ns-alert-danger">{error}</div>}

      <div className="ns-card" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "flex-end" }}>
        <div>
          <label className="form-label" htmlFor="audit-action-filter">Action</label>
          <input
            id="audit-action-filter"
            type="text"
            className="input-field"
            placeholder="e.g. LOGIN_SUCCESS"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          />
        </div>
        <div>
          <label className="form-label" htmlFor="audit-entity-filter">Entity Type</label>
          <input
            id="audit-entity-filter"
            type="text"
            className="input-field"
            placeholder="e.g. USER, DIET_PLAN"
            value={entityTypeFilter}
            onChange={(e) => setEntityTypeFilter(e.target.value)}
          />
        </div>
        <div>
          <label className="form-label" htmlFor="audit-user-filter">User ID</label>
          <input
            id="audit-user-filter"
            type="number"
            className="input-field"
            placeholder="e.g. 5"
            value={userIdFilter}
            onChange={(e) => setUserIdFilter(e.target.value)}
            style={{ width: "120px" }}
          />
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => { setPage(0); fetchLogs(0); }}>
          Apply Filters
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            setActionFilter("");
            setEntityTypeFilter("");
            setUserIdFilter("");
            setPage(0);
            fetchLogs(0, { action: "", entityType: "", userId: "" });
          }}
        >
          Clear
        </button>
      </div>

      <div className="ns-card" style={{ overflowX: "auto" }}>
        {loading ? (
          <div className="loading-screen">Loading audit log entries...</div>
        ) : logs.length === 0 ? (
          <p className="text-muted" style={{ padding: "1.5rem", textAlign: "center" }}>No audit events recorded yet.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.86rem", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--ns-border)", color: "var(--ns-text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>
                <th style={{ padding: "0.65rem 0.85rem" }}>Timestamp</th>
                <th style={{ padding: "0.65rem 0.85rem" }}>User ID</th>
                <th style={{ padding: "0.65rem 0.85rem" }}>Action</th>
                <th style={{ padding: "0.65rem 0.85rem" }}>Target</th>
                <th style={{ padding: "0.65rem 0.85rem" }}>Description</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} style={{ borderBottom: "1px solid var(--ns-border-subtle)" }}>
                  <td style={{ padding: "0.7rem 0.85rem", whiteSpace: "nowrap" }}>
                    {log.createdAt ? new Date(log.createdAt).toLocaleString() : "—"}
                  </td>
                  <td style={{ padding: "0.7rem 0.85rem" }}>#{log.userId || "System"}</td>
                  <td style={{ padding: "0.7rem 0.85rem" }}>
                    <span className="ns-chip ns-chip-info">{log.action}</span>
                  </td>
                  <td style={{ padding: "0.7rem 0.85rem" }}>
                    {log.entityType || "—"} {log.entityId ? `#${log.entityId}` : ""}
                  </td>
                  <td style={{ padding: "0.7rem 0.85rem", color: "var(--ns-text-muted)" }}>{log.description || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "1rem" }}>
            <button type="button" className="btn btn-outline btn-sm" disabled={page <= 0} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <span className="text-muted" style={{ fontSize: "0.85rem" }}>
              Page {page + 1} of {totalPages}
            </span>
            <button type="button" className="btn btn-outline btn-sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
