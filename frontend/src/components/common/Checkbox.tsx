import { ChangeEventHandler } from "react";

interface CheckboxProps {
  label?: string;
  checked?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  disabled?: boolean;
  id?: string;
}

export default function Checkbox({ label, checked, onChange, disabled = false, id }: CheckboxProps) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
  return (
    <label htmlFor={inputId} className={`ns-check-label ${disabled ? "is-disabled" : ""}`}>
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="ns-check-input"
      />
      {label && <span>{label}</span>}
    </label>
  );
}
