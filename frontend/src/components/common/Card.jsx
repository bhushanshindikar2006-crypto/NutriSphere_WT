export default function Card({
  children,
  title,
  subtitle,
  action,
  icon,
  footer,
  style = {},
  className = "",
  onClick,
}) {
  return (
    <div
      className={`glass-panel ${className}`}
      onClick={onClick}
      style={{
        background: "var(--bg-surface, #ffffff)",
        border: "1px solid var(--border-color, #e2e8f0)",
        padding: "1.5rem",
        borderRadius: "var(--radius-lg, 14px)",
        boxShadow: "var(--shadow-sm, 0 1px 3px rgba(0,0,0,0.05))",
        ...(onClick ? { cursor: "pointer" } : {}),
        ...style,
      }}
    >
      {(title || action || icon) && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: subtitle ? "0.35rem" : "1rem",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            {icon && <span style={{ display: "inline-flex", color: "var(--primary, #0284c7)" }}>{icon}</span>}
            {title && (
              <h3
                style={{
                  fontSize: "1.125rem",
                  fontWeight: 700,
                  margin: 0,
                  color: "var(--text-main, #0f172a)",
                }}
              >
                {title}
              </h3>
            )}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {subtitle && (
        <p
          className="text-muted"
          style={{
            fontSize: "0.875rem",
            marginBottom: "1rem",
            color: "var(--text-muted, #64748b)",
          }}
        >
          {subtitle}
        </p>
      )}
      <div>{children}</div>
      {footer && (
        <div
          style={{
            marginTop: "1.25rem",
            paddingTop: "1rem",
            borderTop: "1px solid var(--border-subtle, #f1f5f9)",
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
}
