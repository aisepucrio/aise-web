"use client";

/**
 * Authentication context provider
 * Manages user session state for the whole app (public site and editor)
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from "react";
import { usePathname, useRouter } from "next/navigation";

// DEV MODE
const DEV_MODE = process.env.NEXT_PUBLIC_DEV_MODE === "true";

interface User {
  email: string;
  role: "user" | "admin";
  /** Nome do perfil no time, se já preenchido. */
  name?: string;
  /** Foto do perfil no time; se não tiver, a da conta Google. */
  picture?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (idToken: string) => Promise<boolean>;
  logout: () => Promise<void>;
  loading: boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch current session user (cookie is sent automatically)
  const refreshUser = useCallback(async () => {
    // DEV MODE
    if (DEV_MODE) {
      setUser({ email: "debug@localhost", role: "admin" });
      return;
    }

    try {
      const res = await fetch("/api/editor/auth/me", { credentials: "include" });

      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        return;
      }

      setUser(null);
    } catch (error) {
      console.error("Session check failed:", error);
      setUser(null);
    }
  }, []);

  // Check session on mount
  useEffect(() => {
    (async () => {
      await refreshUser();
      setLoading(false);
    })();
  }, [refreshUser]);

  // Verify token server-side (sets HttpOnly cookie), then load user from /me
  const login = async (idToken: string): Promise<boolean> => {
    // DEV MODE
    if (DEV_MODE) {
      setUser({ email: "debug@localhost", role: "admin" });
      return true;
    }

    try {
      const res = await fetch("/api/editor/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        credentials: "include",
      });

      if (!res.ok) return false;

      await refreshUser();
      return true;
    } catch (error) {
      console.error("Login failed:", error);
      return false;
    }
  };

  // Clear server-side session cookie and reset local state
  const logout = async () => {
    try {
      await fetch("/api/editor/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === "admin",
        login,
        logout,
        loading,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

/**
 * UI guards
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Guarda a página pedida, pra voltar a ela depois do login.
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, isAuthenticated, router, pathname]);

  if (loading) return null;
  if (!isAuthenticated) return null;

  return <>{children}</>;
}

/**
 * UI guards
 */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin, loading } = useAuth();

  if (loading) return null;
  if (!isAdmin) return null;

  return <>{children}</>;
}
