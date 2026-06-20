import { useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { isAdminUser } from '../services/authService';

export function useIsAdmin() {
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    setIsAdmin(isAdminUser(user));
    setLoading(false);
  }, [user, authLoading]);

  return { isAdmin, loading: loading || authLoading };
}
