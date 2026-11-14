import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorState({
  title = "Something Went Wrong",
  message,
  error,
  onRetry,
  retryText = "Try Again",
  action,
  style = {},
  className = "",
}) {
  const errorMessage =
    message ||
    (typeof error === "string" ? error : error?.message) ||
    "An error occurred while loading this section. Please try again or contact support if the issue persists.";

  return (
    <div
      className={`glass-panel ${className}`}
      style={{
        padding: "2.5rem 1.5rem",
        borderRadius: "var(--radius-lg, 14px)",
        background: "#fff1f2",
        border: "1px solid #fecdd3",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        ...style,
      }}
    >
      <div
        style={{
          width: "56px",
          height: "56px",
          borderRadius: "50%",
          background: "#ffe4e6",
          color: "#e11d48",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "1rem",
        }}
      >
        <AlertCircle size={28} />
      </div>
      <h3 style={{ margin: "0 0 0.5rem", fontSize: "1.125rem", color: "#9f1239", fontWeight: 700 }}>
        {title}
      </h3>
      <p
        style={{
          margin: "0 0 1.5rem",
          fontSize: "0.875rem",
          maxWidth: "460px",
          color: "#be123c",
          lineHeight: 1.5,
        }}
      >
        {errorMessage}
      </p>
      {(onRetry || action) && (
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          {onRetry && (
            <button
              onClick={onRetry}
              className="btn btn-primary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                background: "#e11d48",
                borderColor: "#e11d48",
              }}
            >
              <RefreshCw size={15} />
              {retryText}
            </button>
          )}
          {action && <div>{action}</div>}
        </div>
      )}
    </div>
  );
}

