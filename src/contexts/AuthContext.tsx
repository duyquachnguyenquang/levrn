"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (
    email: string,
    password: string,
    fullName?: string,
    phone?: string
  ) => Promise<{ success: boolean; error?: string; requireConfirmation?: boolean }>;
  signInWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  signIn: async () => ({ success: false }),
  signUp: async () => ({ success: false }),
  signInWithGoogle: async () => ({ success: false }),
  signOut: async () => {},
});

const ACTIVE_USER_KEY = "levrn_active_user_id";

/**
 * Xóa toàn bộ cache dữ liệu LEVRN trong localStorage khi đăng xuất hoặc đổi tài khoản
 * nhằm tránh rò rỉ dữ liệu giữa các tài khoản dùng chung trình duyệt.
 */
function clearLevrnLocalCache() {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("levrn_")) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch (e) {
    console.warn("Không thể xóa cache localStorage:", e);
  }
}

function syncActiveUserCache(nextUserId: string | null) {
  if (typeof window === "undefined") return;
  try {
    const prevUserId = localStorage.getItem(ACTIVE_USER_KEY);
    if (!nextUserId) {
      if (prevUserId) {
        clearLevrnLocalCache();
      }
      return;
    }
    if (prevUserId && prevUserId !== nextUserId) {
      clearLevrnLocalCache();
    }
    localStorage.setItem(ACTIVE_USER_KEY, nextUserId);
  } catch {
    // ignore storage errors
  }
}

function hasPendingOAuthCallback(): boolean {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash || "";
  const search = window.location.search || "";
  return (
    hash.includes("access_token=") ||
    hash.includes("refresh_token=") ||
    hash.includes("error=") ||
    search.includes("code=")
  );
}

function cleanOAuthUrlFragment() {
  if (typeof window === "undefined") return;
  const hash = window.location.hash || "";
  if (
    hash === "#" ||
    hash.includes("access_token=") ||
    hash.includes("refresh_token=") ||
    hash.includes("expires_in=") ||
    hash.includes("token_type=")
  ) {
    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(window.history.state, "", cleanUrl);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    const pendingOAuth = hasPendingOAuthCallback();
    let oauthFallbackTimer: number | null = null;

    if (pendingOAuth) {
      // Fallback an toàn nếu callback OAuth thất bại hoặc bị hủy
      oauthFallbackTimer = window.setTimeout(() => {
        if (isMounted) setIsLoading(false);
      }, 4500);
    }

    // 1. Kiểm tra session hiện tại
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      if (session) {
        syncActiveUserCache(session.user?.id ?? null);
        setSession(session);
        setUser(session.user ?? null);
        cleanOAuthUrlFragment();
        if (oauthFallbackTimer) window.clearTimeout(oauthFallbackTimer);
        setIsLoading(false);
        return;
      }

      // Nếu URL đang chứa OAuth callback token/code, chờ onAuthStateChange hoàn tất
      // để tránh AuthGuard chớp chuyển về /login rồi quay lại /dashboard#
      if (!pendingOAuth) {
        syncActiveUserCache(null);
        setSession(null);
        setUser(null);
        cleanOAuthUrlFragment();
        setIsLoading(false);
      }
    });

    // 2. Lắng nghe thay đổi trạng thái xác thực
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      if (pendingOAuth && event === "INITIAL_SESSION" && !session) {
        return;
      }
      syncActiveUserCache(session?.user?.id ?? null);
      setSession(session);
      setUser(session?.user ?? null);
      if (session || event === "SIGNED_IN" || event === "SIGNED_OUT") {
        cleanOAuthUrlFragment();
      }
      if (oauthFallbackTimer) window.clearTimeout(oauthFallbackTimer);
      setIsLoading(false);
    });

    return () => {
      isMounted = false;
      if (oauthFallbackTimer) window.clearTimeout(oauthFallbackTimer);
      subscription.unsubscribe();
    };
  }, []);

  // Đăng nhập bằng Email và Password
  const signIn = async (email: string, password: string) => {
    if (!supabase) {
      return { success: false, error: "Chưa cấu hình Supabase Client." };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        let msg = error.message;
        if (error.message.includes("Invalid login credentials")) {
          msg = "Email hoặc mật khẩu không chính xác.";
        } else if (error.message.includes("Email not confirmed")) {
          msg = "Email này chưa được xác nhận. Vui lòng kiểm tra hộp thư đến.";
        }
        return { success: false, error: msg };
      }

      setSession(data.session);
      setUser(data.user);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || "Đã xảy ra lỗi khi đăng nhập." };
    }
  };

  // Đăng ký tài khoản mới
  const signUp = async (
    email: string,
    password: string,
    fullName?: string,
    phone?: string
  ) => {
    if (!supabase) {
      return { success: false, error: "Chưa cấu hình Supabase Client." };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName?.trim() || "",
            phone: phone?.trim() || "",
          },
        },
      });

      if (error) {
        let msg = error.message;
        if (error.message.includes("User already registered")) {
          msg = "Email này đã được đăng ký. Bạn có thể đăng nhập ngay.";
        } else if (error.message.includes("Password should be at least")) {
          msg = "Mật khẩu phải chứa ít nhất 6 ký tự.";
        }
        return { success: false, error: msg };
      }

      // Nếu Supabase yêu cầu xác nhận email qua link
      const requireConfirmation = !data.session && !!data.user;

      if (data.session) {
        setSession(data.session);
        setUser(data.user);
      }

      return { success: true, requireConfirmation };
    } catch (err: any) {
      return { success: false, error: err.message || "Đã xảy ra lỗi khi đăng ký." };
    }
  };

  // Đăng nhập bằng Google OAuth
  const signInWithGoogle = async () => {
    if (!supabase) {
      return { success: false, error: "Chưa cấu hình Supabase Client." };
    }

    try {
      const redirectUrl = typeof window !== "undefined"
        ? `${window.location.origin}/dashboard`
        : undefined;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || "Lỗi đăng nhập Google." };
    }
  };

  // Đăng xuất
  const signOut = async () => {
    clearLevrnLocalCache();
    if (!supabase) return;
    try {
      await supabase.auth.signOut();
      setUser(null);
      setSession(null);
    } catch (e) {
      console.error("Lỗi khi đăng xuất:", e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
