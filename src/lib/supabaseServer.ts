import { createClient, SupabaseClient, User } from "@supabase/supabase-js";
import { NextRequest } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const OAUTH_TOKEN_COOKIE = "levrn_oauth_token";

/**
 * Tạo Supabase Client cho mỗi API request gắn sẵn JWT của người dùng
 * để mọi truy vấn tuân thủ nghiêm ngặt Row Level Security (RLS).
 */
export function createAuthenticatedSupabase(accessToken: string): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey || !accessToken) return null;

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

/**
 * Xác thực người dùng từ Authorization: Bearer <token> (hoặc cookie OAuth ngắn hạn)
 */
export async function getAuthenticatedSupabase(
  request: NextRequest
): Promise<{ supabase: SupabaseClient; user: User; token: string } | null> {
  const authHeader = request.headers.get("authorization") || "";
  let token = "";

  if (authHeader.toLowerCase().startsWith("bearer ")) {
    token = authHeader.slice(7).trim();
  } else {
    token = request.cookies.get(OAUTH_TOKEN_COOKIE)?.value || "";
  }

  if (!token) return null;

  const client = createAuthenticatedSupabase(token);
  if (!client) return null;

  const {
    data: { user },
    error,
  } = await client.auth.getUser(token);

  if (error || !user) return null;

  return { supabase: client, user, token };
}
