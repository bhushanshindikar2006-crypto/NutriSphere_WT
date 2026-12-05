import { ChangeEventHandler, CSSProperties } from "react";

type SelectOption = string | { value: string | number; label: string };

interface FormFieldProps {
  label?: string;
  name?: string;
  value?: string | number | null;
  onChange?: ChangeEventHandler<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;
  type?: string;
  placeholder?: string;
  guidance?: string;
  required?: boolean;
  error?: string;
  options?: SelectOption[];
  disabled?: boolean;
  rows?: number;
  className?: string;
  style?: CSSProperties;
}

export default function FormField({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder,
  guidance,
  required = false,
  error,
  options = [],
  disabled = false,
  rows = 3,
  className = "",
  style,
}: FormFieldProps) {
  const inputClasses = `form-input ${error ? "ns-field-error-border" : ""}`;

  const renderInput = () => {
    if (type === "select") {
      return (
        <select name={name} value={value ?? ""} onChange={onChange} disabled={disabled} className={inputClasses}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt, idx) => {
            const val = typeof opt === "object" ? opt.value : opt;
            const lbl = typeof opt === "object" ? opt.label : opt;
            return <option key={idx} value={val}>{lbl}</option>;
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
          className={inputClasses}
          style={{ resize: "vertical" }}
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
        className={inputClasses}
      />
    );
  };

  return (
    <div className={`ns-field-group ${className}`} style={style}>
      {label && (
        <label className="ns-field-label">
          <span>{label}</span>
          {required && <span className="ns-field-required">*</span>}
        </label>
      )}
      {renderInput()}
      {guidance && !error && <span className="ns-field-hint">{guidance}</span>}
      {error && <span className="ns-field-error">{error}</span>}
    </div>
  );
}
