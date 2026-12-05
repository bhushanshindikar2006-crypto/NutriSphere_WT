import { InputHTMLAttributes, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordInputProps extends InputHTMLAttributes<HTMLInputElement> {
  className?: string;
}

export default function PasswordInput({ className = "form-input", ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="ns-pw-wrap">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`${className} ns-pw-input`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
        className="ns-pw-toggle"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
