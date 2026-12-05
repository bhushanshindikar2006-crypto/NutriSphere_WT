import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

export interface SidebarLink {
  path: string;
  label?: string;
  name?: string;
  icon?: ReactNode;
}

export default function Sidebar({ links = [] }: { links?: SidebarLink[] }) {
  const location = useLocation();

  return (
    <aside className="ns-sidebar">
      <ul className="ns-nav-list">
        {links.map((link) => {
          const isActive = location.pathname === link.path;
          return (
            <li key={link.path}>
              <Link to={link.path} className={`ns-nav-link ${isActive ? "is-active" : ""}`}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.75rem" }}>
                  {link.icon}
                  <span>{link.label || link.name}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
