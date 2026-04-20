import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import * as auth from '@/lib/auth';
import { User } from '@/types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load current user on mount
    auth.getCurrentUser().then((u) => {
      setUser(u);
      setLoading(false);
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          const u = await auth.getCurrentUser();
          setUser(u);
        } else {
          setUser(null);
        }
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (name: string, password: string) => {
    setLoading(true);
    try {
      const u = await auth.signIn(name, password);
      setUser(u);
    } finally {
      setLoading(false);
    }
  }, []);

  const signUp = useCallback(
    async (name: string, password: string, role: 'customer' | 'chef') => {
      setLoading(true);
      try {
        const u = await auth.signUp(name, password, role);
        setUser(u);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    setLoading(true);
    try {
      await auth.signOut();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  return { user, loading, signIn, signUp, signOut };
}
