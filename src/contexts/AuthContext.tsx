import { createContext, useContext, useEffect, useState, useRef, ReactNode } from 'react';
import { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, mobile: string, name: string, shopName?: string) => Promise<{ error: AuthError | null }>;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: AuthError | null }>;
  // OAuth helpers (optional to call)
  signInWithGoogle?: () => Promise<{ error: AuthError | null }>;
  signUpWithGoogle?: () => Promise<{ error: AuthError | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Track in-flight tenant creation to prevent race conditions
let tenantCreationInProgress: Promise<void> | null = null;

// Ensure tenant exists for authenticated user - called on every login
// We pass the access token directly because supabase.auth.getSession() may not be updated yet
// Uses a mutex pattern to prevent race conditions with concurrent calls
const ensureTenantExists = async (user: User, accessToken: string): Promise<void> => {
  console.log('🔍 ensureTenantExists called for:', user.email);

  // If another tenant creation is already in progress, wait for it
  if (tenantCreationInProgress) {
    console.log('⏳ Tenant creation already in progress, waiting...');
    await tenantCreationInProgress;
    console.log('✅ Previous tenant creation completed, skipping duplicate');
    return;
  }

  // Create a new promise that we'll resolve when done
  let resolveCreation: () => void;
  tenantCreationInProgress = new Promise((resolve) => {
    resolveCreation = resolve;
  });

  const BASE_URL = import.meta.env.VITE_BACKEND_BASE_URL || "https://backend.theozu.com";

  try {
    // First check if tenant already exists
    console.log('🔍 Checking if tenant exists...');
    const response = await fetch(`${BASE_URL}/admin/tenant`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      const existingTenant = await response.json();
      console.log('✅ Tenant already exists:', existingTenant.name);
      return;
    }

    if (response.status !== 404) {
      console.error('❌ Unexpected error checking tenant:', response.status, response.statusText);
      return;
    }

    // No tenant exists (404), create one
    console.log('🏪 Creating tenant for user:', user.email);

    // Get user metadata for tenant name
    const metadata = user.user_metadata || {};
    const tenantName = metadata.shopName || metadata.shop_name || metadata.name || user.email?.split('@')[0] || 'My Shop';

    // Let the backend generate a unique join code instead of frontend
    const createResponse = await fetch(`${BASE_URL}/tenants`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: tenantName,
        // Don't send join_code - let backend generate unique one
        is_active: true,
      }),
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.json().catch(() => ({ detail: 'Unknown error' }));
      console.error('❌ Failed to create tenant:', errorData);
      return;
    }

    const tenant = await createResponse.json();
    console.log('✅ Created tenant:', tenant.name, 'with join code:', tenant.join_code);

    // NOTE: Backend already handles admin creation in POST /tenants endpoint
    // No need for redundant Supabase client calls here
  } catch (error) {
    console.error('❌ Error ensuring tenant exists:', error);
    // Don't throw - we don't want to break the login flow
    // The user can still use the app, and we can retry later
  } finally {
    // Release the lock
    tenantCreationInProgress = null;
    resolveCreation!();
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // Track which users we've already ensured tenant for (to avoid duplicate calls)
  const tenantEnsuredForUsers = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);

      // Ensure tenant exists for authenticated user
      if (session?.user && session.access_token && !tenantEnsuredForUsers.current.has(session.user.id)) {
        tenantEnsuredForUsers.current.add(session.user.id);
        await ensureTenantExists(session.user, session.access_token);
      }

      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      setUser(session?.user ?? null);

      // Ensure tenant exists on SIGNED_IN event (covers OAuth, email confirmation, etc.)
      if (event === 'SIGNED_IN' && session?.user && session.access_token && !tenantEnsuredForUsers.current.has(session.user.id)) {
        tenantEnsuredForUsers.current.add(session.user.id);
        await ensureTenantExists(session.user, session.access_token);
      }

      // Clear tracking on sign out
      if (event === 'SIGNED_OUT') {
        tenantEnsuredForUsers.current.clear();
      }

      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, mobile: string, name: string, shopName?: string) => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/verify`, // Redirect to verification success page after email confirmation
          data: {
            mobile,
            name,
            shopName, // Store shopName in metadata for tenant creation later
          },
        },
      });

      if (error) return { error };

      // Tenant creation is handled exclusively by onAuthStateChange SIGNED_IN event
      // This prevents race conditions from duplicate calls
      // If email confirmation is required, tenant will be created when user confirms and logs in.

      return { error: null };
    } catch (error) {
      return { error: error as AuthError };
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error };
  };

  // OAuth helpers: use Supabase signInWithOAuth.
  // These will redirect the browser to the provider's consent screen.
  const signInWithGoogle = async () => {
    try {
      const res = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/shipment`, // after OAuth redirect
        },
      });
      // signInWithOAuth typically returns a url for redirect; supabase client handles redirect automatically.
      // We return any error object so callers can show messages if needed.
      return { error: (res as any).error ?? null };
    } catch (err) {
      return { error: err as AuthError };
    }
  };

  // signUpWithGoogle can be the same flow (OAuth sign-in / sign-up handled by provider)
  const signUpWithGoogle = async () => {
    try {
      const res = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/shipment`,
        },
      });
      return { error: (res as any).error ?? null };
    } catch (err) {
      return { error: err as AuthError };
    }
  };

  const value: AuthContextType = {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    resetPassword,
    signInWithGoogle,
    signUpWithGoogle,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
