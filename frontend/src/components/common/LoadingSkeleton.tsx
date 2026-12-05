import { CSSProperties } from "react";

interface LoadingSkeletonProps {
  variant?: "card" | "table" | "form" | "text" | "profile";
  count?: number;
  lines?: number;
  height?: string;
  style?: CSSProperties;
  className?: string;
}

export default function LoadingSkeleton({
  variant = "card",
  count = 1,
  lines = 3,
  height,
  style,
  className = "",
}: LoadingSkeletonProps) {
  const renderSingle = (key: number) => {
    switch (variant) {
      case "text":
        return (
          <div key={key} style={{ display: "flex", flexDirection: "column", gap: "0.5rem", ...style }}>
            {Array.from({ length: lines }).map((_, idx) => (
              <div key={idx} className="ns-skeleton-pulse" style={{ height: height || "1rem", width: idx === lines - 1 ? "60%" : "100%" }} />
            ))}
          </div>
        );
      case "form":
        return (
          <div key={key} className="ns-skeleton-card" style={style}>
            {Array.from({ length: lines || 4 }).map((_, idx) => (
              <div key={idx} style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                <div className="ns-skeleton-pulse" style={{ width: "30%", height: "0.85rem" }} />
                <div className="ns-skeleton-pulse" style={{ width: "100%", height: "2.4rem" }} />
              </div>
            ))}
          </div>
        );
      case "table":
        return (
          <div key={key} className="ns-table-wrap" style={style}>
            {Array.from({ length: lines || 5 }).map((_, idx) => (
              <div key={idx} className="ns-skeleton-row">
                <div className="ns-skeleton-pulse" style={{ width: "25%", height: "1rem" }} />
                <div className="ns-skeleton-pulse" style={{ width: "25%", height: "1rem" }} />
                <div className="ns-skeleton-pulse" style={{ width: "25%", height: "1rem" }} />
                <div className="ns-skeleton-pulse" style={{ width: "25%", height: "1rem" }} />
              </div>
            ))}
          </div>
        );
      case "profile":
        return (
          <div key={key} className="ns-skeleton-card" style={style}>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <div className="ns-skeleton-pulse" style={{ width: "60px", height: "60px", borderRadius: "50%" }} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <div className="ns-skeleton-pulse" style={{ width: "40%", height: "1.2rem" }} />
                <div className="ns-skeleton-pulse" style={{ width: "25%", height: "0.85rem" }} />
              </div>
            </div>
            <div className="ns-skeleton-pulse" style={{ width: "100%", height: "1rem" }} />
          </div>
        );
      case "card":
      default:
        return (
          <div key={key} className="ns-skeleton-card" style={style}>
            <div className="ns-skeleton-pulse" style={{ width: "55%", height: "1.15rem" }} />
            <div className="ns-skeleton-pulse" style={{ width: "100%", height: "0.85rem" }} />
            <div className="ns-skeleton-pulse" style={{ width: "80%", height: "0.85rem" }} />
          </div>
        );
    }
  };

  return (
    <div className={className} style={{ display: "flex", flexDirection: "column", gap: "1rem" }} aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => renderSingle(idx))}
    </div>
  );
}
