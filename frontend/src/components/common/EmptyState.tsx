import { CSSProperties, ReactNode } from "react";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  icon?: ReactNode;
  title?: string;
  message?: string;
  description?: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  style?: CSSProperties;
  className?: string;
}

export default function EmptyState({
  icon,
  title = "No Data Available",
  message,
  description,
  action,
  secondaryAction,
  style,
  className = "",
}: EmptyStateProps) {
  const displayText = description || message || "There is currently no information to display.";
  return (
    <div className={`ns-empty-state ${className}`} style={style}>
      <div className="ns-empty-icon">{icon || <Inbox size={28} />}</div>
      <h3 className="ns-empty-title">{title}</h3>
      <p className="ns-empty-desc">{displayText}</p>
      {(action || secondaryAction) && (
        <div className="ns-empty-actions">
          {action && <div>{action}</div>}
          {secondaryAction && <div>{secondaryAction}</div>}
        </div>
      )}
    </div>
  );
}
