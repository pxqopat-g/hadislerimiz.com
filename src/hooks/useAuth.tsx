import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { ApiUser } from '../types/api';
import { getCurrentUser, signOut as authSignOut } from '../services/authService';
import { syncReadingPreferencesFromUser } from '../services/readingResumeService';

interface AuthContextValue {
  user: ApiUser | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<ApiUser | null>;
  setUser: (user: ApiUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const current = await getCurrentUser();
    if (current) {
      syncReadingPreferencesFromUser(current);
    }
    setUser(current);
    setLoading(false);
    return current;
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const signOut = useCallback(async () => {
    try {
      await authSignOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, signOut, refreshUser, setUser }),
    [user, loading, signOut, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth yalnızca AuthProvider içinde kullanılabilir');
  }
  return context;
}
