import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getValidAccessToken } from "@/lib/googleCalendar";
import {
  syncAllTasksToGoogle,
  syncPersonalTasksToGoogle,
  syncGroupTasksToGoogle,
  syncExternalTasksToGoogle,
} from "@/lib/googleTasks";
import { mapRowToSubject } from "@/lib/supabase";
import { getAuthenticatedSupabase } from "@/lib/supabaseServer";
import {
  GoogleCalendarIntegration,
  StudyTask,
  GroupProject,
  Subject,
  ExternalActivity,
} from "@/lib/types";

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
 * GET: Kiểm tra trạng thái kết nối Google Tasks của user hiện tại
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedSupabase(request);
    if (!auth) {
      return NextResponse.json({
        connected: false,
        email: null,
      });
    }

    const integration = await getUserIntegration(auth.supabase, auth.user.id);
    if (!integration) {
      return NextResponse.json({
        connected: false,
        email: null,
      });
    }

    return NextResponse.json({
      connected: true,
      email: integration.email,
    });
  } catch (error: any) {
    console.error("Lỗi lấy trạng thái Google Tasks:", error);
    return NextResponse.json(
      { error: error.message || "Lỗi kiểm tra kết nối Google Tasks" },
      { status: 500 }
    );
  }
}

/**
 * POST: Đồng bộ nhiệm vụ cá nhân (vào My Tasks) và nhiệm vụ nhóm (vào Groupworks)
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedSupabase(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để đồng bộ Google Tasks." },
        { status: 401 }
      );
    }

    const { supabase, user } = auth;
    const integration = await getUserIntegration(supabase, user.id);
    if (!integration) {
      return NextResponse.json(
        { error: "Chưa kết nối tài khoản Google. Vui lòng kết nối tài khoản trước." },
        { status: 400 }
      );
    }

    const accessToken = await getValidAccessToken(integration, supabase);
    const body = await request.json().catch(() => ({}));
    const { action = "sync-all" } = body;

    // Lấy dữ liệu subjects của user hiện tại
    let subjects: Subject[] = body.subjects || [];
    if (subjects.length === 0) {
      const { data: subData } = await supabase.from("subjects").select("*");
      if (subData) {
        subjects = subData.map(mapRowToSubject);
      }
    }

    // Lấy dữ liệu personalTasks của user hiện tại (chỉ fallback DB khi client không truyền)
    let personalTasks: StudyTask[] = Array.isArray(body.personalTasks) ? body.personalTasks : [];
    if (!Array.isArray(body.personalTasks)) {
      const { data: taskData } = await supabase.from("study_tasks").select("*");
      if (taskData) {
        personalTasks = taskData.map((row: any) => ({
          id: String(row.id),
          subjectId: row.subject_id || "",
          semester: row.semester || undefined,
          title: row.title || "",
          description: row.description || undefined,
          classification: row.classification || "theory",
          priority: row.priority || "medium",
          status: row.status || "todo",
          date: row.date || "",
          durationMinutes: Number(row.duration_minutes || 60),
          materials: Array.isArray(row.materials) ? row.materials : undefined,
          submissionUrl: row.submission_url || undefined,
          deadline: row.deadline || undefined,
          createdAt: row.created_at || new Date().toISOString(),
        }));
      }
    }

    // Lấy dữ liệu groups của user hiện tại (chỉ fallback DB khi client không truyền; luôn lọc bỏ nhóm mẫu cũ)
    let groups: GroupProject[] = Array.isArray(body.groups) ? body.groups : [];
    if (!Array.isArray(body.groups)) {
      const { data: groupData } = await supabase.from("group_projects").select("*");
      if (groupData) {
        groups = groupData.map((row: any) => ({
          id: String(row.id),
          name: row.name,
          subjectId: row.subject_id || undefined,
          subjectCode: row.subject_code || "NHÓM",
          subjectName: row.subject_name || "",
          topic: row.topic || "",
          description: row.description || undefined,
          semester: row.semester || undefined,
          status: row.status || "in_progress",
          deadline: row.deadline || undefined,
          driveUrl: row.drive_url || undefined,
          repoUrl: row.repo_url || undefined,
          meetingUrl: row.meeting_url || undefined,
          chatUrl: row.chat_url || undefined,
          members: Array.isArray(row.members) ? row.members : [],
          tasks: Array.isArray(row.tasks) ? row.tasks : [],
          createdAt: row.created_at || new Date().toISOString(),
        }));
      }
    }

    // Luôn lọc bỏ nhóm mẫu / nhiệm vụ mẫu cũ (Logistics Warriors, AI Thinkers, grp-demo, gt-initial)
    groups = groups
      .filter(
        (g) =>
          !String(g.id).startsWith("grp-demo") &&
          !String(g.name || "").includes("Logistics Warriors") &&
          !String(g.name || "").includes("AI Thinkers")
      )
      .map((g) => ({
        ...g,
        tasks: (g.tasks || []).filter((t) => !String(t.id).startsWith("gt-initial")),
      }));

    if (action === "sync-personal") {
      const result = await syncPersonalTasksToGoogle(accessToken, personalTasks, subjects);
      return NextResponse.json({
        success: true,
        type: "personal",
        targetList: "My Tasks",
        synced: result.synced,
        created: result.created,
        updated: result.updated,
        deleted: result.deleted,
      });
    }

    if (action === "sync-group") {
      const result = await syncGroupTasksToGoogle(accessToken, groups, subjects);
      return NextResponse.json({
        success: true,
        type: "group",
        targetList: "Groupworks",
        synced: result.synced,
        created: result.created,
        updated: result.updated,
        deleted: result.deleted,
      });
    }

    // Lấy dữ liệu externalActivities của user hiện tại (chỉ fallback DB khi client không truyền)
    let externalActivities: ExternalActivity[] = Array.isArray(body.externalActivities)
      ? body.externalActivities
      : [];
    if (!Array.isArray(body.externalActivities)) {
      const { data: extData } = await supabase.from("external_activities").select("*");
      if (extData) {
        externalActivities = extData.map((row: any) => ({
          id: String(row.id),
          code: String(row.code || "NGOÀI").toUpperCase(),
          name: row.name || "",
          category: row.category || "research",
          status: row.status || "active",
          deadline: row.deadline || undefined,
          organizer: row.organizer || undefined,
          driveUrl: row.drive_url || undefined,
          referenceUrl: row.reference_url || undefined,
          notes: row.notes || undefined,
          tasks: Array.isArray(row.tasks) ? row.tasks : [],
          createdAt: row.created_at || new Date().toISOString(),
        }));
      }
    }

    if (action === "sync-external") {
      const result = await syncExternalTasksToGoogle(accessToken, externalActivities);
      return NextResponse.json({
        success: true,
        type: "external",
        targetList: "Activities",
        synced: result.synced,
        created: result.created,
        updated: result.updated,
        deleted: result.deleted,
      });
    }

    const result = await syncAllTasksToGoogle(
      accessToken,
      personalTasks,
      groups,
      subjects,
      externalActivities
    );

    return NextResponse.json({
      success: true,
      type: "all",
      personal: {
        targetList: "My Tasks",
        ...result.personal,
      },
      group: {
        targetList: "Groupworks",
        ...result.group,
      },
      external: {
        targetList: "Activities",
        ...result.external,
      },
      total: result.total,
      totalDeleted: result.totalDeleted,
    });
  } catch (error: any) {
    console.error("Lỗi thực thi API Google Tasks Sync:", error);
    const msg = String(error?.message || "");

    const isApiDisabled =
      msg.includes("Google Tasks API has not been used") ||
      msg.includes("it is disabled") ||
      msg.includes("accessNotConfigured");

    const isScopeError =
      !isApiDisabled &&
      (msg.includes("insufficient authentication scopes") ||
        msg.includes("ACCESS_TOKEN_SCOPE_INSUFFICIENT"));

    const isClientIdError =
      msg.includes("Could not determine client ID from request") ||
      msg.includes("GOOGLE_CLIENT_ID") ||
      msg.includes("GOOGLE_CLIENT_SECRET") ||
      msg.includes("invalid_client");

    let enableApiUrl: string | undefined = undefined;
    let friendlyError = msg || "Lỗi đồng bộ Google Tasks";
    if (isClientIdError) {
      friendlyError =
        "Chưa cấu hình biến môi trường GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET trên Production. Vui lòng thêm các biến này vào Environment Variables.";
    } else if (isApiDisabled) {
      const enableMatch = msg.match(/https:\/\/console\.[^\s]+/);
      enableApiUrl = enableMatch
        ? enableMatch[0].replace(/[.,]+$/, "")
        : "https://console.cloud.google.com/apis/library/tasks.googleapis.com";

      friendlyError =
        "Google Tasks API chưa được Bật (Enable) trong Google Cloud Console. Vui lòng bấm vào liên kết để Bật API, đợi 1-2 phút rồi đồng bộ lại.";
    } else if (isScopeError) {
      friendlyError =
        "Tài khoản Google của bạn chưa được cấp quyền Google Tasks. Vui lòng bấm 'Cấp lại quyền' để hoàn tất liên kết.";
    }

    return NextResponse.json(
      {
        error: friendlyError,
        rawError: msg,
        needsReauth: isScopeError,
        isApiDisabled,
        enableApiUrl,
      },
      { status: isScopeError || isApiDisabled ? 403 : 500 }
    );
  }
}
