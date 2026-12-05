import { CSSProperties, ReactNode } from "react";
import { CheckCircle2, Clock, XCircle, ShieldCheck } from "lucide-react";

interface StatusBadgeProps {
  status?: string;
  children?: ReactNode;
  variant?: "success" | "warning" | "danger" | "info" | "neutral";
  size?: "sm" | "md";
  showIcon?: boolean;
  style?: CSSProperties;
}

export default function StatusBadge({
  status,
  children,
  variant,
  size = "md",
  showIcon = true,
  style,
}: StatusBadgeProps) {
  const rawStatus = (status || (typeof children === "string" ? children : "") || "").toUpperCase();
  const iconSize = size === "sm" ? 12 : 14;

  const resolveConfig = () => {
    if (variant === "success" || ["APPROVED", "VERIFIED", "DELIVERED", "ACTIVE", "COMPLETED", "NORMAL", "HEALTHY", "PASS"].includes(rawStatus)) {
      return { cls: "ns-chip-success", icon: <CheckCircle2 size={iconSize} aria-hidden="true" />, label: rawStatus || "Approved" };
    }
    if (variant === "warning" || ["SUBMITTED", "PENDING", "PENDING_REVIEW", "PENDING_APPROVAL", "PREPARING", "IN_PROGRESS", "NEEDS_REVIEW", "WARN"].includes(rawStatus)) {
      return {
        cls: "ns-chip-warning",
        icon: <Clock size={iconSize} aria-hidden="true" />,
        label: rawStatus === "SUBMITTED" || rawStatus === "PENDING_REVIEW" ? "Pending Review" : (rawStatus || "Pending"),
      };
    }
    if (variant === "danger" || ["REJECTED", "CANCELLED", "DECLINED", "FAILED", "HIGH", "CRITICAL", "ALLERGY", "FAIL"].includes(rawStatus)) {
      return { cls: "ns-chip-danger", icon: <XCircle size={iconSize} aria-hidden="true" />, label: rawStatus || "Rejected" };
    }
    if (variant === "info" || ["AI", "AI_GENERATED", "CLINICAL", "CUSTOM", "LOW", "RULE_BASED"].includes(rawStatus)) {
      return { cls: "ns-chip-info", icon: <ShieldCheck size={iconSize} aria-hidden="true" />, label: rawStatus || "Info" };
    }
    return { cls: "ns-chip-neutral", icon: <Clock size={iconSize} aria-hidden="true" />, label: rawStatus || "Draft" };
  };

  const cfg = resolveConfig();
  return (
    <span className={`ns-chip ${cfg.cls}`} style={style}>
      {showIcon && cfg.icon}
      <span>{children || cfg.label}</span>
    </span>
  );
}
