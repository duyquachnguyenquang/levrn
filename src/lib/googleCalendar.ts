/**
 * LEVRN Google Calendar Integration Engine
 * Quản lý đồng bộ 2 chiều thời gian thực giữa LEVRN và Google Calendar qua Google Calendar API v3
 */

import { Subject, GoogleCalendarIntegration } from "./types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { generateSubjectSessions, ResolvedClassSession } from "./scheduleUtils";

const GOOGLE_CLIENT_ID =
  process.env.GOOGLE_CLIENT_ID ||
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "";
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";
const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v2/userinfo";
const GCAL_BASE_URL = "https://www.googleapis.com/calendar/v3";

const SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/tasks",
  "https://www.googleapis.com/auth/drive.readonly",
].join(" ");

const RRULE_DAY_MAP: Record<number, string> = {
  0: "SU",
  1: "MO",
  2: "TU",
  3: "WE",
  4: "TH",
  5: "FR",
  6: "SA",
};

/**
 * Tạo URL ủy quyền OAuth 2.0 chuyển hướng người dùng sang trang Google
 */
export function getGoogleOAuthUrl(state?: string, customRedirectUri?: string): string {
  if (!GOOGLE_CLIENT_ID) {
    throw new Error(
      "Chưa cấu hình GOOGLE_CLIENT_ID. Vui lòng thêm biến môi trường GOOGLE_CLIENT_ID trong cài đặt hosting (Vercel)."
    );
  }

  const redirectUri = customRedirectUri || `${APP_URL}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPES,
    access_type: "offline",
    prompt: "consent", // Bắt buộc để luôn cấp refresh_token
    include_granted_scopes: "true",
    ...(state ? { state } : {}),
  });

  return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
}

/**
 * Trao đổi Authorization Code lấy Access Token và Refresh Token
 */
export async function exchangeCodeForTokens(code: string, customRedirectUri?: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  email?: string;
}> {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    throw new Error(
      "Chưa cấu hình GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET trên môi trường Production. Vui lòng thêm hai biến môi trường này trong phần Settings -> Environment Variables của Vercel/Hosting."
    );
  }

  const redirectUri = customRedirectUri || `${APP_URL}/api/auth/google/callback`;
  const params = new URLSearchParams({
    code,
    client_id: GOOGLE_CLIENT_ID,
    client_secret: GOOGLE_CLIENT_SECRET,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });

  const response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  const data = await response.json();
  if (!response.ok) {
    let msg = data.error_description || data.error || "Không thể lấy token từ Google";
    if (msg.includes("Could not determine client ID from request") || msg.includes("invalid_client")) {
      msg = "Chưa cấu hình đúng biến môi trường GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET trên Production (Vercel).";
    }
    throw new Error(msg);
  }

  let email: string | undefined = undefined;
  try {
    const userRes = await fetch(GOOGLE_USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    if (userRes.ok) {
      const userData = await userRes.json();
      email = userData.email;
    }
  } catch {}

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: data.expires_in,
    email,
  };
}

export const GOOGLE_TOKEN_REVOKED_CODE = "GOOGLE_TOKEN_EXPIRED_OR_REVOKED";

export function isGoogleTokenRevokedError(errOrMsg: unknown): boolean {
  const raw =
    typeof errOrMsg === "string"
      ? errOrMsg
      : errOrMsg instanceof Error
      ? errOrMsg.message
      : String((errOrMsg as any)?.message || errOrMsg || "");
  const lower = raw.toLowerCase();
  return (
    raw.includes(GOOGLE_TOKEN_REVOKED_CODE) ||
    lower.includes("invalid_grant") ||
    lower.includes("expired or revoked") ||
    lower.includes("token has been revoked") ||
    lower.includes("token has been expired")
  );
}

/**
 * Làm mới Access Token khi đã hết hạn bằng Refresh Token
 */
export async function refreshAccessToken(refreshToken: string): Promise<{
  accessToken: string;
  expiresIn: number;
}> {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    throw new Error(
      "Chưa cấu hình biến môi trường GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET trên Production. Vui lòng thêm hai biến này vào Settings -> Environment Variables của Vercel."
    );
  }

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    client_secret: GOOGLE_CLIENT_SECRET,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  const data = await response.json();
  if (!response.ok) {
    let msg = data.error_description || data.error || "Không thể làm mới token Google";
    if (data.error === "invalid_grant" || isGoogleTokenRevokedError(msg)) {
      throw new Error(
        `${GOOGLE_TOKEN_REVOKED_CODE}: Phiên kết nối Google đã hết hạn hoặc bị thu hồi. Vui lòng kết nối lại Google.`
      );
    }
    if (msg.includes("Could not determine client ID from request") || msg.includes("invalid_client")) {
      msg = "Chưa cấu hình biến môi trường GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET trên Production. Vui lòng thêm hai biến này trong phần Settings -> Environment Variables của Vercel.";
    }
    throw new Error(msg);
  }

  return {
    accessToken: data.access_token,
    expiresIn: data.expires_in,
  };
}

/**
 * Lấy Access Token còn hiệu lực từ integration, tự động refresh nếu hết hạn
 */
export async function getValidAccessToken(
  integration: GoogleCalendarIntegration,
  dbClient?: SupabaseClient | null
): Promise<string> {
  const now = new Date().getTime();
  const expiryTime = integration.tokenExpiry ? new Date(integration.tokenExpiry).getTime() : 0;

  // Nếu token còn hơn 5 phút thì dùng tiếp
  if (expiryTime - now > 5 * 60 * 1000) {
    return integration.accessToken;
  }

  // Nếu sắp hoặc đã hết hạn, gọi làm mới token
  const refreshed = await refreshAccessToken(integration.refreshToken);
  const newExpiry = new Date(Date.now() + refreshed.expiresIn * 1000).toISOString();

  const client = dbClient || supabase;
  if (client) {
    await client
      .from("google_calendar_integrations")
      .update({
        access_token: refreshed.accessToken,
        token_expiry: newExpiry,
        updated_at: new Date().toISOString(),
      })
      .eq("id", integration.id);
  }

  return refreshed.accessToken;
}

/**
 * Kiểm tra hoặc tạo mới Lịch con riêng biệt "LEVRN - Lịch học" trên Google Calendar
 */
export async function ensureLevrnCalendar(accessToken: string): Promise<string> {
  // 1. Kiểm tra danh sách calendar hiện có
  const listRes = await fetch(`${GCAL_BASE_URL}/users/me/calendarList`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (listRes.ok) {
    const listData = await listRes.json();
    const existing = listData.items?.find(
      (c: any) => c.summary === "LEVRN - Lịch học"
    );
    if (existing && !existing.deleted) {
      return existing.id;
    }
  }

  // 2. Tạo mới lịch con nếu chưa có
  const createRes = await fetch(`${GCAL_BASE_URL}/calendars`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      summary: "LEVRN - Lịch học",
      description: "Lịch học tự động đồng bộ từ LEVRN Study Suite",
      timeZone: "Asia/Ho_Chi_Minh",
    }),
  });

  if (!createRes.ok) {
    const err = await createRes.json();
    throw new Error(err.error?.message || "Không thể tạo Calendar trên Google");
  }

  const createdData = await createRes.json();
  return createdData.id;
}

/**
 * Chuyển đổi một buổi học thực tế (ResolvedClassSession) thành đối tượng Event của Google Calendar API
 */
export function buildGoogleCalendarSessionEvent(
  subject: Subject,
  session: ResolvedClassSession
): any {
  const summary = `[${subject.code}] ${subject.name}`;

  const descriptionParts: string[] = [];
  if (session.isException) {
    const label = session.exceptionType === "extra" ? "Buổi học bù / tăng cường" : "Buổi đổi lịch";
    descriptionParts.push(
      session.exceptionNote ? `${label}: ${session.exceptionNote}` : label
    );
  }
  if (subject.category) descriptionParts.push(`Phân loại: ${subject.category}`);
  if (subject.credits !== undefined && subject.credits !== null) {
    descriptionParts.push(`Số tín chỉ: ${subject.credits}`);
  }
  if (subject.instructor) descriptionParts.push(`Giảng viên: ${subject.instructor}`);
  if (subject.courseUrl) descriptionParts.push(`Trang LMS: ${subject.courseUrl}`);
  if (subject.driveUrl) descriptionParts.push(`Google Drive: ${subject.driveUrl}`);
  if (subject.note) descriptionParts.push(`Ghi chú: ${subject.note}`);
  descriptionParts.push(`\nĐồng bộ tự động bởi LEVRN Study Suite`);

  const room = session.room || subject.room;
  const campus = session.campus || subject.campus;
  const locationParts: string[] = [];
  if (room) locationParts.push(`Phòng ${room}`);
  if (campus) locationParts.push(campus);
  const location = locationParts.join(", ");

  const startTimeStr = session.startTime || subject.startTime || "07:30";
  const endTimeStr = session.endTime || subject.endTime || "10:30";
  const [startHour, startMin] = startTimeStr.split(":").map(Number);
  const [endHour, endMin] = endTimeStr.split(":").map(Number);

  const sh = String(isNaN(startHour) ? 7 : startHour).padStart(2, "0");
  const sm = String(isNaN(startMin) ? 30 : startMin).padStart(2, "0");
  const eh = String(isNaN(endHour) ? 10 : endHour).padStart(2, "0");
  const em = String(isNaN(endMin) ? 30 : endMin).padStart(2, "0");

  const startDateTime = `${session.dateStr}T${sh}:${sm}:00+07:00`;
  const endDateTime = `${session.dateStr}T${eh}:${em}:00+07:00`;

  return {
    summary,
    description: descriptionParts.join("\n"),
    location,
    start: {
      dateTime: startDateTime,
      timeZone: "Asia/Ho_Chi_Minh",
    },
    end: {
      dateTime: endDateTime,
      timeZone: "Asia/Ho_Chi_Minh",
    },
    extendedProperties: {
      private: {
        levrnManaged: "true",
        levrnSubjectId: subject.id,
        levrnDate: session.dateStr,
      },
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: "popup", minutes: 30 },
        { method: "popup", minutes: 10 },
      ],
    },
  };
}

/**
 * Chạy các tác vụ bất đồng bộ theo từng batch nhỏ để tránh Google Calendar API rate limit
 */
function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Gọi Google Calendar API có tự động retry khi gặp Rate Limit (403/429/503)
 */
async function fetchGoogleWithRetry(
  url: string,
  init: RequestInit,
  maxRetries = 4
): Promise<Response> {
  let attempt = 0;
  while (true) {
    const res = await fetch(url, init);
    if (res.status === 429 || res.status === 503 || res.status === 403) {
      let shouldRetry = res.status === 429 || res.status === 503;
      if (res.status === 403) {
        const cloned = res.clone();
        const errBody = await cloned.json().catch(() => ({}));
        const reason = errBody?.error?.errors?.[0]?.reason || "";
        shouldRetry =
          reason === "rateLimitExceeded" ||
          reason === "userRateLimitExceeded" ||
          reason === "quotaExceeded";
      }
      if (shouldRetry && attempt < maxRetries) {
        const delayMs = 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 150);
        await sleep(delayMs);
        attempt++;
        continue;
      }
    }
    return res;
  }
}

async function runInBatches<T, R>(
  items: T[],
  batchSize: number,
  fn: (item: T) => Promise<R>,
  delayBetweenBatchesMs = 150
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(fn));
    results.push(...batchResults);
    if (delayBetweenBatchesMs > 0 && i + batchSize < items.length) {
      await sleep(delayBetweenBatchesMs);
    }
  }
  return results;
}

interface ExistingLevrnEvent {
  id: string;
  subjectId?: string;
  summary: string;
  location: string;
  startMs: number | null;
  endMs: number | null;
  hasRecurrence: boolean;
}

function makeEventFingerprint(
  subjectId: string,
  summary: string,
  location: string,
  startMs: number | null,
  endMs: number | null
): string {
  return `${subjectId}|${summary}|${location || ""}|${startMs ?? ""}|${endMs ?? ""}`;
}

/**
 * Liệt kê chi tiết toàn bộ sự kiện do LEVRN quản lý trên lịch con "LEVRN - Lịch học"
 */
async function listDetailedLevrnEventsOnCalendar(
  accessToken: string,
  calendarId: string
): Promise<ExistingLevrnEvent[]> {
  const events: ExistingLevrnEvent[] = [];
  let pageToken: string | undefined = undefined;

  do {
    const params = new URLSearchParams({
      maxResults: "250",
      singleEvents: "false",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const res = await fetchGoogleWithRetry(
      `${GCAL_BASE_URL}/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!res.ok) break;
    const data = await res.json();
    const items: any[] = data.items || [];

    for (const ev of items) {
      if (!ev?.id || ev.status === "cancelled") continue;
      const priv = ev.extendedProperties?.private;
      const isLevrnEvent =
        priv?.levrnManaged === "true" ||
        Boolean(priv?.levrnSubjectId) ||
        (typeof ev.description === "string" &&
          ev.description.includes("Đồng bộ tự động bởi LEVRN Study Suite"));

      if (!isLevrnEvent) continue;

      const startRaw = ev.start?.dateTime || ev.start?.date;
      const endRaw = ev.end?.dateTime || ev.end?.date;
      const startMs = startRaw ? Date.parse(startRaw) : NaN;
      const endMs = endRaw ? Date.parse(endRaw) : NaN;

      events.push({
        id: ev.id,
        subjectId: priv?.levrnSubjectId,
        summary: ev.summary || "",
        location: ev.location || "",
        startMs: Number.isNaN(startMs) ? null : startMs,
        endMs: Number.isNaN(endMs) ? null : endMs,
        hasRecurrence: Array.isArray(ev.recurrence) && ev.recurrence.length > 0,
      });
    }

    pageToken = data.nextPageToken;
  } while (pageToken);

  return events;
}

