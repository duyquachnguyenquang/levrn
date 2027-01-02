import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getValidAccessToken,
  isGoogleTokenRevokedError,
} from "@/lib/googleCalendar";
import { getAuthenticatedSupabase } from "@/lib/supabaseServer";
import { GoogleCalendarIntegration } from "@/lib/types";

const FOLDER_MIME_TYPE = "application/vnd.google-apps.folder";

/**
 * Trích xuất Folder ID từ nhiều định dạng đường dẫn Google Drive khác nhau
 */
function extractDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Nếu truyền thẳng ID (không phải URL)
  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed)) {
    return trimmed;
  }

  // https://drive.google.com/drive/folders/<ID> hoặc /drive/u/0/folders/<ID>
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) return folderMatch[1];

  // https://drive.google.com/open?id=<ID> hoặc ?id=<ID>
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) return idParamMatch[1];

  return null;
}

async function getUserIntegration(
  supabase: SupabaseClient,
  userId: string
): Promise<GoogleCalendarIntegration | null> {
  const { data, error } = await supabase
    .from("google_calendar_integrations")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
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

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  webViewLink: string;
  isFolder: boolean;
  modifiedTime?: string;
}

/**
 * GET /api/drive/files?folderUrl=... hoặc ?folderId=...
 * Liệt kê danh sách file và thư mục con bên trong thư mục Google Drive của môn học
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedSupabase(request);
    if (!auth) {
      return NextResponse.json(
        {
          files: [],
          needsGoogleAuth: true,
          error: "Vui lòng đăng nhập để truy cập Google Drive.",
        },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const rawFolder = searchParams.get("folderId") || searchParams.get("folderUrl") || "";
    const folderId = extractDriveFolderId(rawFolder);

    if (!folderId) {
      return NextResponse.json(
        {
          files: [],
          error: "Đường dẫn Google Drive của môn học không phải là thư mục hợp lệ.",
        },
        { status: 400 }
      );
    }

    const integration = await getUserIntegration(auth.supabase, auth.user.id);
    if (!integration) {
      return NextResponse.json({
        files: [],
        needsGoogleAuth: true,
        error: "Chưa kết nối tài khoản Google. Vui lòng cấp quyền Google Drive.",
      });
    }

    const accessToken = await getValidAccessToken(integration, auth.supabase);

    const query = `'${folderId}' in parents and trashed = false`;
    const params = new URLSearchParams({
      q: query,
      fields: "files(id,name,mimeType,webViewLink,modifiedTime)",
      orderBy: "folder,name",
      pageSize: "100",
      supportsAllDrives: "true",
      includeItemsFromAllDrives: "true",
    });

    const driveRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      }
    );

    if (driveRes.status === 401 || driveRes.status === 403) {
      const errBody = await driveRes.json().catch(() => ({}));
      const reason = errBody?.error?.errors?.[0]?.reason || "";
      const rawMessage = errBody?.error?.message || "";
      const lowerMsg = rawMessage.toLowerCase();

      // Trường hợp chưa bật Google Drive API trong Google Cloud Console
      const isApiDisabled =
        reason === "accessNotConfigured" ||
        lowerMsg.includes("has not been used in project") ||
        lowerMsg.includes("is disabled");

      if (isApiDisabled) {
        return NextResponse.json({
          files: [],
          needsGoogleAuth: false,
          error:
            "Google Drive API chưa được bật trên Google Cloud Console. Hãy vào Google Cloud Console -> APIs & Services -> Enable 'Google Drive API'.",
        });
      }

      const isScopeIssue =
        driveRes.status === 401 ||
        reason === "insufficientPermissions" ||
        lowerMsg.includes("insufficient");

      return NextResponse.json({
        files: [],
        needsGoogleAuth: isScopeIssue,
        error: isScopeIssue
          ? `Tài khoản Google chưa có quyền đọc Google Drive (${reason || driveRes.status}). Bấm cấp quyền để kết nối.`
          : rawMessage || "Không có quyền truy cập thư mục Google Drive này.",
      });
    }

    if (!driveRes.ok) {
      const errBody = await driveRes.json().catch(() => ({}));
      return NextResponse.json(
        {
          files: [],
          error: errBody?.error?.message || "Không thể tải danh sách tệp từ Google Drive.",
        },
        { status: driveRes.status }
      );
    }

    const data = await driveRes.json();
    const files: DriveFileItem[] = (data.files || []).map((f: any) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType || "",
      webViewLink:
        f.webViewLink ||
        (f.mimeType === FOLDER_MIME_TYPE
          ? `https://drive.google.com/drive/folders/${f.id}`
          : `https://drive.google.com/file/d/${f.id}/view`),
      isFolder: f.mimeType === FOLDER_MIME_TYPE,
      modifiedTime: f.modifiedTime,
    }));

    return NextResponse.json({
      folderId,
      files,
      needsGoogleAuth: false,
    });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách file Google Drive:", error);
    if (isGoogleTokenRevokedError(error)) {
      return NextResponse.json({
        files: [],
        needsGoogleAuth: true,
        needsReauth: true,
        error: "Phiên kết nối Google đã hết hạn hoặc bị thu hồi. Bấm cấp quyền để kết nối lại.",
      });
    }
    return NextResponse.json(
      {
        files: [],
        error: error.message || "Lỗi kết nối Google Drive.",
      },
      { status: 500 }
    );
  }
}
