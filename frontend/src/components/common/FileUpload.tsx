import { useRef } from "react";
import { UploadCloud } from "lucide-react";

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  label?: string;
}

export default function FileUpload({ onFileSelect, accept, label = "Upload Document" }: FileUploadProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div
      className="ns-file-drop"
      role="button"
      tabIndex={0}
      onClick={() => fileRef.current?.click()}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileRef.current?.click(); } }}
    >
      <input
        ref={fileRef}
        type="file"
        accept={accept}
        onChange={(e) => e.target.files?.[0] && onFileSelect(e.target.files[0])}
        style={{ display: "none" }}
      />
      <UploadCloud size={36} color="var(--ns-primary)" style={{ margin: "0 auto 0.5rem" }} />
      <p style={{ margin: "0 0 0.25rem", fontWeight: 600, fontSize: "0.875rem" }}>{label}</p>
      <span className="text-muted" style={{ fontSize: "0.75rem" }}>Click or drag file here to attach</span>
    </div>
  );
}
