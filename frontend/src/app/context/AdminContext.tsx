// frontend/src/app/context/AdminContext.tsx
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

interface AdminContextValue {
  isAdmin: boolean;
  refreshSession: () => Promise<void>;
  clearAdminSession: () => void;
}

const AdminContext = createContext<AdminContextValue | undefined>(undefined);

async function fetchAdminSession(signal?: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch("/api/admin/session", {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
      signal,
    });

    if (!response.ok) {
      return false;
    }

    const data: { isAdmin?: boolean } = await response.json();
    return Boolean(data.isAdmin);
  } catch {
    return false;
  }
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const pathname = usePathname();
  const hasCheckedRef = useRef(false);
  const wasOnDashboardRef = useRef(false);

  const refreshSession = useCallback(async () => {
    const authenticated = await fetchAdminSession();
    hasCheckedRef.current = true;
    setIsAdmin(authenticated);
  }, []);

  const clearAdminSession = useCallback(() => {
    setIsAdmin(false);
  }, []);

  useEffect(() => {
    if (pathname?.startsWith("/dashboard")) {
      wasOnDashboardRef.current = true;
      return;
    }

    if (hasCheckedRef.current && !wasOnDashboardRef.current) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    fetchAdminSession(controller.signal).then((authenticated) => {
      if (!active) return;
      hasCheckedRef.current = true;
      wasOnDashboardRef.current = false;
      setIsAdmin(authenticated);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [pathname]);

  return (
    <AdminContext.Provider
      value={{ isAdmin, refreshSession, clearAdminSession }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin(): AdminContextValue {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}