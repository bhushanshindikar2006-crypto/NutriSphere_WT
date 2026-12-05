import { Loader2 } from "lucide-react";

interface LoadingProps {
  message?: string;
  fullScreen?: boolean;
}

export default function Loading({ message = "Loading...", fullScreen = false }: LoadingProps) {
  const content = (
    <div className="ns-loading-box" role="status" aria-live="polite">
      <Loader2 size={32} className="animate-spin" color="var(--ns-primary)" />
      <span className="text-muted" style={{ fontSize: "0.875rem", fontWeight: 500 }}>{message}</span>
    </div>
  );

  if (fullScreen) {
    return <div className="ns-loading-fullscreen">{content}</div>;
  }
  return content;
}
