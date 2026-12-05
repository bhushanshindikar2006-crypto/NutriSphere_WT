import { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export default function Input({ label, error, helperText, ...props }: InputProps) {
  return (
    <div className="ns-field-group">
      {label && <label className="ns-field-label">{label}</label>}
      <input className={`form-input ${error ? "ns-field-error-border" : ""}`} {...props} />
      {error && <span className="ns-field-error">{error}</span>}
      {helperText && !error && <span className="ns-field-hint">{helperText}</span>}
    </div>
  );
}
