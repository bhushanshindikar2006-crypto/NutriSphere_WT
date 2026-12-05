import { ReactNode, useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import { UserRole } from "../../types";

interface RoleGuardProps {
  roles?: UserRole[];
  children: ReactNode;
  fallback?: ReactNode;
}

export default function RoleGuard({ roles = [], children, fallback = null }: RoleGuardProps) {
  const { user } = useContext<any>(AuthContext);
  if (!user || (roles.length > 0 && !roles.includes(user.role))) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}
