import { AlertCircle } from "lucide-react";

export default function ErrorMessage({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div className="ns-inline-error" role="alert">
      <AlertCircle size={18} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
