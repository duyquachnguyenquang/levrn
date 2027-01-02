import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getValidAccessToken,
  isGoogleTokenRevokedError,
} from "@/lib/googleCalendar";
import {
  syncAllTasksToGoogle,
  syncPersonalTasksToGoogle,
  syncGroupTasksToGoogle,
  syncExternalTasksToGoogle,
  pullTaskCompletionsFromGoogle,
} from "@/lib/googleTasks";
import { mapRowToSubject } from "@/lib/supabase";
import { getAuthenticatedSupabase } from "@/lib/supabaseServer";
import {
  GoogleCalendarIntegration,
  StudyTask,
  GroupProject,
  Subject,
  ExternalActivity,
  getCompetitionActiveRound,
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

    // 0. Kéo trạng thái hoàn thành 2 chiều từ Google Tasks / Google Calendar về LEVRN
    if (action === "pull-completions") {
      const remoteStatuses = await pullTaskCompletionsFromGoogle(accessToken);
      const taskStatusMap = new Map<string, { completed: boolean; googleUpdatedAt: string | null }>();

      for (const rs of remoteStatuses) {
        taskStatusMap.set(rs.levrnTaskId, rs);
      }

      const isGoogleNewer = (googleIso: string | null, localIso?: string | null) => {
        if (!googleIso) return true;
        if (!localIso) return true;
        const gTs = new Date(googleIso).getTime();
        const lTs = new Date(localIso).getTime();
        if (isNaN(gTs) || isNaN(lTs)) return true;
        // Cho phép chênh 3s do đồng hồ/network khi vừa push
        return gTs > lTs + 3000;
      };

      const changes: Array<{ id: string; type: "personal" | "group" | "external"; completed: boolean; title: string }> = [];
      let updatedPersonal = 0;
      let updatedGroup = 0;
      let updatedExternal = 0;
      const nowIso = new Date().toISOString();

      // A. Cập nhật study_tasks (Cá nhân) — fallback an toàn nếu DB chưa kịp thêm cột updated_at
      if (taskStatusMap.size > 0) {
        let hasUpdatedAtCol = true;
        let { data: taskRows, error: selectErr } = await supabase
          .from("study_tasks")
          .select("id, title, status, completed_at, updated_at");
        if (selectErr) {
          hasUpdatedAtCol = false;
          const fallback = await supabase
            .from("study_tasks")
            .select("id, title, status, completed_at");
          taskRows = fallback.data as typeof taskRows;
        }
        if (taskRows) {
          for (const row of taskRows) {
            const remote = taskStatusMap.get(String(row.id));
            if (!remote) continue;
            const localDone = row.status === "completed";
            const localTs = hasUpdatedAtCol ? row.updated_at : row.completed_at;
            if (remote.completed !== localDone && isGoogleNewer(remote.googleUpdatedAt, localTs)) {
              const nextStatus = remote.completed ? "completed" : "todo";
              const updatePayload: Record<string, unknown> = {
                status: nextStatus,
                completed_at: remote.completed ? nowIso : null,
              };
              if (hasUpdatedAtCol) {
                updatePayload.updated_at = nowIso;
              }
              const { error } = await supabase
                .from("study_tasks")
                .update(updatePayload)
                .eq("id", row.id);
              if (!error) {
                updatedPersonal += 1;
                changes.push({
                  id: String(row.id),
                  type: "personal",
                  completed: remote.completed,
                  title: row.title || "",
                });
              }
            }
          }
        }
      }

      // B. Cập nhật group_projects.tasks (Nhóm)
      if (taskStatusMap.size > 0) {
        const { data: groupRows } = await supabase
          .from("group_projects")
          .select("id, tasks, updated_at");
        if (groupRows) {
          for (const row of groupRows) {
            const tasksArr: any[] = Array.isArray(row.tasks) ? row.tasks : [];
            let dirty = false;
            const nextTasks = tasksArr.map((t) => {
              const remote = taskStatusMap.get(String(t.id));
              if (!remote) return t;
              const localDone = t.status === "done";
              if (remote.completed !== localDone && isGoogleNewer(remote.googleUpdatedAt, t.updatedAt || row.updated_at)) {
                dirty = true;
                updatedGroup += 1;
                changes.push({
                  id: String(t.id),
                  type: "group",
                  completed: remote.completed,
                  title: t.title || "",
                });
                return {
                  ...t,
                  status: remote.completed ? "done" : "in_progress",
                  updatedAt: nowIso,
                };
              }
              return t;
            });
            if (dirty) {
              await supabase
                .from("group_projects")
                .update({ tasks: nextTasks, updated_at: nowIso })
                .eq("id", row.id);
            }
          }
        }
      }

      // C. Cập nhật external_activities.tasks & external_activities.rounds (Hoạt động ngoài + Vòng thi)
      if (taskStatusMap.size > 0) {
        let hasRoundsCol = true;
        let { data: extRows, error: extSelectErr } = await supabase
          .from("external_activities")
          .select("id, category, tasks, rounds, updated_at");
        if (extSelectErr) {
          hasRoundsCol = false;
          const fallback = await supabase
            .from("external_activities")
            .select("id, category, tasks, updated_at");
          extRows = fallback.data as typeof extRows;
        }
        if (extRows) {
          for (const row of extRows) {
            const tasksArr: any[] = Array.isArray(row.tasks) ? row.tasks : [];
            let dirtyTasks = false;
            const nextTasks = tasksArr.map((t) => {
              const remote = taskStatusMap.get(String(t.id));
              if (!remote) return t;
              const localDone = t.status === "done";
              if (remote.completed !== localDone && isGoogleNewer(remote.googleUpdatedAt, t.updatedAt || row.updated_at)) {
                dirtyTasks = true;
                updatedExternal += 1;
                changes.push({
                  id: String(t.id),
                  type: "external",
                  completed: remote.completed,
                  title: t.title || "",
                });
                return {
                  ...t,
                  status: remote.completed ? "done" : "todo",
                  updatedAt: nowIso,
                };
              }
              return t;
            });

            const roundsArr: any[] = hasRoundsCol && Array.isArray(row.rounds) ? row.rounds : [];
            let dirtyRounds = false;
            const nextRounds = roundsArr.map((r) => {
              const roundKey = `ext-round:${row.id}:${r.id}`;
              const remote = taskStatusMap.get(roundKey);
              if (!remote) return r;
              const localDone = Boolean(r.completed);
              if (remote.completed !== localDone && isGoogleNewer(remote.googleUpdatedAt, r.updatedAt || row.updated_at)) {
                dirtyRounds = true;
                updatedExternal += 1;
                changes.push({
                  id: roundKey,
                  type: "external",
                  completed: remote.completed,
                  title: r.name || "",
                });
                return {
                  ...r,
                  completed: remote.completed,
                  updatedAt: nowIso,
                };
              }
              return r;
            });

            if (dirtyTasks || dirtyRounds) {
              const updatePayload: Record<string, unknown> = { updated_at: nowIso };
              if (dirtyTasks) updatePayload.tasks = nextTasks;
              if (dirtyRounds) {
                updatePayload.rounds = nextRounds;
                if (row.category === "competition") {
                  const activeRound = getCompetitionActiveRound(nextRounds);
                  updatePayload.deadline = activeRound?.round.deadline || null;
                }
              }
              await supabase
                .from("external_activities")
                .update(updatePayload)
                .eq("id", row.id);
            }
          }
        }
      }

      return NextResponse.json({
        success: true,
        type: "pull-completions",
        updatedPersonal,
        updatedGroup,
        updatedExternal,
        totalUpdated: updatedPersonal + updatedGroup + updatedExternal,
        changes,
      });
    }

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
          participationMode: row.participation_mode || "individual",
          status: row.status || "active",
          deadline: row.deadline || undefined,
          rounds: Array.isArray(row.rounds) ? row.rounds : [],
          organizer: row.organizer || undefined,
          driveUrl: row.drive_url || undefined,
          referenceUrl: row.reference_url || undefined,
          notes: row.notes || undefined,
          members: Array.isArray(row.members) ? row.members : [],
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

    // Lấy hồ sơ người dùng (full_name, student_id) để lọc chính xác nhiệm vụ nhóm của "Tôi"
    let userProfile: { fullName?: string; studentId?: string } | null = null;
    try {
      const { data: prof } = await supabase
        .from("user_profiles")
        .select("full_name, student_id")
        .eq("id", user.id)
        .maybeSingle();
      if (prof) {
        userProfile = {
          fullName: prof.full_name || user.user_metadata?.full_name || undefined,
          studentId: prof.student_id || undefined,
        };
      } else if (user.user_metadata?.full_name) {
        userProfile = { fullName: user.user_metadata.full_name };
      }
    } catch {
      if (user.user_metadata?.full_name) {
        userProfile = { fullName: user.user_metadata.full_name };
      }
    }

    const result = await syncAllTasksToGoogle(
      accessToken,
      personalTasks,
      groups,
      subjects,
      externalActivities,
      userProfile
    );

    return NextResponse.json({
      success: true,
      type: "all",
      personal: {
        targetList: "My Tasks",
        ...result.personal,
      },
      group: {
        targetList: "My Tasks",
        ...result.group,
      },
      external: {
        targetList: "My Tasks",
        ...result.external,
      },
      total: result.total,
      totalDeleted: result.totalDeleted,
    });
  } catch (error: any) {
    console.error("Lỗi thực thi API Google Tasks Sync:", error);
    const msg = String(error?.message || "");

    if (isGoogleTokenRevokedError(error)) {
      return NextResponse.json(
        {
          error:
            "Phiên kết nối Google đã hết hạn hoặc bị thu hồi. Bấm 'Kết nối lại' để gia hạn.",
          rawError: msg,
          needsReauth: true,
        },
        { status: 401 }
      );
    }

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
