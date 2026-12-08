import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  HelpCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import laboratoryService, {
  ExtractedLabValueDto,
  LabExtractionPreviewResponse,
} from "../../services/laboratoryService";

interface EditableRow {
  rawLabel: string;
  originalExtractedValue: string;
  parameterName: string;
  value: string;
  unit: string;
  normalRange: string;
  confidence: number;
  confidenceLevel: "HIGH" | "MEDIUM" | "LOW" | "UNPARSEABLE";
  needsManualEntry: boolean;
  unitConverted: boolean;
  notes?: string | null;
}

interface LabExtractionConfirmPanelProps {
  patientUserId: number | string;
  defaultTitle?: string;
  onConfirmed?: () => Promise<void> | void;
  onCancel?: () => void;
}

const CONFIDENCE_META: Record<
  EditableRow["confidenceLevel"],
  { label: string; bg: string; color: string; border: string; icon: React.ReactNode }
> = {
  HIGH: {
    label: "High Confidence",
    bg: "var(--ns-success-bg, #ecfdf5)",
    color: "var(--ns-success-text, #065f46)",
    border: "var(--ns-success-border, #a7f3d0)",
    icon: <ShieldCheck size={13} aria-hidden="true" />,
  },
  MEDIUM: {
    label: "Review Suggested",
    bg: "var(--ns-info-bg, #eff6ff)",
    color: "var(--ns-info-text, #1e40af)",
    border: "var(--ns-info-border, #bfdbfe)",
    icon: <Sparkles size={13} aria-hidden="true" />,
  },
  LOW: {
    label: "Low Confidence",
    bg: "var(--ns-warning-bg, #fffbeb)",
    color: "var(--ns-warning-text, #92400e)",
    border: "var(--ns-warning-border, #fde68a)",
    icon: <AlertTriangle size={13} aria-hidden="true" />,
  },
  UNPARSEABLE: {
    label: "Enter Manually",
    bg: "var(--ns-danger-bg, #fef2f2)",
    color: "var(--ns-danger-text, #991b1b)",
    border: "var(--ns-danger-border, #fecaca)",
    icon: <HelpCircle size={13} aria-hidden="true" />,
  },
};

