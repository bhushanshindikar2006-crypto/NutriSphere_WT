export default function LoadingSkeleton({
  variant = "card", // card, table, form, text, profile
  count = 1,
  lines = 3,
  height,
  style = {},
  className = "",
}) {
  const pulseStyle = {
    background: "linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)",
    backgroundSize: "200% 100%",
    animation: "skeleton-shimmer 1.5s infinite ease-in-out",
    borderRadius: "8px",
  };

  const renderSingle = (key) => {
    switch (variant) {
      case "text":
        return (
          <div key={key} style={{ display: "flex", flexDirection: "column", gap: "0.5rem", ...style }}>
            {Array.from({ length: lines }).map((_, idx) => (
              <div
                key={idx}
                style={{
                  ...pulseStyle,
                  height: height || "1rem",
                  width: idx === lines - 1 ? "60%" : "100%",
                }}
              />
            ))}
          </div>
        );

      case "form":
        return (
          <div
            key={key}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "1.25rem",
              background: "#ffffff",
              padding: "1.5rem",
              borderRadius: "14px",
              border: "1px solid #e2e8f0",
              ...style,
            }}
          >
            {Array.from({ length: lines || 4 }).map((_, idx) => (
              <div key={idx} style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                <div style={{ ...pulseStyle, width: "30%", height: "0.85rem" }} />
                <div style={{ ...pulseStyle, width: "100%", height: "2.5rem" }} />
              </div>
            ))}
          </div>
        );

      case "table":
        return (
          <div
            key={key}
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              ...style,
            }}
          >
            <div style={{ padding: "1rem", borderBottom: "1px solid #f1f5f9", display: "flex", gap: "1rem" }}>
              <div style={{ ...pulseStyle, width: "25%", height: "1.25rem" }} />
              <div style={{ ...pulseStyle, width: "25%", height: "1.25rem" }} />
              <div style={{ ...pulseStyle, width: "25%", height: "1.25rem" }} />
              <div style={{ ...pulseStyle, width: "25%", height: "1.25rem" }} />
            </div>
            {Array.from({ length: lines || 5 }).map((_, idx) => (
              <div
                key={idx}
                style={{
                  padding: "1rem",
                  borderBottom: idx === lines - 1 ? "none" : "1px solid #f8fafc",
                  display: "flex",
                  gap: "1rem",
                }}
              >
                <div style={{ ...pulseStyle, width: "25%", height: "1rem" }} />
                <div style={{ ...pulseStyle, width: "25%", height: "1rem" }} />
                <div style={{ ...pulseStyle, width: "25%", height: "1rem" }} />
                <div style={{ ...pulseStyle, width: "25%", height: "1rem" }} />
              </div>
            ))}
          </div>
        );

      case "profile":
        return (
          <div
            key={key}
            style={{
              background: "#ffffff",
              padding: "2rem",
              borderRadius: "16px",
              border: "1px solid #e2e8f0",
              display: "flex",
              flexDirection: "column",
              gap: "1.5rem",
              ...style,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <div style={{ ...pulseStyle, width: "64px", height: "64px", borderRadius: "50%" }} />
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", flex: 1 }}>
                <div style={{ ...pulseStyle, width: "40%", height: "1.25rem" }} />
                <div style={{ ...pulseStyle, width: "25%", height: "0.85rem" }} />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div style={{ ...pulseStyle, width: "100%", height: "1rem" }} />
              <div style={{ ...pulseStyle, width: "90%", height: "1rem" }} />
              <div style={{ ...pulseStyle, width: "70%", height: "1rem" }} />
            </div>
          </div>
        );

      case "card":
      default:
        return (
          <div
            key={key}
            style={{
              background: "#ffffff",
              padding: "1.5rem",
              borderRadius: "14px",
              border: "1px solid #e2e8f0",
              display: "flex",
              flexDirection: "column",
              gap: "0.85rem",
              ...style,
            }}
          >
            <div style={{ ...pulseStyle, width: "40%", height: "1.25rem" }} />
            <div style={{ ...pulseStyle, width: "70%", height: "0.85rem" }} />
            <div style={{ ...pulseStyle, width: "100%", height: height || "6rem" }} />
          </div>
        );
    }
  };

  return (
    <>
      <style>{`
        @keyframes skeleton-shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
      <div className={`skeleton-container ${className}`} style={{ display: "grid", gap: "1rem" }}>
        {Array.from({ length: count }).map((_, idx) => renderSingle(idx))}
      </div>
    </>
  );
}

