import { ReactNode } from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  icon?: ReactNode;
  iconColor?: string;
  iconBg?: string;
  trend?: string;
  trendPositive?: boolean;
}

export default function StatCard({
  title,
  value,
  subtext,
  icon,
  iconColor,
  iconBg,
  trend,
  trendPositive = true,
}: StatCardProps) {
  return (
    <div className="ns-card">
      <div className="ns-stat-head">
        <div>
          <p className="text-muted" style={{ fontSize: "0.85rem", marginBottom: "0.25rem" }}>{title}</p>
          <h3 className="ns-stat-value">{value}</h3>
        </div>
        {icon && (
          <div className="ns-stat-icon" style={{ color: iconColor, background: iconBg }}>
            {icon}
          </div>
        )}
      </div>
      {(subtext || trend) && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.78rem" }}>
          {trend && (
            <span style={{ color: trendPositive ? "var(--ns-success)" : "var(--ns-danger)", fontWeight: 700 }}>
              {trend}
            </span>
          )}
          {subtext && <span className="text-muted">{subtext}</span>}
        </div>
      )}
    </div>
  );
}
