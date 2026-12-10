import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  authApi,
  type LoginPayload,
  type SignupPayload,
} from "../api/auth";
import { accountApi, type ProfileUpdatePayload } from "../api/account";
import type { PublicUser } from "../types";

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  signIn: (payload: LoginPayload) => Promise<void>;
  signInWithGoogle: (credential: string) => Promise<void>;
  signUp: (payload: SignupPayload) => Promise<void>;
  signOut: () => Promise<void>;
  /** Saves the name and picture edited on the account page. */
  updateProfile: (payload: ProfileUpdatePayload) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// React's development double-mount (StrictMode) would otherwise ask the API who
// is signed in twice, which shows up as two 401s in the console for every
// signed-out visitor. One shared promise keeps it to one request.
let sessionRequest: Promise<{ user: PublicUser }> | null = null;

function currentSession(): Promise<{ user: PublicUser }> {
  if (!sessionRequest) {
    sessionRequest = authApi.me().catch((error: unknown) => {
      sessionRequest = null;
      throw error;
    });
  }

  return sessionRequest;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    currentSession()
      .then(({ user: currentUser }) => {
        if (!cancelled) {
          setUser(currentUser);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (payload: LoginPayload) => {
    const { user: signedIn } = await authApi.login(payload);

    setUser(signedIn);
  }, []);

  const signInWithGoogle = useCallback(async (credential: string) => {
    const { user: signedIn } = await authApi.google(credential);

    setUser(signedIn);
  }, []);

  const signUp = useCallback(async (payload: SignupPayload) => {
    const { user: created } = await authApi.signup(payload);

    setUser(created);
  }, []);

  const signOut = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload: ProfileUpdatePayload) => {
    const { user: updated } = await accountApi.updateProfile(payload);

    setUser(updated);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      signIn,
      signInWithGoogle,
      signUp,
      signOut,
      updateProfile,
    }),
    [user, loading, signIn, signInWithGoogle, signUp, signOut, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
