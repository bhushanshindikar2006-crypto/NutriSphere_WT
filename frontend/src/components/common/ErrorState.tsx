import { CSSProperties, ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  message?: string;
  error?: string | { message?: string } | null;
  onRetry?: () => void;
  retryText?: string;
  action?: ReactNode;
  style?: CSSProperties;
  className?: string;
}

export default function ErrorState({
  title = "Something Went Wrong",
  message,
  error,
  onRetry,
  retryText = "Try Again",
  action,
  style,
  className = "",
}: ErrorStateProps) {
  const errorMessage =
    message ||
    (typeof error === "string" ? error : error?.message) ||
    "An error occurred while loading this section. Please try again.";

  return (
    <div className={`ns-error-state ${className}`} role="alert" style={style}>
      <div className="ns-error-icon">
        <AlertCircle size={26} aria-hidden="true" />
      </div>
      <h3 className="ns-error-title">{title}</h3>
      <p className="ns-error-desc">{errorMessage}</p>
      {(onRetry || action) && (
        <div className="ns-empty-actions">
          {onRetry && (
            <button type="button" onClick={onRetry} className="ns-btn ns-btn-danger ns-btn-md">
              <RefreshCw size={15} aria-hidden="true" />
              {retryText}
            </button>
          )}
          {action && <div>{action}</div>}
        </div>
      )}
    </div>
  );
}
