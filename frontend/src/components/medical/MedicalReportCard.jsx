
import { useState } from "react";
import { formatDate } from "../../utils/dateUtils";
import { FileText, ExternalLink } from "lucide-react";
import Badge from "../common/Badge";
import api from "../../services/api";

export default function MedicalReportCard({ report }) {
  const [docError, setDocError] = useState("");
  if (!report) return null;

  const docUrl = report.filePath || report.fileUrl;
  const summaryText = report.summary || report.description || report.notes;

  const handleOpenDocument = async () => {
    if (!docUrl) return;
    setDocError("");
    try {
      const cleaned = docUrl.replace(/^\/api(?=\/)/, "");
      const res = await api.get(cleaned, { responseType: "blob" });
      const blobUrl = URL.createObjectURL(res.data);
      window.open(blobUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      setDocError(err.response?.data?.message || "Unable to open attached document.");
    }
  };

  return (
    <div className="glass-panel" style={{ padding: "1.25rem", borderRadius: "var(--radius-lg)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ background: "rgba(79, 70, 229, 0.1)", color: "var(--primary)", padding: "0.5rem", borderRadius: "8px" }}>
            <FileText size={20} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: "0.9375rem" }}>{report.title || "Clinical Report"}</h4>
            <span className="text-muted" style={{ fontSize: "0.75rem" }}>
              {formatDate(report.reportDate || report.createdAt)}
            </span>
          </div>
        </div>
        <Badge variant="neutral">{report.reportType || "LAB_REPORT"}</Badge>
      </div>

      {summaryText && (
        <p className="text-muted" style={{ fontSize: "0.8125rem", margin: "0.75rem 0", lineHeight: 1.4 }}>
          {summaryText}
        </p>
      )}

      {docError && (
        <p style={{ fontSize: "0.75rem", color: "#dc2626", margin: "0.4rem 0" }}>{docError}</p>
      )}

      {docUrl && (
        <button
          type="button"
          onClick={handleOpenDocument}
          className="btn btn-outline"
          style={{ width: "100%", fontSize: "0.75rem", display: "inline-flex", justifyContent: "center", alignItems: "center", gap: "0.4rem" }}
        >
          <ExternalLink size={14} /> View Attached Document{report.fileName ? ` (${report.fileName})` : ""}
        </button>
      )}
    </div>
  );
}
