import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router";
import * as api from "./api";
import type { Credentials, PublicUser, RegisterInput, User } from "./types";

const TOKEN_KEY = "buddyscript.token";

// "Remember me" decides whether the session survives a browser restart:
// localStorage persists it, sessionStorage clears it when the tab closes.
function readToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
}

function writeToken(token: string, remember: boolean) {
  clearToken();
  (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

interface AuthContextValue {
  user: User | null;
  publicUser: PublicUser | null;
  ready: boolean;
  login: (creds: Credentials, remember: boolean) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  // Restore the session from a stored token once, on first load.
  useEffect(() => {
    const token = readToken();
    if (!token) {
      setReady(true);
      return;
    }
    api
      .userFromToken(token)
      .then((restored) => {
        if (!restored) clearToken();
        setUser(restored);
      })
      .finally(() => setReady(true));
  }, []);

  const login = useCallback(async (creds: Credentials, remember: boolean) => {
    const { user: u, token } = await api.login(creds);
    writeToken(token, remember);
    api.setAuthToken(token);
    setUser(u);
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const { user: u, token } = await api.register(input);
    writeToken(token, true);
    api.setAuthToken(token);
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    // Best-effort: revoke the token server-side, but don't block signing
    // out locally if the request fails (e.g. the token already expired).
    api.logout().catch(() => {});
    clearToken();
    api.setAuthToken(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      publicUser: user ? api.toPublicUser(user) : null,
      ready,
      login,
      register,
      logout,
    }),
    [user, ready, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

/** Redirects to /login when there is no authenticated user. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && !user) navigate("/login", { replace: true });
  }, [ready, user, navigate]);

  if (!ready || !user) return null;
  return <>{children}</>;
}
