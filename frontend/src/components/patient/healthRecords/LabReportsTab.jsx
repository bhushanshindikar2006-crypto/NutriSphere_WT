import { FileText, Upload } from "lucide-react";
import Card from "../../common/Card";
import StatusBadge from "../../common/StatusBadge";
import EmptyState from "../../common/EmptyState";
import LabExtractionConfirmPanel from "../../medical/LabExtractionConfirmPanel";

export default function LabReportsTab({
  patientUserId,
  reports = [],
  showUploadModal,
  setShowUploadModal,
  onRefresh,
  setUploadSuccess,
}) {
  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      {reports.length === 0 ? (
        <Card style={{ padding: "3rem 1.5rem" }}>
          <EmptyState
            icon={<FileText size={42} color="var(--primary)" />}
            title="No Laboratory Reports Uploaded"
            description="Upload your blood panel PDF or image. Extracted biomarkers are shown for your confirmation with confidence scores before entering nutrition calculations."
            action={
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="btn btn-primary"
                style={{ marginTop: "1rem", display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
              >
                <Upload size={16} /> Upload &amp; Extract Blood Report
              </button>
            }
          />
        </Card>
      ) : (
        <div style={{ display: "grid", gap: "1rem" }}>
          {reports.map((r) => (
            <Card key={r.id} style={{ padding: "1.25rem", background: "var(--ns-surface)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <h4 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)", margin: 0 }}>
                      {r.title || "Laboratory Blood Panel"}
                    </h4>
                    <StatusBadge status={r.status || "CONFIRMED"} />
                  </div>
                  <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                    Date of Report: {r.reportDate || "Recent"} • {r.fileName || "Lab Panel"}
                  </span>
                </div>
              </div>

              {r.notes && (
                <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>{r.notes}</p>
              )}

              {r.values && r.values.length > 0 && (
                <div style={{ marginTop: "0.85rem", background: "var(--ns-surface-alt)", borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border-color)" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                    <thead>
                      <tr style={{ background: "var(--ns-bg-subtle)", textAlign: "left", color: "var(--text-muted)" }}>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Parameter</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Value</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Normal Range</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.values.map((v, i) => (
                        <tr key={i} style={{ borderBottom: "1px solid var(--ns-border-subtle)" }}>
                          <td style={{ padding: "0.45rem 0.75rem", fontWeight: 600 }}>{v.parameterName}</td>
                          <td style={{ padding: "0.45rem 0.75rem", fontWeight: 700, color: "var(--primary)" }}>{v.value} {v.unit}</td>
                          <td style={{ padding: "0.45rem 0.75rem", color: "var(--text-muted)" }}>{v.normalRange || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {showUploadModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "1rem",
          }}
        >
          <div
            className="glass-panel"
            style={{
              width: "100%",
              maxWidth: "640px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "var(--ns-surface)",
              padding: "1.75rem",
              borderRadius: "var(--radius-lg)",
            }}
          >
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Upload size={18} color="var(--primary)" /> Upload &amp; Confirm Laboratory Report
            </h3>

            <LabExtractionConfirmPanel
              patientUserId={patientUserId}
              onCancel={() => setShowUploadModal(false)}
              onConfirmed={async () => {
                setShowUploadModal(false);
                if (setUploadSuccess) {
                  setUploadSuccess("Confirmed laboratory values saved to your clinical profile.");
                }
                if (onRefresh) await onRefresh();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
