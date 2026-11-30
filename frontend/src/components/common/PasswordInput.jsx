import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Password field with a show/hide toggle button.
 * Accepts the same props as a regular <input>.
 */
export default function PasswordInput({ className = "form-input", style, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <div style={{ position: "relative" }}>
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={className}
        style={{ ...style, width: "100%", paddingRight: "2.75rem", boxSizing: "border-box" }}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
        style={{
          position: "absolute",
          top: "50%",
          right: "0.5rem",
          transform: "translateY(-50%)",
          background: "transparent",
          border: "none",
          padding: "0.35rem",
          cursor: "pointer",
          color: "#64748b",
          display: "flex",
          alignItems: "center",
        }}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
