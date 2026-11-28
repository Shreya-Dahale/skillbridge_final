import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types';

interface ProtectedRouteProps {
  allowedRole?: UserRole;
  allowedRoles?: UserRole[];
  children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRole,
  allowedRoles,
  children,
}) => {
  const { role, switchRole } = useAuth();
  const targetRole = allowedRole || (allowedRoles ? allowedRoles[0] : undefined);

  useEffect(() => {
    if (targetRole && role !== targetRole) {
      switchRole(targetRole);
    }
  }, [targetRole, role, switchRole]);

  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
