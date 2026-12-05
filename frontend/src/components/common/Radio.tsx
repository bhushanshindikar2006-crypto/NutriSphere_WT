import { ChangeEventHandler } from "react";

interface RadioProps {
  label?: string;
  name: string;
  value: string;
  checked?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  disabled?: boolean;
  id?: string;
}

export default function Radio({ label, name, value, checked, onChange, disabled = false, id }: RadioProps) {
  const inputId = id || `${name}-${value}`;
  return (
    <label htmlFor={inputId} className={`ns-check-label ${disabled ? "is-disabled" : ""}`}>
      <input
        id={inputId}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="ns-check-input"
      />
      {label && <span>{label}</span>}
    </label>
  );
}
