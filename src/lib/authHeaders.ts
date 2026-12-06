"use client";

import { supabase } from "@/lib/supabase";

/**
 * Lấy Authorization Bearer header từ phiên đăng nhập Supabase hiện tại
 */
export async function getSupabaseAuthHeaders(): Promise<Record<string, string>> {
  if (!supabase) return {};
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.access_token) {
      return { Authorization: `Bearer ${session.access_token}` };
    }
  } catch {
    // ignore
  }
  return {};
}

/**
 * Lưu cookie ngắn hạn (5 phút) chứa access_token để bước điều hướng Google OAuth
 * xác định đúng user_id trên server mà không đưa token lên URL.
 */
export async function prepareGoogleOAuthCookie(): Promise<boolean> {
  if (typeof document === "undefined" || !supabase) return false;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) return false;

    const isSecure = window.location.protocol === "https:";
    document.cookie = `levrn_oauth_token=${encodeURIComponent(
      session.access_token
    )}; Path=/; Max-Age=300; SameSite=Lax${isSecure ? "; Secure" : ""}`;
    return true;
  } catch {
    return false;
  }
}
