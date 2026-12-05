import { CSSProperties, ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  variant?: string;
  style?: CSSProperties;
  className?: string;
}

const VARIANT_MAP: Record<string, string> = {
  success: "ns-chip-success",
  APPROVED: "ns-chip-success",
  DELIVERED: "ns-chip-success",
  warning: "ns-chip-warning",
  PENDING: "ns-chip-warning",
  PENDING_APPROVAL: "ns-chip-warning",
  PREPARING: "ns-chip-warning",
  danger: "ns-chip-danger",
  REJECTED: "ns-chip-danger",
  CANCELLED: "ns-chip-danger",
  neutral: "ns-chip-neutral",
  DRAFT: "ns-chip-neutral",
};

export default function Badge({ children, variant = "primary", style, className = "" }: BadgeProps) {
  const chipClass = VARIANT_MAP[variant] || "ns-chip-info";
  return (
    <span className={`ns-chip ${chipClass} ${className}`} style={style}>
      {children}
    </span>
  );
}
