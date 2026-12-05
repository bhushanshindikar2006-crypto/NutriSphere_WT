import { CSSProperties, FormEvent } from "react";
import { Search } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  onSubmit?: (value: string) => void;
  style?: CSSProperties;
}

export default function SearchBar({ value, onChange, placeholder = "Search...", onSubmit, style }: SearchBarProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (onSubmit) onSubmit(value);
  };

  return (
    <form onSubmit={handleSubmit} className="ns-search-wrap" style={style}>
      <Search size={18} className="ns-search-icon" aria-hidden="true" />
      <input
        type="text"
        className="form-input ns-search-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </form>
  );
}
