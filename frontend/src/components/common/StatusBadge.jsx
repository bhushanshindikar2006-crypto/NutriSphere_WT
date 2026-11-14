import { CheckCircle2, Clock, XCircle, ShieldCheck } from "lucide-react";

export default function StatusBadge({
  status,
  children,
  variant,
  size = "md",
  showIcon = true,
  style = {},
}) {
  const rawStatus = (status || (typeof children === "string" ? children : "") || "").toUpperCase();

  const getStatusConfig = () => {
    if (variant === "success" || ["APPROVED", "VERIFIED", "DELIVERED", "ACTIVE", "COMPLETED", "NORMAL", "HEALTHY"].includes(rawStatus)) {
      return {
        bg: "rgba(16, 185, 129, 0.12)",
        text: "#059669",
        border: "1px solid rgba(16, 185, 129, 0.3)",
        icon: <CheckCircle2 size={size === "sm" ? 12 : 14} />,
        label: rawStatus || "Approved",
      };
    }
    if (variant === "warning" || ["SUBMITTED", "PENDING", "PENDING_APPROVAL", "PREPARING", "IN_PROGRESS", "NEEDS_REVIEW"].includes(rawStatus)) {
      return {
        bg: "rgba(245, 158, 11, 0.12)",
        text: "#d97706",
        border: "1px solid rgba(245, 158, 11, 0.3)",
        icon: <Clock size={size === "sm" ? 12 : 14} />,
        label: rawStatus === "SUBMITTED" ? "Submitted (Awaiting Review)" : (rawStatus || "Pending"),
      };
    }
    if (variant === "danger" || ["REJECTED", "CANCELLED", "FAILED", "HIGH", "CRITICAL", "ALLERGY"].includes(rawStatus)) {
      return {
        bg: "rgba(239, 68, 68, 0.12)",
        text: "#dc2626",
        border: "1px solid rgba(239, 68, 68, 0.3)",
        icon: <XCircle size={size === "sm" ? 12 : 14} />,
        label: rawStatus || "Rejected",
      };
    }
    if (variant === "info" || ["AI_GENERATED", "CLINICAL", "CUSTOM", "LOW"].includes(rawStatus)) {
      return {
        bg: "rgba(2, 132, 199, 0.12)",
        text: "#0284c7",
        border: "1px solid rgba(2, 132, 199, 0.3)",
        icon: <ShieldCheck size={size === "sm" ? 12 : 14} />,
        label: rawStatus || "Info",
      };
    }
    // Default / Neutral / DRAFT
    return {
      bg: "rgba(100, 116, 139, 0.12)",
      text: "#475569",
      border: "1px solid rgba(100, 116, 139, 0.25)",
      icon: <Clock size={size === "sm" ? 12 : 14} />,
      label: rawStatus || "Draft",
    };
  };

  const config = getStatusConfig();
  const displayText = children || config.label;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: size === "sm" ? "0.25rem" : "0.35rem",
        padding: size === "sm" ? "0.2rem 0.5rem" : "0.3rem 0.75rem",
        borderRadius: "9999px",
        fontSize: size === "sm" ? "0.7rem" : "0.75rem",
        fontWeight: 700,
        letterSpacing: "0.02em",
        background: config.bg,
        color: config.text,
        border: config.border,
        textTransform: "capitalize",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {showIcon && config.icon}
      <span>{displayText}</span>
    </span>
  );
}
