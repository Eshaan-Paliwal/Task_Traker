import { createContext, useState, useEffect, ReactNode, useCallback } from "react";
import { User, login, register, logout, fetchCurrentUser } from "../lib/auth";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isDemoMode: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Determine if demo mode (no API URL configured)
  const isDemoMode = !import.meta.env.VITE_API_URL;

  // Initialize: fetch current user from token if present
  useEffect(() => {
    async function init() {
      if (isDemoMode) {
        // In demo mode, skip auth check
        setLoading(false);
        return;
      }

      try {
        const currentUser = await fetchCurrentUser();
        setUser(currentUser);
      } catch {
        // Token invalid or expired
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    init();
  }, [isDemoMode]);

  const handleLogin = useCallback(async (email: string, password: string) => {
    const { user: newUser } = await login(email, password);
    setUser(newUser);
    return newUser;
  }, []);

  const handleRegister = useCallback(async (name: string, email: string, password: string) => {
    const { user: newUser } = await register(name, email, password);
    setUser(newUser);
    return newUser;
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode,
        login: handleLogin,
        register: handleRegister,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
