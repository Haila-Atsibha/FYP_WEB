"use client";

import { useContext, useEffect } from "react";
import { AuthContext } from "../context/AuthContext";
import { useRouter } from "next/navigation";

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useContext(AuthContext);
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/auth/login");
      } else if (roles && !roles.includes(user.role)) {
        router.push("/");
      }
    }
  }, [user, loading, roles, router]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background gap-3">
        <div className="w-9 h-9 rounded-full border-2 border-border border-t-secondary animate-spin" />
        <p className="text-xs font-medium text-text-muted">Loading workspace…</p>
      </div>
    );
  }

  if (!user) return null;
  if (roles && !roles.includes(user.role)) return null;

  return children;
}
