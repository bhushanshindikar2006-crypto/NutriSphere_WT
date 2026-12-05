import { TextareaHTMLAttributes } from "react";

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export default function TextArea({ label, error, rows = 3, ...props }: TextAreaProps) {
  return (
    <div className="ns-field-group">
      {label && <label className="ns-field-label">{label}</label>}
      <textarea className={`form-input ${error ? "ns-field-error-border" : ""}`} rows={rows} {...props} />
      {error && <span className="ns-field-error">{error}</span>}
    </div>
  );
}
