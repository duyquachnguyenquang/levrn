import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getValidAccessToken,
  syncSubjectToGoogleCalendar,
  deleteSubjectFromGoogleCalendar,
  syncAllSubjectsToGoogle,
  isGoogleTokenRevokedError,
} from "@/lib/googleCalendar";
import { mapRowToSubject } from "@/lib/supabase";
import { getAuthenticatedSupabase } from "@/lib/supabaseServer";
import { GoogleCalendarIntegration, Subject } from "@/lib/types";

// Lấy thông tin integration của đúng user đang đăng nhập từ Supabase
async function getUserIntegration(
  supabase: SupabaseClient,
  userId: string
): Promise<GoogleCalendarIntegration | null> {
  const { data, error } = await supabase
    .from("google_calendar_integrations")
    .select("*")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: data.id,
    userId: data.user_id,
    email: data.email,
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    tokenExpiry: data.token_expiry,
    calendarId: data.calendar_id,
    isSyncEnabled: data.is_sync_enabled ?? true,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

/**
 * GET: Kiểm tra trạng thái kết nối Google Calendar của user hiện tại
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedSupabase(request);
    if (!auth) {
      return NextResponse.json({
        connected: false,
        isSyncEnabled: false,
      });
    }

    const integration = await getUserIntegration(auth.supabase, auth.user.id);
    if (!integration) {
      return NextResponse.json({
        connected: false,
        isSyncEnabled: false,
      });
    }

    return NextResponse.json({
      connected: true,
      email: integration.email,
      calendarId: integration.calendarId,
      isSyncEnabled: integration.isSyncEnabled,
      updatedAt: integration.updatedAt,
    });
  } catch (error: any) {
    console.error("Lỗi lấy trạng thái Google Calendar:", error);
    return NextResponse.json(
      { error: error.message || "Lỗi kiểm tra kết nối" },
      { status: 500 }
    );
  }
}

/**
 * POST: Thực hiện các hành động đồng bộ Google Calendar cho user hiện tại
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedSupabase(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để đồng bộ Google Calendar." },
        { status: 401 }
      );
    }

    const { supabase, user } = auth;
    const integration = await getUserIntegration(supabase, user.id);
    if (!integration || !integration.isSyncEnabled || !integration.calendarId) {
      return NextResponse.json(
        { error: "Chưa kết nối Google Calendar hoặc đồng bộ bị tắt" },
        { status: 400 }
      );
    }

    const accessToken = await getValidAccessToken(integration, supabase);
    const body = await request.json();
    const { action, subject, googleEventId } = body;

    // 1. Đồng bộ 1 môn học
    if (action === "sync-subject" && subject) {
      if (subject.syncToGoogle === false) {
        await deleteSubjectFromGoogleCalendar(
          accessToken,
          integration.calendarId,
          subject.googleEventId,
          { id: subject.id, code: subject.code, name: subject.name }
        );
        await supabase
          .from("subjects")
          .update({ google_event_id: null, sync_to_google: false })
          .eq("id", subject.id);
        return NextResponse.json({ success: true, skipped: true });
      }

      const result = await syncSubjectToGoogleCalendar(
        accessToken,
        integration.calendarId,
        subject as Subject
      );

      if ((result.eventId || null) !== (subject.googleEventId || null)) {
        await supabase
          .from("subjects")
          .update({ google_event_id: result.eventId || null, sync_to_google: true })
          .eq("id", subject.id);
      }

      return NextResponse.json({
        success: true,
        googleEventId: result.eventId,
        htmlLink: result.htmlLink,
      });
    }

    // 2. Xóa 1 môn học khỏi Google Calendar
    if (action === "delete-subject" && (googleEventId || subject)) {
      const success = await deleteSubjectFromGoogleCalendar(
        accessToken,
        integration.calendarId,
        googleEventId,
        subject ? { id: subject.id, code: subject.code, name: subject.name } : undefined
      );
      return NextResponse.json({ success });
    }

    // 3. Bật hoặc tắt đồng bộ cho 1 môn học cụ thể
    if (action === "toggle-subject" && body.subjectId) {
      const { subjectId, enabled } = body;

      const { data: subData, error: subErr } = await supabase
        .from("subjects")
        .select("*")
        .eq("id", subjectId)
        .single();

      if (subErr || !subData) {
        return NextResponse.json({ error: "Không tìm thấy thông tin môn học" }, { status: 404 });
      }

      const mappedSubject = mapRowToSubject(subData);

      if (enabled) {
        const res = await syncSubjectToGoogleCalendar(accessToken, integration.calendarId, {
          ...mappedSubject,
          syncToGoogle: true,
        });

        await supabase
          .from("subjects")
          .update({ google_event_id: res.eventId, sync_to_google: true })
          .eq("id", subjectId);

        return NextResponse.json({ success: true, enabled: true, googleEventId: res.eventId });
      } else {
        await deleteSubjectFromGoogleCalendar(
          accessToken,
          integration.calendarId,
          mappedSubject.googleEventId,
          { id: mappedSubject.id, code: mappedSubject.code, name: mappedSubject.name }
        );

        await supabase
          .from("subjects")
          .update({ google_event_id: null, sync_to_google: false })
          .eq("id", subjectId);

        return NextResponse.json({ success: true, enabled: false });
      }
    }

    // 3b. Bật hoặc tắt đồng bộ hàng loạt cho TẤT CẢ môn học trong 1 request
    if (action === "toggle-all-subjects") {
      const enabled = Boolean(body.enabled);
      const { data: subjectsData, error: subError } = await supabase
        .from("subjects")
        .select("*")
        .order("created_at", { ascending: false });

      if (subError) {
        return NextResponse.json({ error: subError.message }, { status: 500 });
      }

      const subjects = (subjectsData || []).map((row: any) => ({
        ...mapRowToSubject(row),
        syncToGoogle: enabled,
      }));

      // Cập nhật hàng loạt cột sync_to_google trong DB
      const ids = subjects.map((s) => s.id);
      if (ids.length > 0) {
        await supabase
          .from("subjects")
          .update({
            sync_to_google: enabled,
            ...(enabled ? {} : { google_event_id: null }),
          })
          .in("id", ids);
      }

      // Đồng bộ tăng dần 1 lượt lên Google Calendar (tự xóa toàn bộ nếu enabled=false)
      const results = await syncAllSubjectsToGoogle(
        accessToken,
        integration.calendarId,
        subjects,
        supabase
      );

      return NextResponse.json({
        success: true,
        enabled,
        count: results.length,
      });
    }

    // 4. Đồng bộ lại toàn bộ môn học của user hiện tại
    if (action === "sync-all") {
      const { data: subjectsData, error: subError } = await supabase
        .from("subjects")
        .select("*")
        .order("created_at", { ascending: false });

      if (subError) {
        return NextResponse.json({ error: subError.message }, { status: 500 });
      }

      const subjects = (subjectsData || []).map(mapRowToSubject);
      const results = await syncAllSubjectsToGoogle(
        accessToken,
        integration.calendarId,
        subjects,
        supabase
      );

      return NextResponse.json({
        success: true,
        count: results.length,
      });
    }

    return NextResponse.json({ error: "Action không hợp lệ" }, { status: 400 });
  } catch (error: any) {
    console.error("Lỗi thực thi API Google Calendar Sync:", error);
    let msg = error?.message || "Lỗi đồng bộ Google Calendar";
    if (isGoogleTokenRevokedError(error)) {
      return NextResponse.json(
        {
          error:
            "Phiên kết nối Google đã hết hạn hoặc bị thu hồi. Bấm 'Kết nối lại' để gia hạn.",
          needsReauth: true,
        },
        { status: 401 }
      );
    }
    if (
      msg.includes("Could not determine client ID from request") ||
      msg.includes("GOOGLE_CLIENT_ID") ||
      msg.includes("GOOGLE_CLIENT_SECRET") ||
      msg.includes("invalid_client")
    ) {
      msg =
        "Chưa cấu hình biến môi trường GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET trên Production. Vui lòng thêm các biến này vào Environment Variables.";
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

/**
 * DELETE: Hủy kết nối Google Calendar của chính user hiện tại
 */
export async function DELETE(request: NextRequest) {
  try {
    const auth = await getAuthenticatedSupabase(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để hủy kết nối Google Calendar." },
        { status: 401 }
      );
    }

    await auth.supabase
      .from("google_calendar_integrations")
      .delete()
      .eq("user_id", auth.user.id);

    return NextResponse.json({ success: true, message: "Đã hủy kết nối Google Calendar" });
  } catch (error: any) {
    console.error("Lỗi hủy kết nối Google Calendar:", error);
    return NextResponse.json(
      { error: error.message || "Lỗi khi hủy kết nối" },
      { status: 500 }
    );
  }
}
