import { CSSProperties, MouseEventHandler, ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: ReactNode;
  footer?: ReactNode;
  style?: CSSProperties;
  className?: string;
  onClick?: MouseEventHandler<HTMLDivElement>;
}

export default function Card({
  children,
  title,
  subtitle,
  action,
  icon,
  footer,
  style,
  className = "",
  onClick,
}: CardProps) {
  return (
    <div
      className={`ns-card-box ${onClick ? "ns-card-clickable" : ""} ${className}`}
      onClick={onClick}
      style={style}
    >
      {(title || action || icon) && (
        <div className="ns-card-header">
          <div className="ns-card-title-group">
            {icon && <div className="ns-card-icon">{icon}</div>}
            <div>
              {title && <h3 className="ns-card-title">{title}</h3>}
              {subtitle && <p className="ns-card-subtitle">{subtitle}</p>}
            </div>
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      <div>{children}</div>
      {footer && <div className="ns-card-footer">{footer}</div>}
    </div>
  );
}
