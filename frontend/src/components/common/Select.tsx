import { SelectHTMLAttributes } from "react";

type OptionType = string | { value: string | number; label: string };

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options?: OptionType[];
  error?: string;
}

export default function Select({ label, options = [], error, ...props }: SelectProps) {
  return (
    <div className="ns-field-group">
      {label && <label className="ns-field-label">{label}</label>}
      <select className={`form-input ${error ? "ns-field-error-border" : ""}`} {...props}>
        {options.map((opt, i) => (
          <option key={i} value={typeof opt === "object" ? opt.value : opt}>
            {typeof opt === "object" ? opt.label : opt}
          </option>
        ))}
      </select>
      {error && <span className="ns-field-error">{error}</span>}
    </div>
  );
}
