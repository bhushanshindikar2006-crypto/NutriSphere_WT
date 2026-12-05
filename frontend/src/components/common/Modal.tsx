import { ReactNode, useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  maxWidth?: string;
}

export default function Modal({ isOpen, onClose, title, children, maxWidth = "540px" }: ModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="ns-modal-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="ns-modal" style={{ maxWidth }} onClick={(e) => e.stopPropagation()}>
        <div className="ns-modal-header">
          {title && <h3 style={{ fontSize: "1.2rem", margin: 0 }}>{title}</h3>}
          <button type="button" onClick={onClose} className="ns-modal-close" aria-label="Close modal">
            <X size={20} />
          </button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
}
