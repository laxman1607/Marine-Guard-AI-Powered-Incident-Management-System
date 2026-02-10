import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { apiRequest } from "@/lib/api";

export type UserRole = "researcher" | "policy_maker" | "validator" | "citizen";

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  organization?: string | null;
  role?: UserRole | null;
  created_at: string;
}

interface TokenResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

interface SignUpPayload {
  email: string;
  password: string;
  display_name: string;
  organization?: string;
  role?: UserRole;
}

interface AuthContextType {
  user: UserProfile | null;
  profile: UserProfile | null;
  token: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (payload: SignUpPayload) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_STORAGE_KEY = "marine_guard_token";

function loadStoredToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

function persistToken(token: string | null) {
  if (typeof window === "undefined") {
    return;
  }

  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => loadStoredToken());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const handleAuthSuccess = useCallback((data: TokenResponse) => {
    setToken(data.access_token);
    persistToken(data.access_token);
    setUser(data.user);
  }, []);

  const signOut = useCallback(async () => {
    setToken(null);
    setUser(null);
    persistToken(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!token) {
      return;
    }

    try {
      const profile = await apiRequest<UserProfile>("/auth/me", {
        method: "GET",
        token,
      });
      setUser(profile);
    } catch (error) {
      await signOut();
      throw error;
    }
  }, [token, signOut]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setLoading(true);
      try {
        const response = await apiRequest<TokenResponse>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        handleAuthSuccess(response);
      } finally {
        setLoading(false);
      }
    },
    [handleAuthSuccess]
  );

  const signUp = useCallback(
    async (payload: SignUpPayload) => {
      setLoading(true);
      try {
        const response = await apiRequest<TokenResponse>("/auth/signup", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        handleAuthSuccess(response);
      } finally {
        setLoading(false);
      }
    },
    [handleAuthSuccess]
  );

  useEffect(() => {
    let isMounted = true;

    const initialise = async () => {
      if (!token) {
        if (isMounted) {
          setLoading(false);
        }
        return;
      }

      try {
        await refreshProfile();
      } catch (_) {
        // refreshProfile handles sign-out on failure
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initialise();

    return () => {
      isMounted = false;
    };
  }, [token, refreshProfile]);

  const contextValue = useMemo<AuthContextType>(
    () => ({
      user,
      profile: user,
      token,
      loading,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [user, token, loading, signIn, signUp, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}