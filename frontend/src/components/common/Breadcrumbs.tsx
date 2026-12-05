import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  path?: string;
}

export default function Breadcrumbs({ items = [] }: { items?: BreadcrumbItem[] }) {
  if (items.length === 0) return null;
  return (
    <nav className="ns-breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, idx) => (
        <span key={idx} style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
          {idx > 0 && <ChevronRight size={14} aria-hidden="true" />}
          {item.path ? (
            <Link to={item.path}>{item.label}</Link>
          ) : (
            <span style={{ color: "var(--ns-text)", fontWeight: 600 }}>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
