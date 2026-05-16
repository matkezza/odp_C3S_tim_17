import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/auth/useAuthHook";
import { Layout } from "../layout/Layout";
import { Spinner } from "../ui/UI";

type ProtectedRouteProps = {
  children: React.ReactNode;
  requiredRole: "user" | "admin";
};

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole,
}) => {
  const { isAuthenticated, user, isLoading, logout } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080808]">
        <Spinner size={24} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const hasPermission =
    user?.role === requiredRole ||
    (requiredRole === "user" && user?.role === "admin");

  if (!hasPermission) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080808]">
        <div className="max-w-sm rounded-2xl border border-red-500/20 bg-red-500/10 p-10 text-center">
          <p className="mb-4 text-sm text-red-400">
            You don't have permission to access this page.
          </p>

          <button
            type="button"
            onClick={logout}
            className="text-xs text-white/40 underline transition-colors hover:text-white/60"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return <Layout>{children}</Layout>;
};