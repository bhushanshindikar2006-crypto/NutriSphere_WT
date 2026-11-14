export default function FormField({
  label,
  required = false,
  helperText,
  hint,
  error,
  children,
  // Self-contained convenience props if not passing children:
  type = "text",
  name,
  value,
  onChange,
  placeholder,
  disabled = false,
  options = [],
  rows = 3,
  className = "",
  style = {},
}) {
  const guidance = hint || helperText;

  const renderInput = () => {
    if (children) return children;

    if (type === "select") {
      return (
        <select
          name={name}
          value={value ?? ""}
          onChange={onChange}
          disabled={disabled}
          className="input-field"
          style={{
            width: "100%",
            padding: "0.75rem 1rem",
            borderRadius: "10px",
            border: error ? "1px solid #ef4444" : "1px solid #cbd5e1",
            background: disabled ? "#f8fafc" : "#ffffff",
            fontSize: "0.92rem",
            color: "#0f172a",
          }}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt, idx) => {
            const val = typeof opt === "object" ? opt.value : opt;
            const lbl = typeof opt === "object" ? opt.label : opt;
            return (
              <option key={idx} value={val}>
                {lbl}
              </option>
            );
          })}
        </select>
      );
    }

    if (type === "textarea") {
      return (
        <textarea
          name={name}
          value={value ?? ""}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          rows={rows}
          className="input-field"
          style={{
            width: "100%",
            padding: "0.75rem 1rem",
            borderRadius: "10px",
            border: error ? "1px solid #ef4444" : "1px solid #cbd5e1",
            background: disabled ? "#f8fafc" : "#ffffff",
            fontSize: "0.92rem",
            color: "#0f172a",
            resize: "vertical",
          }}
        />
      );
    }

    return (
      <input
        type={type}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        className="input-field"
        style={{
          width: "100%",
          padding: "0.75rem 1rem",
          borderRadius: "10px",
          border: error ? "1px solid #ef4444" : "1px solid #cbd5e1",
          background: disabled ? "#f8fafc" : "#ffffff",
          fontSize: "0.92rem",
          color: "#0f172a",
        }}
      />
    );
  };

  return (
    <div
      className={`form-field-group ${className}`}
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        marginBottom: "1.25rem",
        ...style,
      }}
    >
      {label && (
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.25rem",
            fontSize: "0.875rem",
            fontWeight: 600,
            color: "#334155",
            marginBottom: "0.4rem",
          }}
        >
          <span>{label}</span>
          {required && <span style={{ color: "#ef4444", fontWeight: 700 }}>*</span>}
        </label>
      )}

      {renderInput()}

      {guidance && !error && (
        <span
          className="form-hint"
          style={{
            fontSize: "0.78rem",
            color: "#64748b",
            marginTop: "0.35rem",
            lineHeight: 1.4,
          }}
        >
          {guidance}
        </span>
      )}

      {error && (
        <span
          className="form-error"
          style={{
            fontSize: "0.78rem",
            color: "#ef4444",
            marginTop: "0.35rem",
            fontWeight: 500,
          }}
        >
          {error}
        </span>
      )}
    </div>
  );
}

