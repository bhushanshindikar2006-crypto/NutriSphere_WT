import { useState, useEffect } from "react";
import { Users, CheckCircle, Clock, AlertTriangle, Search } from "lucide-react";
import api from "../../services/api";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 15;
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/admin/users");
      const list = res.data?.data || res.data || [];
      setUsers(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load user directory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleStatus = async (u) => {
    const nextStatus = u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      setBusyId(u.id);
      setError("");
      await api.put(`/admin/users/${u.id}/status`, { status: nextStatus });
      await fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update account status.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = async (u, nextRole) => {
    if (!nextRole || nextRole === u.role) return;
    try {
      setBusyId(u.id);
      setError("");
      await api.put(`/admin/users/${u.id}/role`, { role: nextRole });
      await fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user role.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="loading-screen">Loading Platform User Directory...</div>;

  const filtered = users.filter((u) => {
    const matchesRole = filterRole === "ALL" || u.role === filterRole;
    const matchesSearch =
      !search ||
      u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase());
    return matchesRole && matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pagedUsers = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <div style={{ maxWidth: "1150px", margin: "0 auto", display: "grid", gap: "2rem" }}>
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
          <div style={{ background: "rgba(56, 189, 248, 0.15)", padding: "0.5rem", borderRadius: "10px", color: "#38bdf8" }}>
            <Users size={24} />
          </div>
          <h2 style={{ margin: 0 }}>Platform Users & Access Management</h2>
        </div>
        <p className="text-muted" style={{ margin: 0 }}>
          Comprehensive registry of all clinical providers, patients, culinary staff, and administrative accounts.
        </p>
      </div>

      {error && (
        <div className="ns-alert ns-alert-danger">
          <AlertTriangle size={16} /> <span>{error}</span>
        </div>
      )}

      {/* Filters & Search */}
      <div className="glass-panel" style={{ padding: "1.25rem", borderRadius: "var(--radius-lg)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", padding: "0.5rem 1rem", borderRadius: "8px", flex: "1 1 300px" }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            style={{ background: "transparent", border: "none", color: "var(--ns-text)", width: "100%", outline: "none", fontSize: "0.9rem" }}
          />
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {["ALL", "DOCTOR", "DIETITIAN", "PATIENT", "HOTEL", "ADMIN"].map((r) => (
            <button
              key={r}
              onClick={() => { setFilterRole(r); setPage(0); }}
              className={filterRole === r ? "btn btn-primary" : "btn btn-outline"}
              style={{ fontSize: "0.8rem", padding: "0.35rem 0.75rem" }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "var(--radius-lg)", overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.88rem" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--ns-border)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>
              <th style={{ padding: "0.75rem 1rem" }}>User</th>
              <th style={{ padding: "0.75rem 1rem" }}>Role</th>
              <th style={{ padding: "0.75rem 1rem" }}>Account Status</th>
              <th style={{ padding: "0.75rem 1rem" }}>Email Verified</th>
              <th style={{ padding: "0.75rem 1rem" }}>Registered</th>
              <th style={{ padding: "0.75rem 1rem" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pagedUsers.map((u) => (
              <tr key={u.id} style={{ borderBottom: "1px solid var(--ns-border-subtle)" }}>
                <td style={{ padding: "1rem" }}>
                  <div style={{ fontWeight: 600 }}>{u.fullName}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{u.email}</div>
                </td>
                <td style={{ padding: "1rem" }}>
                  <span
                    style={{
                      background:
                        u.role === "DOCTOR"
                          ? "rgba(16, 185, 129, 0.15)"
                          : u.role === "DIETITIAN"
                          ? "rgba(2, 132, 199, 0.14)"
                          : u.role === "ADMIN"
                          ? "rgba(245, 158, 11, 0.15)"
                          : u.role === "HOTEL"
                          ? "rgba(244, 63, 94, 0.15)"
                          : "var(--ns-bg-subtle)",
                      color:
                        u.role === "DOCTOR"
                          ? "#059669"
                          : u.role === "DIETITIAN"
                          ? "#0284c7"
                          : u.role === "ADMIN"
                          ? "#b45309"
                          : u.role === "HOTEL"
                          ? "#e11d48"
                          : "var(--ns-text)",
                      padding: "0.2rem 0.5rem",
                      borderRadius: "4px",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                    }}
                  >
                    {u.role}
                  </span>
                </td>
                <td style={{ padding: "1rem" }}>
                  <span
                    style={{
                      color: u.status === "ACTIVE" ? "var(--primary)" : u.status === "PENDING" ? "var(--accent)" : "#ef4444",
                      fontWeight: 600,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.3rem",
                    }}
                  >
                    {u.status === "ACTIVE" ? <CheckCircle size={14} /> : u.status === "PENDING" ? <Clock size={14} /> : <AlertTriangle size={14} />}
                    {u.status}
                  </span>
                </td>
                <td style={{ padding: "1rem" }}>
                  {u.emailVerified ? (
                    <span style={{ color: "var(--primary)" }}>Verified</span>
                  ) : (
                    <span style={{ color: "var(--text-muted)" }}>Unverified</span>
                  )}
                </td>
                <td style={{ padding: "1rem", color: "var(--text-muted)" }}>
                  {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "Active"}
                </td>
                <td style={{ padding: "1rem" }}>
                  {u.role !== "ADMIN" && (
                    <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={busyId === u.id}
                        onClick={() => handleToggleStatus(u)}
                      >
                        {busyId === u.id ? "Updating..." : u.status === "ACTIVE" ? "Suspend" : "Activate"}
                      </button>
                      <select
                        className="input-field"
                        aria-label={`Change role for ${u.fullName}`}
                        disabled={busyId === u.id}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        style={{ width: "auto", padding: "0.25rem 0.5rem", fontSize: "0.78rem" }}
                      >
                        <option value="PATIENT">PATIENT</option>
                        <option value="DOCTOR">DOCTOR</option>
                        <option value="DIETITIAN">DIETITIAN</option>
                        <option value="HOTEL">HOTEL</option>
                      </select>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {totalPages > 1 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid var(--ns-border)" }}>
            <button type="button" className="btn btn-outline btn-sm" disabled={safePage <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              Previous
            </button>
            <span className="text-muted" style={{ fontSize: "0.84rem" }}>
              Page {safePage + 1} of {totalPages} ({filtered.length} users)
            </span>
            <button type="button" className="btn btn-outline btn-sm" disabled={safePage + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
