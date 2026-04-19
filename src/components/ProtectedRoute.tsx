import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading } = useAuth();

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
      <div className="w-8 h-8 border-4 border-brand-accent border-t-transparent rounded-full animate-spin"></div>
      <p className="text-brand-muted font-bold uppercase tracking-widest text-[10px]">Verifying Permissions...</p>
    </div>
  );
  
  if (!user || !isAdmin) return <Navigate to="/admin/login" />;

  return <>{children}</>;
}
