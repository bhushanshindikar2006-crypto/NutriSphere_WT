import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

interface SearchableSelectProps {
  label?: string;
  value?: string;
  onChange: (value: string) => void;
  options?: string[];
  placeholder?: string;
  required?: boolean;
}

export default function SearchableSelect({
  label,
  value,
  onChange,
  options = [],
  placeholder = "Select or search...",
  required = false,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value || "");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchTerm(value || "");
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = options.filter((opt) =>
    opt.toLowerCase().includes((searchTerm || "").toLowerCase().trim())
  );

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      {label && <label className="form-label">{label}</label>}
      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <input
          type="text"
          className="form-input ns-pw-input"
          required={required}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => setIsOpen((o) => !o)}
          className="ns-pw-toggle"
          aria-label="Toggle options"
          tabIndex={-1}
        >
          <ChevronDown size={16} style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }} />
        </button>
      </div>

      {isOpen && (
        <div className="ns-select-dropdown" role="listbox">
          {filtered.length === 0 ? (
            <div style={{ padding: "0.75rem 1rem", fontSize: "0.82rem", color: "var(--ns-text-muted)", fontStyle: "italic" }}>
              No exact match. Your custom entry will be used.
            </div>
          ) : (
            filtered.map((opt) => {
              const isSelected = opt.toLowerCase() === (searchTerm || "").toLowerCase().trim();
              return (
                <div
                  key={opt}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSearchTerm(opt);
                    onChange(opt);
                    setIsOpen(false);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  className={`ns-select-option ${isSelected ? "is-selected" : ""}`}
                >
                  <span>{opt}</span>
                  {isSelected && <Check size={14} />}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
