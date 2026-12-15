import { NextRequest, NextResponse } from "next/server";
import {
  exchangeCodeForTokens,
  ensureLevrnCalendar,
  syncAllSubjectsToGoogle,
} from "@/lib/googleCalendar";
import { mapRowToSubject } from "@/lib/supabase";
import { getAuthenticatedSupabase, OAUTH_TOKEN_COOKIE } from "@/lib/supabaseServer";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const stateStr = searchParams.get("state");

  let returnUrl = "/dashboard";
  let redirectUri: string | undefined = undefined;
  if (stateStr) {
    try {
      const stateObj = JSON.parse(stateStr);
      if (stateObj.returnUrl) returnUrl = stateObj.returnUrl;
      if (stateObj.redirectUri) redirectUri = stateObj.redirectUri;
    } catch {}
  }

  const appUrl =
    request.nextUrl.origin || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const redirectAndClearCookie = (url: string) => {
    const res = NextResponse.redirect(new URL(url, appUrl));
    res.cookies.delete(OAUTH_TOKEN_COOKIE);
    return res;
  };

  if (error || !code) {
    const errorMsg = error || "Không nhận được mã xác thực từ Google";
    return redirectAndClearCookie(
      `${returnUrl}?gcal=error&msg=${encodeURIComponent(errorMsg)}`
    );
  }

  const auth = await getAuthenticatedSupabase(request);
  if (!auth) {
    return redirectAndClearCookie(
      `${returnUrl}?gcal=error&msg=${encodeURIComponent(
        "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại và thử kết nối Google."
      )}`
    );
  }

  const { supabase, user } = auth;

  try {
    // 1. Đổi code lấy Access Token & Refresh Token
    const { accessToken, refreshToken, expiresIn, email } =
      await exchangeCodeForTokens(code, redirectUri);

    // 2. Đảm bảo lịch con "LEVRN - Lịch học" tồn tại trên Google Calendar (không để lỗi phụ chặn việc lưu token)
    let calendarId: string | null = null;
    try {
      calendarId = await ensureLevrnCalendar(accessToken);
    } catch (calErr) {
      console.warn("Không thể tạo/lấy lịch LEVRN khi callback:", calErr);
    }

    const tokenExpiry = new Date(Date.now() + expiresIn * 1000).toISOString();

    // 3. Lưu thông tin xác thực vào Supabase theo đúng user_id
    const { data: existingList } = await supabase
      .from("google_calendar_integrations")
      .select("id, refresh_token, calendar_id")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(1);

    if (existingList && existingList.length > 0) {
      const existing = existingList[0];
      const { error: updateErr } = await supabase
        .from("google_calendar_integrations")
        .update({
          email: email || null,
          access_token: accessToken,
          refresh_token: refreshToken || existing.refresh_token,
          token_expiry: tokenExpiry,
          calendar_id: calendarId || existing.calendar_id,
          is_sync_enabled: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .eq("user_id", user.id);

      if (updateErr) {
        throw new Error(`Không thể cập nhật token Google: ${updateErr.message}`);
      }
    } else {
      const { error: insertErr } = await supabase
        .from("google_calendar_integrations")
        .insert([
          {
            user_id: user.id,
            email: email || null,
            access_token: accessToken,
            refresh_token: refreshToken,
            token_expiry: tokenExpiry,
            calendar_id: calendarId,
            is_sync_enabled: true,
          },
        ]);

      if (insertErr) {
        throw new Error(`Không thể lưu token Google: ${insertErr.message}`);
      }
    }

    const isFirstConnection = !existingList || existingList.length === 0;

    // 4. Chỉ tự động đồng bộ toàn bộ lịch học ở lần kết nối Google đầu tiên
    // (tránh xoá/tạo lại hàng loạt khi người dùng chỉ cấp thêm quyền Drive/Tasks)
    if (isFirstConnection && calendarId) {
      try {
        const { data: subjectsData } = await supabase
          .from("subjects")
          .select("*")
          .order("created_at", { ascending: false });

        if (subjectsData && subjectsData.length > 0) {
          const subjects = subjectsData.map(mapRowToSubject);
          await syncAllSubjectsToGoogle(accessToken, calendarId, subjects, supabase);
        }
      } catch (syncErr) {
        console.warn("Đồng bộ lịch học sau OAuth thất bại (token đã được lưu):", syncErr);
      }
    }

    return redirectAndClearCookie(`${returnUrl}?gcal=connected`);
  } catch (err: any) {
    console.error("Lỗi xử lý Google OAuth callback:", err);
    return redirectAndClearCookie(
      `${returnUrl}?gcal=error&msg=${encodeURIComponent(
        err.message || "Lỗi kết nối Google Calendar"
      )}`
    );
  }
}
