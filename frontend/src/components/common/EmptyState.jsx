import { Inbox } from "lucide-react";

export default function EmptyState({
  icon,
  title = "No Data Available",
  message,
  description,
  action,
  secondaryAction,
  style = {},
  className = "",
}) {
  const displayText = description || message || "There is currently no information to display.";

  return (
    <div
      className={`glass-panel ${className}`}
      style={{
        textAlign: "center",
        padding: "3.5rem 2rem",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "var(--radius-lg, 14px)",
        background: "var(--bg-surface, #ffffff)",
        border: "1px dashed var(--border-color, #cbd5e1)",
        ...style,
      }}
    >
      <div
        style={{
          width: "64px",
          height: "64px",
          borderRadius: "50%",
          background: "var(--primary-subtle, #f0f9ff)",
          color: "var(--primary, #0284c7)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "1.25rem",
          boxShadow: "0 2px 8px rgba(2, 132, 199, 0.12)",
        }}
      >
        {icon || <Inbox size={32} />}
      </div>
      <h3
        style={{
          margin: "0 0 0.5rem",
          fontSize: "1.125rem",
          fontWeight: 700,
          color: "var(--text-main, #0f172a)",
        }}
      >
        {title}
      </h3>
      <p
        className="text-muted"
        style={{
          margin: "0 0 1.5rem",
          fontSize: "0.875rem",
          maxWidth: "440px",
          lineHeight: 1.5,
          color: "var(--text-muted, #64748b)",
        }}
      >
        {displayText}
      </p>
      {(action || secondaryAction) && (
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
          {action && <div>{action}</div>}
          {secondaryAction && <div>{secondaryAction}</div>}
        </div>
      )}
    </div>
  );
}
