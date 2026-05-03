import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './FirebaseProvider';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requireAdmin = false }) => {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-primary flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (!profile) {
    // This handles the case where auth is ready but profile hasn't been created yet
    return <Navigate to="/auth" replace />;
  }

  const isAdmin = profile?.isAdmin || profile?.email === 'ssanjay67372@gmail.com';

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  if (profile.verificationStatus === 'pending' && location.pathname !== '/verification-pending' && !isAdmin) {
    return <Navigate to="/verification-pending" replace />;
  }

  if (profile.verificationStatus === 'rejected' && location.pathname !== '/verification-pending' && !isAdmin) {
    return <Navigate to="/verification-pending" replace />;
  }

  return <>{children}</>;
};