/**
 * Liệt kê toàn bộ sự kiện do LEVRN quản lý trên lịch con "LEVRN - Lịch học"
 * (lọc theo subjectId nếu truyền vào; bao gồm cả các sự kiện RRULE cũ có chữ ký LEVRN)
 */
async function listLevrnEventsOnCalendar(
  accessToken: string,
  calendarId: string,
  subjectFilter?: { id: string; code: string; name: string; googleEventId?: string }
): Promise<string[]> {
  const eventIds = new Set<string>();
  let pageToken: string | undefined = undefined;
  const legacyPrefix = subjectFilter ? `[${subjectFilter.code}] ${subjectFilter.name}` : "";

  do {
    const params = new URLSearchParams({
      maxResults: "250",
      singleEvents: "false",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const res = await fetch(
      `${GCAL_BASE_URL}/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!res.ok) break;
    const data = await res.json();
    const items: any[] = data.items || [];

    for (const ev of items) {
      if (!ev?.id || ev.status === "cancelled") continue;
      const priv = ev.extendedProperties?.private;
      const isLevrnEvent =
        priv?.levrnManaged === "true" ||
        Boolean(priv?.levrnSubjectId) ||
        (typeof ev.description === "string" &&
          ev.description.includes("Đồng bộ tự động bởi LEVRN Study Suite"));

      if (subjectFilter) {
        const matchesSubject =
          priv?.levrnSubjectId === subjectFilter.id ||
          (subjectFilter.googleEventId && ev.id === subjectFilter.googleEventId) ||
          (isLevrnEvent && ev.summary === legacyPrefix);
        if (matchesSubject) {
          eventIds.add(ev.id);
        }
      } else if (isLevrnEvent) {
        eventIds.add(ev.id);
      }
    }

    pageToken = data.nextPageToken;
  } while (pageToken);

  if (subjectFilter?.googleEventId) {
    eventIds.add(subjectFilter.googleEventId);
  }

  return Array.from(eventIds);
}

/**
 * Xoá một sự kiện đơn lẻ trên Google Calendar (có tự động retry khi gặp rate limit)
 */
async function deleteSingleEvent(
  accessToken: string,
  calendarId: string,
  eventId: string
): Promise<boolean> {
  try {
    const res = await fetchGoogleWithRetry(
      `${GCAL_BASE_URL}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    return res.status === 204 || res.status === 404 || res.status === 410;
  } catch (e) {
    console.error("Lỗi khi xoá sự kiện khỏi Google Calendar:", e);
    return false;
  }
}

/**
 * Đẩy một môn học lên Google Calendar theo ĐÚNG từng buổi học thực tế
 * (đã áp dụng weeklySlots, fromWeek/toWeek và toàn bộ scheduleExceptions: nghỉ, đổi lịch, học bù)
 */
export async function syncSubjectToGoogleCalendar(
  accessToken: string,
  calendarId: string,
  subject: Subject,
  skipCleanup = false
): Promise<{ eventId: string; htmlLink?: string; syncedCount: number }> {
  // 1. Dọn sạch toàn bộ sự kiện cũ (cả RRULE cũ lẫn các buổi cũ) của môn học này
  if (!skipCleanup) {
    const oldIds = await listLevrnEventsOnCalendar(accessToken, calendarId, {
      id: subject.id,
      code: subject.code,
      name: subject.name,
      googleEventId: subject.googleEventId,
    });
    if (oldIds.length > 0) {
      await runInBatches(oldIds, 8, (id) => deleteSingleEvent(accessToken, calendarId, id), 50);
    }
  }

  // 2. Sinh danh sách buổi học thực tế giống hệt trang Lịch học LEVRN và khử trùng lặp ngày + giờ
  const rawSessions = generateSubjectSessions(subject);
  const seenKeys = new Set<string>();
  const sessions = rawSessions.filter((s) => {
    const key = `${s.dateStr}_${s.startTime || ""}_${s.endTime || ""}`;
    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    return true;
  });

  if (sessions.length === 0) {
    return { eventId: "", syncedCount: 0 };
  }

  // 3. Tạo sự kiện cho từng buổi học thực tế theo batch nhanh (có retry nếu gặp rate limit)
  const created = await runInBatches(
    sessions,
    8,
    async (session) => {
      const eventPayload = buildGoogleCalendarSessionEvent(subject, session);
      const insertRes = await fetchGoogleWithRetry(
        `${GCAL_BASE_URL}/calendars/${encodeURIComponent(calendarId)}/events`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(eventPayload),
        }
      );

      if (!insertRes.ok) {
        const err = await insertRes.json().catch(() => ({}));
        console.error(
          `Lỗi tạo sự kiện ${subject.code} (${session.dateStr}):`,
          err.error?.message || insertRes.status
        );
        return null;
      }

      const newEvent = await insertRes.json();
      return { id: newEvent.id as string, htmlLink: newEvent.htmlLink as string | undefined };
    },
    50
  );

  const validCreated = created.filter(
    (c): c is { id: string; htmlLink: string | undefined } => c !== null
  );

  return {
    eventId: validCreated[0]?.id || "",
    htmlLink: validCreated[0]?.htmlLink,
    syncedCount: validCreated.length,
  };
}

/**
 * Xoá toàn bộ sự kiện của một môn học khỏi Google Calendar
 */
export async function deleteSubjectFromGoogleCalendar(
  accessToken: string,
  calendarId: string,
  googleEventId?: string,
  subjectFilter?: { id: string; code: string; name: string }
): Promise<boolean> {
  try {
    const idsToDelete = subjectFilter
      ? await listLevrnEventsOnCalendar(accessToken, calendarId, {
          ...subjectFilter,
          googleEventId,
        })
      : googleEventId
      ? [googleEventId]
      : [];

    if (idsToDelete.length === 0) return true;
    await runInBatches(idsToDelete, 8, (id) => deleteSingleEvent(accessToken, calendarId, id), 50);
    return true;
  } catch (e) {
    console.error("Lỗi khi xoá sự kiện khỏi Google Calendar:", e);
    return false;
  }
}

/**
 * Đồng bộ tăng dần (Incremental Diff Sync) toàn bộ môn học lên Google Calendar:
 * - So sánh sự kiện đang có trên Google Calendar với lịch thực tế hiện tại
 * - Giữ nguyên các buổi không thay đổi (0 API calls), chỉ xóa buổi thừa và tạo buổi mới/thay đổi
 * - Rút thời gian đồng bộ từ ~3 phút xuống chỉ còn 1-4 giây
 */
export async function syncAllSubjectsToGoogle(
  accessToken: string,
  calendarId: string,
  subjects: Subject[],
  dbClient?: SupabaseClient | null
): Promise<Array<{ subjectId: string; googleEventId: string }>> {
  const results: Array<{ subjectId: string; googleEventId: string }> = [];
  const client = dbClient || supabase;

  // 1. Lấy danh sách sự kiện LEVRN hiện có trên Google Calendar (chỉ 1-2 GET requests)
  const existingEvents = await listDetailedLevrnEventsOnCalendar(accessToken, calendarId);

  // Gom nhóm sự kiện hiện có theo fingerprint (bỏ qua các sự kiện RRULE cũ để xóa sạch)
  const existingByFp = new Map<string, ExistingLevrnEvent[]>();
  const staleIds: string[] = [];

  for (const ev of existingEvents) {
    if (ev.hasRecurrence || !ev.subjectId) {
      staleIds.push(ev.id);
      continue;
    }
    const fp = makeEventFingerprint(
      ev.subjectId,
      ev.summary,
      ev.location,
      ev.startMs,
      ev.endMs
    );
    const list = existingByFp.get(fp) || [];
    list.push(ev);
    existingByFp.set(fp, list);
  }

  // 2. Tính tập sự kiện mong muốn cho tất cả môn đang bật syncToGoogle
  const toCreate: Array<{
    subjectId: string;
    payload: ReturnType<typeof buildGoogleCalendarSessionEvent>;
  }> = [];
  const subjectKeptEventId = new Map<string, string>();
  const disabledSubjects: Subject[] = [];

  for (const subject of subjects) {
    if (subject.syncToGoogle === false) {
      disabledSubjects.push(subject);
      continue;
    }

    const rawSessions = generateSubjectSessions(subject);
    const seenKeys = new Set<string>();
    const sessions = rawSessions.filter((s) => {
      const key = `${s.dateStr}_${s.startTime || ""}_${s.endTime || ""}`;
      if (seenKeys.has(key)) return false;
      seenKeys.add(key);
      return true;
    });

    for (const session of sessions) {
      const payload = buildGoogleCalendarSessionEvent(subject, session);
      const startMs = Date.parse(payload.start.dateTime);
      const endMs = Date.parse(payload.end.dateTime);
      const fp = makeEventFingerprint(
        subject.id,
        payload.summary,
        payload.location,
        Number.isNaN(startMs) ? null : startMs,
        Number.isNaN(endMs) ? null : endMs
      );

      const matching = existingByFp.get(fp);
      if (matching && matching.length > 0) {
        // Sự kiện đã khớp 100% trên Google Calendar -> giữ lại, không cần xóa/tạo lại
        const kept = matching.shift()!;
        if (!subjectKeptEventId.has(subject.id)) {
          subjectKeptEventId.set(subject.id, kept.id);
        }
      } else {
        toCreate.push({ subjectId: subject.id, payload });
      }
    }
  }

  // Mọi sự kiện còn dư trong existingByFp đều là sự kiện cũ/đã hủy/đã đổi giờ -> đưa vào danh sách xóa
  for (const leftovers of existingByFp.values()) {
    for (const ev of leftovers) {
      staleIds.push(ev.id);
    }
  }

  // 3. Xóa sự kiện thừa và tạo sự kiện mới theo batch nhanh
  if (staleIds.length > 0) {
    await runInBatches(
      staleIds,
      8,
      (id) => deleteSingleEvent(accessToken, calendarId, id),
      50
    );
  }

  const createdBySubject = new Map<string, string>();
  if (toCreate.length > 0) {
    const createdResults = await runInBatches(
      toCreate,
      8,
      async (item) => {
        const insertRes = await fetchGoogleWithRetry(
          `${GCAL_BASE_URL}/calendars/${encodeURIComponent(calendarId)}/events`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(item.payload),
          }
        );
        if (!insertRes.ok) return null;
        const newEvent = await insertRes.json();
        return { subjectId: item.subjectId, eventId: newEvent.id as string };
      },
      50
    );

    for (const r of createdResults) {
      if (r && r.eventId && !createdBySubject.has(r.subjectId)) {
        createdBySubject.set(r.subjectId, r.eventId);
      }
    }
  }

  // 4. Cập nhật google_event_id trong DB cho các môn thay đổi (chạy song song)
  const dbUpdates: Promise<unknown>[] = [];
  for (const subject of disabledSubjects) {
    if (subject.googleEventId && client) {
      dbUpdates.push(
        Promise.resolve(
          client.from("subjects").update({ google_event_id: null }).eq("id", subject.id)
        )
      );
    }
  }

  for (const subject of subjects) {
    if (subject.syncToGoogle === false) continue;
    const eventId =
      subjectKeptEventId.get(subject.id) || createdBySubject.get(subject.id) || "";
    results.push({ subjectId: subject.id, googleEventId: eventId });
    if (client && (eventId || null) !== (subject.googleEventId || null)) {
      dbUpdates.push(
        Promise.resolve(
          client
            .from("subjects")
            .update({ google_event_id: eventId || null })
            .eq("id", subject.id)
        )
      );
    }
  }

  if (dbUpdates.length > 0) {
    await Promise.all(dbUpdates);
  }

  return results;
}
