import { InputHTMLAttributes } from "react";

interface DatePickerProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export default function DatePicker({ label, ...props }: DatePickerProps) {
  return (
    <div className="ns-field-group">
      {label && <label className="ns-field-label">{label}</label>}
      <input type="date" className="form-input" {...props} />
    </div>
  );
}