export default function LabExtractionConfirmPanel({
  patientUserId,
  defaultTitle = "Laboratory Blood Panel",
  onConfirmed,
  onCancel,
}: LabExtractionConfirmPanelProps) {
  const [title, setTitle] = useState(defaultTitle);
  const [reportDate, setReportDate] = useState(new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<LabExtractionPreviewResponse | null>(null);
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleExtractFile = async (selectedFile: File) => {
    setFile(selectedFile);
    setErrorMsg("");
    setSuccessMsg("");
    setExtracting(true);
    try {
      const res = await laboratoryService.extractLabReport(selectedFile);
      setPreview(res);
      const mapped: EditableRow[] = (res.extractedValues || []).map((v: ExtractedLabValueDto) => ({
        rawLabel: v.rawLabel || v.canonicalName,
        originalExtractedValue: v.needsManualEntry ? "" : v.measuredValueText || "",
        parameterName: v.canonicalName || v.rawLabel,
        value: v.needsManualEntry ? "" : v.measuredValueText || "",
        unit: v.normalizedUnit || v.rawUnit || "",
        normalRange: v.normalRange || "",
        confidence: typeof v.confidence === "number" ? v.confidence : 0,
        confidenceLevel: v.confidenceLevel || (v.needsManualEntry ? "UNPARSEABLE" : "MEDIUM"),
        needsManualEntry: Boolean(v.needsManualEntry),
        unitConverted: Boolean(v.unitConverted),
        notes: v.notes,
      }));
      setRows(mapped);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          "Could not extract text automatically from this file. You can add parameters manually below."
      );
      setPreview(null);
    } finally {
      setExtracting(false);
    }
  };

  const addBlankRow = () => {
    setRows((prev) => [
      ...prev,
      {
        rawLabel: "",
        originalExtractedValue: "",
        parameterName: "",
        value: "",
        unit: "mg/dL",
        normalRange: "",
        confidence: 1,
        confidenceLevel: "HIGH",
        needsManualEntry: false,
        unitConverted: false,
      },
    ]);
  };

  const updateRow = (index: number, patch: Partial<EditableRow>) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const next = { ...row, ...patch };
        if (patch.value !== undefined && patch.value.trim() !== "") {
          next.needsManualEntry = false;
        }
        return next;
      })
    );
  };

  const handleConfirmAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const validToSave = rows.filter(
      (r) => r.parameterName.trim() !== "" && r.value.trim() !== ""
    );

    if (validToSave.length === 0) {
      setErrorMsg("Enter or confirm at least one biomarker value before saving.");
      return;
    }

    setSaving(true);
    try {
      const createdReport = await laboratoryService.createReport({
        patientUserId: Number(patientUserId),
        title: title.trim() || "Laboratory Blood Panel",
        reportDate,
        reportType: "BLOOD_PANEL",
        fileName: preview?.fileName || file?.name || "Manual Entry",
        filePath: preview?.filePath || null,
        fileSize: preview?.fileSize ?? file?.size ?? null,
        notes: notes.trim() || null,
        status: "CONFIRMED",
      });

      const reportId = createdReport.id;
      await laboratoryService.confirmLabValues(reportId, {
        extractionMethod: preview?.extractionMethod || "MANUAL_CONFIRMED",
        values: validToSave.map((r) => ({
          rawLabel: r.rawLabel || r.parameterName,
          originalExtractedValue: r.originalExtractedValue || r.value.trim(),
          parameterName: r.parameterName.trim(),
          value: r.value.trim(),
          unit: r.unit.trim(),
          normalRange: r.normalRange.trim(),
          confidenceScore: r.confidence,
        })),
      });

      const remaining = queuedFiles.slice(1);
      setQueuedFiles(remaining);
      setSuccessMsg(
        `Confirmed and saved ${validToSave.length} biomarker value${validToSave.length === 1 ? "" : "s"}.${remaining.length > 0 ? ` Loading next queued file (${remaining[0].name})...` : " Blank/unconfirmed fields were excluded from calculations."}`
      );
      if (onConfirmed) {
        await onConfirmed();
      }
      if (remaining.length > 0) {
        await handleExtractFile(remaining[0]);
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || "Failed to confirm and save laboratory values.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleConfirmAndSave} className="ns-form-single" style={{ display: "grid", gap: "1rem" }}>
      <div className="ns-alert ns-alert-info" role="note">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>
          Extracted numbers are shown as drafts only. Empty or unreadable values are left blank and{" "}
          <strong>never guessed</strong> — only values you confirm enter nutritional calculations.
        </span>
      </div>

      {errorMsg && (
        <div className="ns-alert ns-alert-danger" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="ns-alert ns-alert-success" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      <div>
        <label className="form-label">Report Title *</label>
        <input
          type="text"
          className="input-field"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="form-label">Report Date *</label>
        <input
          type="date"
          className="input-field"
          value={reportDate}
          onChange={(e) => setReportDate(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="form-label">Upload Lab Report (PDF, PNG, JPG, WEBP)</label>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            padding: "0.9rem 1rem",
            borderRadius: "var(--radius-md)",
            border: "1px dashed var(--border-color)",
            background: "var(--ns-surface-alt)",
            cursor: "pointer",
          }}
        >
          <FileUp size={18} color="var(--primary)" aria-hidden="true" />
          <span style={{ fontSize: "0.88rem", color: "var(--text-main)" }}>
            {extracting
              ? "Extracting parameters from document..."
              : file
                ? `${file.name} (${Math.round(file.size / 1024)} KB)`
                : "Choose PDF or image to extract parameters for review"}
          </span>
          <input
            type="file"
            accept=".pdf,image/*"
            multiple
            disabled={extracting}
            style={{ display: "none" }}
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              if (files.length > 0) {
                setQueuedFiles(files);
                handleExtractFile(files[0]);
              }
            }}
          />
        </label>
      </div>

      {preview?.warnings && preview.warnings.length > 0 && (
        <div className="ns-alert ns-alert-warning" role="status">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            {preview.warnings.map((w, i) => (
              <div key={i}>{w}</div>
            ))}
          </div>
        </div>
      )}

      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            marginBottom: "0.6rem",
          }}
        >
          <h4 style={{ margin: 0, fontSize: "0.96rem", fontWeight: 700, color: "var(--text-main)" }}>
            Review &amp; Confirm Biomarker Values ({rows.length})
          </h4>
          <button type="button" className="btn btn-outline btn-sm" onClick={addBlankRow}>
            <Plus size={14} aria-hidden="true" /> Add Biomarker
          </button>
        </div>

        {rows.length === 0 ? (
          <div
            style={{
              padding: "1rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-color)",
              background: "var(--ns-surface-alt)",
              fontSize: "0.85rem",
              color: "var(--text-muted)",
            }}
          >
            Upload a PDF/image above to extract parameters automatically, or click &ldquo;Add Biomarker&rdquo; to enter values manually.
          </div>
        ) : (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {rows.map((row, idx) => {
              const badge = CONFIDENCE_META[row.confidenceLevel] || CONFIDENCE_META.MEDIUM;
              return (
                <div
                  key={idx}
                  style={{
                    padding: "0.85rem",
                    borderRadius: "var(--radius-md)",
                    border: `1px solid ${row.needsManualEntry ? "var(--ns-danger-border, #fecaca)" : "var(--border-color)"}`,
                    background: "var(--ns-surface)",
                    display: "grid",
                    gap: "0.55rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "0.4rem",
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        fontSize: "0.74rem",
                        fontWeight: 700,
                        padding: "0.2rem 0.55rem",
                        borderRadius: "999px",
                        background: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                      }}
                    >
                      {badge.icon}
                      {badge.label}
                      {row.confidence > 0 ? ` (${Math.round(row.confidence * 100)}%)` : ""}
                    </span>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      {row.unitConverted && (
                        <span style={{ fontSize: "0.74rem", color: "var(--primary)", fontWeight: 600 }}>
                          Unit converted
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove ${row.parameterName || "row"}`}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "var(--ns-danger-text, #dc2626)",
                          cursor: "pointer",
                          padding: "0.2rem",
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: "0.76rem" }}>
                      Parameter Name
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      value={row.parameterName}
                      placeholder="e.g. Hemoglobin"
                      onChange={(e) => updateRow(idx, { parameterName: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: "0.76rem" }}>
                      Measured Value {row.needsManualEntry ? "(Required if known — left empty because unreadable)" : ""}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      className="input-field"
                      value={row.value}
                      placeholder="Leave blank if unavailable — enter number if known"
                      onChange={(e) => updateRow(idx, { value: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: "0.76rem" }}>
                      Unit
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      value={row.unit}
                      placeholder="e.g. mg/dL, g/dL, ng/mL"
                      onChange={(e) => updateRow(idx, { unit: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: "0.76rem" }}>
                      Reference Range
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      value={row.normalRange}
                      placeholder="e.g. 12.0 - 16.0"
                      onChange={(e) => updateRow(idx, { normalRange: e.target.value })}
                    />
                  </div>

                  {row.notes && (
                    <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>{row.notes}</div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <label className="form-label">Clinical Notes (Optional)</label>
        <textarea
          className="input-field"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Fasting 12 hours prior to sample draw"
        />
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
        {onCancel && (
          <button type="button" className="btn btn-outline" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={saving || extracting}>
          <CheckCircle2 size={16} aria-hidden="true" />
          {saving ? "Confirming & Saving..." : "Confirm & Save Values"}
        </button>
      </div>
    </form>
  );
}
