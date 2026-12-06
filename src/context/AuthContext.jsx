import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadProfileAndUnread = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setProfile(null);
      setUnreadCount(0);
      return null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select(`
        *,
        building:buildings(id, name, code),
        floor:floors(id, name, floor_number),
        room:rooms(id, name, room_type),
        technician_profile:technician_profiles(*)
      `)
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Failed to load profile:', error.message);
      return null;
    }

    setProfile(data);

    if (data.is_active === false) {
      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
      setUnreadCount(0);
      throw new Error('Your account is inactive. Please contact the hostel office.');
    }

    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    setUnreadCount(count || 0);
    return data;
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (!supabase || !session?.user?.id) return;
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', session.user.id)
      .eq('is_read', false);
    setUnreadCount(count || 0);
  }, [session?.user?.id]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data: { session: current } }) => {
      if (!mounted) return;
      const persistLogin = localStorage.getItem('hostelfix_persist_login') === '1';
      const activeTabSession = sessionStorage.getItem('hostelfix_session_active') === '1';

      if (current && !persistLogin && !activeTabSession) {
        await supabase.auth.signOut();
        if (!mounted) return;
        setSession(null);
        setProfile(null);
        setUnreadCount(0);
        setLoading(false);
        return;
      }

      setSession(current);
      if (current?.user?.id) {
        try {
          await loadProfileAndUnread(current.user.id);
        } catch {
          setSession(null);
          setProfile(null);
        }
      }
      setLoading(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted || event === 'INITIAL_SESSION') return;
      setSession(nextSession);
      if (nextSession?.user?.id) {
        try {
          await loadProfileAndUnread(nextSession.user.id);
        } catch {
          setSession(null);
          setProfile(null);
        }
      } else {
        setProfile(null);
        setUnreadCount(0);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfileAndUnread]);

  const signIn = async (identifier, password, { rememberMe = false } = {}) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Supabase is not configured. Copy .env.example to .env and add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
      );
    }

    let loginEmail = identifier.trim();
    if (!loginEmail.includes('@')) {
      const { data: resolvedEmail, error: lookupError } = await supabase.rpc(
        'resolve_login_email',
        { p_identifier: loginEmail }
      );
      if (lookupError || !resolvedEmail) {
        throw new Error('Invalid credentials. Please check your email/roll number and password.');
      }
      loginEmail = resolvedEmail;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password
    });

    if (error) {
      throw new Error('Invalid email/roll number or password. Please try again.');
    }

    sessionStorage.setItem('hostelfix_session_active', '1');
    if (rememberMe) {
      localStorage.setItem('hostelfix_persist_login', '1');
    } else {
      localStorage.removeItem('hostelfix_persist_login');
    }

    const loadedProfile = await loadProfileAndUnread(data.user.id);
    if (!loadedProfile?.role) {
      await supabase.auth.signOut();
      throw new Error('Your account profile or role is missing. Contact the hostel office.');
    }
    return { user: data.user, profile: loadedProfile };
  };

  const signUp = async ({ fullName, email, registrationId, phone, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured. Add your project credentials in .env.');
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          registration_id: registrationId.trim(),
          phone: phone.trim(),
          role: 'student'
        }
      }
    });

    if (error) throw new Error(error.message);
    if (data.session?.user?.id) {
      await loadProfileAndUnread(data.session.user.id);
    }
    return data;
  };

  const resetPassword = async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`
    });
    if (error) throw new Error(error.message);
  };

  const signOut = async () => {
    sessionStorage.removeItem('hostelfix_session_active');
    localStorage.removeItem('hostelfix_persist_login');
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
    setUnreadCount(0);
  };

  const refreshProfile = async () => {
    if (session?.user?.id) {
      return loadProfileAndUnread(session.user.id);
    }
    return null;
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        unreadCount,
        refreshUnreadCount,
        refreshProfile,
        signIn,
        signUp,
        resetPassword,
        signOut
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
