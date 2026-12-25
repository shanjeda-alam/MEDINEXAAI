import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

type AuthState = {
  user: User | null;
  /** True until the saved session has been read in the browser. */
  loading: boolean;
  roles: string[];
  /** False while a signed-in account's roles are still being read. */
  rolesReady: boolean;
  isAdmin: boolean;
  isDoctor: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED" && event !== "INITIAL_SESSION") return;
      setUser((prev) => (prev?.id === session?.user.id ? prev : (session?.user ?? null)));
      setLoading(false);
      if (event === "INITIAL_SESSION") return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  const { data: roles = [], isFetched: rolesFetched } = useQuery({
    queryKey: ["roles", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", user?.id ?? "");
      if (error) throw error;
      return data.map((r) => r.role as string);
    },
  });

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }, [navigate, queryClient]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      roles: user ? roles : [],
      rolesReady: !user || rolesFetched,
      isAdmin: Boolean(user) && roles.includes("admin"),
      isDoctor: Boolean(user) && roles.includes("doctor"),
      signOut,
    }),
    [user, loading, roles, rolesFetched, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
