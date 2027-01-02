"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";
import {
  getSupabaseAuthHeaders,
  prepareGoogleOAuthCookie,
} from "@/lib/authHeaders";
import { supabase } from "@/lib/supabase";

async function redirectToGoogleReconnect() {
  await prepareGoogleOAuthCookie();
  const returnUrl =
    typeof window !== "undefined"
      ? `${window.location.pathname}${window.location.search}`
      : "/dashboard";
  window.location.href = `/api/auth/google?returnUrl=${encodeURIComponent(returnUrl)}`;
}

function showGoogleReauthToast(message?: string) {
  toast.error(
    message || "Phiên kết nối Google đã hết hạn hoặc bị thu hồi",
    {
      duration: 10000,
      action: {
        label: "Kết nối lại",
        onClick: () => {
          void redirectToGoogleReconnect();
        },
      },
    }
  );
}

export const GOOGLE_SCHEDULE_CHANGED_EVENT = "levrn_google_schedule_changed";
export const GOOGLE_TASKS_CHANGED_EVENT = "levrn_google_tasks_changed";
export const GOOGLE_PULLED_EVENT = "levrn_google_pulled";

/**
 * Phát tín hiệu khi lịch học / môn học thay đổi để tự động đẩy ngầm lên Google Calendar (debounce 1.5s)
 */
export function notifyGoogleScheduleChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(GOOGLE_SCHEDULE_CHANGED_EVENT));
  }
}

/**
 * Phát tín hiệu khi nhiệm vụ (Cá nhân / Nhóm / Ngoài) thay đổi để tự động đẩy ngầm lên Google Tasks (debounce 1.5s)
 */
export function notifyGoogleTasksChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(GOOGLE_TASKS_CHANGED_EVENT));
  }
}

interface SyncStatus {
  connected: boolean;
  isSyncEnabled: boolean;
  email: string | null;
}

const PULL_THROTTLE_MS = 5_000;
const PULL_INTERVAL_MS = 60_000;
const PUSH_DEBOUNCE_MS = 1_500;

/**
 * Hook quản lý đồng bộ Google Calendar & Google Tasks:
 * - Tự động kiểm tra kết nối
 * - Cung cấp syncAllNow() cho nút đồng bộ 1 chạm trên Dashboard (kéo 2 chiều + đẩy cả Calendar & Tasks)
 */
export function useGoogleUnifiedSync() {
  const [status, setStatus] = useState<SyncStatus>({
    connected: false,
    isSyncEnabled: false,
    email: null,
  });
  const [isSyncing, setIsSyncing] = useState(false);

  const checkStatus = useCallback(async () => {
    try {
      const authHeaders = await getSupabaseAuthHeaders();
      const res = await fetch("/api/calendar/google/sync", {
        headers: authHeaders,
      });
      if (!res.ok) return;
      const data = await res.json();
      setStatus({
        connected: Boolean(data.connected),
        isSyncEnabled: Boolean(data.isSyncEnabled ?? true),
        email: data.email || null,
      });
    } catch {
      // ignore network error
    }
  }, []);

  useEffect(() => {
    checkStatus();
    const authSub = supabase?.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) {
        checkStatus();
      }
    });
    return () => {
      authSub?.data?.subscription?.unsubscribe();
    };
  }, [checkStatus]);

  /**
   * Đồng bộ hợp nhất 1 chạm:
   * 1. Kéo trạng thái hoàn thành 2 chiều từ Google Tasks / Google Calendar về LEVRN
   * 2. Đẩy toàn bộ Lịch học (Calendar) + Nhiệm vụ (Tasks) lên Google song song
   */
  const syncAllNow = useCallback(async (): Promise<{
    connected: boolean;
    success: boolean;
    pulledCount?: number;
  }> => {
    if (isSyncing) {
      return { connected: true, success: true };
    }

    setIsSyncing(true);
    try {
      const authHeaders = await getSupabaseAuthHeaders();
      const jsonHeaders = {
        ...authHeaders,
        "Content-Type": "application/json",
      };

      // Nếu state cục bộ chưa kịp cập nhật connected, kiểm tra lại 1 lần nhanh với server
      let isNowConnected = status.connected;
      if (!isNowConnected) {
        const statusRes = await fetch("/api/calendar/google/sync", {
          headers: authHeaders,
        });
        if (statusRes.ok) {
          const sData = await statusRes.json();
          isNowConnected = Boolean(sData.connected);
          setStatus({
            connected: isNowConnected,
            isSyncEnabled: Boolean(sData.isSyncEnabled ?? true),
            email: sData.email || null,
          });
        }
      }

      if (!isNowConnected) {
        return { connected: false, success: false };
      }

      // Bước 1: Kéo hoàn thành 2 chiều từ Google về trước để không ghi đè mất tick trên Google
      let pulledCount = 0;
      const pullRes = await fetch("/api/tasks/google/sync", {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ action: "pull-completions" }),
      });
      if (pullRes.ok) {
        const pullData = await pullRes.json();
        pulledCount = Number(pullData.totalUpdated || 0);
      }

      // Bước 2: Đẩy song song Lịch học + Nhiệm vụ lên Google
      const [calRes, taskRes] = await Promise.all([
        fetch("/api/calendar/google/sync", {
          method: "POST",
          headers: jsonHeaders,
          body: JSON.stringify({ action: "sync-all" }),
        }),
        fetch("/api/tasks/google/sync", {
          method: "POST",
          headers: jsonHeaders,
          body: JSON.stringify({ action: "sync-all" }),
        }),
      ]);

      if (pulledCount > 0 && typeof window !== "undefined") {
        window.dispatchEvent(new Event(GOOGLE_PULLED_EVENT));
      }

      if (!calRes.ok && !taskRes.ok) {
        const err = await taskRes.json().catch(() => ({}));
        const calErr = await calRes.json().catch(() => ({}));
        if (err.needsReauth || calErr.needsReauth) {
          showGoogleReauthToast(err.error || calErr.error);
        } else {
          toast.error(err.error || calErr.error || "Không thể đồng bộ Google");
        }
        return { connected: true, success: false };
      }

      if (!calRes.ok || !taskRes.ok) {
        const failedRes = !calRes.ok ? calRes : taskRes;
        const err = await failedRes.json().catch(() => ({}));
        if (err.needsReauth) {
          showGoogleReauthToast(err.error);
          return { connected: true, success: false };
        }
      }

      const suffix = pulledCount > 0 ? ` · Cập nhật ${pulledCount} nhiệm vụ từ Google` : "";
      toast.success(`Đã đồng bộ Google Calendar & Tasks${suffix}`);
      return { connected: true, success: true, pulledCount };
    } catch {
      toast.error("Lỗi kết nối khi đồng bộ Google");
      return { connected: true, success: false };
    } finally {
      setIsSyncing(false);
    }
  }, [status.connected, isSyncing]);

  return {
    isConnected: status.connected,
    isSyncEnabled: status.isSyncEnabled,
    email: status.email,
    isSyncing,
    syncAllNow,
    refreshStatus: checkStatus,
  };
}

/**
 * Listener nền gắn 1 lần trong DashboardLayout:
 * - Tự động đẩy ngầm (debounce 1.5s, im lặng) khi Lịch học hoặc Nhiệm vụ thay đổi
 * - Tự động kéo trạng thái hoàn thành 2 chiều từ Google khi mở app hoặc quay lại tab (throttle 30s)
 */
export function GoogleAutoSyncListener() {
  const connectedRef = useRef(false);
  const syncEnabledRef = useRef(false);
  const lastPullTsRef = useRef(0);
  const calTimerRef = useRef<number | null>(null);
  const taskTimerRef = useRef<number | null>(null);
  const isPullingRef = useRef(false);
  const reauthPromptedRef = useRef(false);

  const pullSilent = useCallback(async (force = false) => {
    if (!connectedRef.current || isPullingRef.current) return;
    const now = Date.now();
    if (!force && now - lastPullTsRef.current < PULL_THROTTLE_MS) return;

    isPullingRef.current = true;
    lastPullTsRef.current = now;
    try {
      const authHeaders = await getSupabaseAuthHeaders();
      const res = await fetch("/api/tasks/google/sync", {
        method: "POST",
        headers: {
          ...authHeaders,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "pull-completions" }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (err.needsReauth && !reauthPromptedRef.current) {
          reauthPromptedRef.current = true;
          showGoogleReauthToast(err.error);
        }
        return;
      }
      const data = await res.json();
      const total = Number(data.totalUpdated || 0);
      if (total > 0) {
        window.dispatchEvent(new Event(GOOGLE_PULLED_EVENT));
        toast.success(`Đã đồng bộ ${total} nhiệm vụ từ Google`);
      }
    } catch {
      // silent background failure
    } finally {
      isPullingRef.current = false;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        const authHeaders = await getSupabaseAuthHeaders();
        const res = await fetch("/api/calendar/google/sync", {
          headers: authHeaders,
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        connectedRef.current = Boolean(data.connected);
        syncEnabledRef.current = Boolean(data.isSyncEnabled ?? true);
        if (connectedRef.current) {
          pullSilent(true);
        }
      } catch {
        // ignore
      }
    };

    init();

    // Re-check kết nối ngay khi phiên đăng nhập Supabase thay đổi / sẵn sàng
    const authSub = supabase?.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token && active) {
        init();
      }
    });

    const handleScheduleChanged = () => {
      if (!connectedRef.current || !syncEnabledRef.current) return;
      if (calTimerRef.current) window.clearTimeout(calTimerRef.current);
      calTimerRef.current = window.setTimeout(async () => {
        try {
          const authHeaders = await getSupabaseAuthHeaders();
          await fetch("/api/calendar/google/sync", {
            method: "POST",
            headers: {
              ...authHeaders,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ action: "sync-all" }),
          });
        } catch {
          // silent background push
        }
      }, PUSH_DEBOUNCE_MS);
    };

    const handleTasksChanged = () => {
      if (!connectedRef.current) return;
      if (taskTimerRef.current) window.clearTimeout(taskTimerRef.current);
      taskTimerRef.current = window.setTimeout(async () => {
        try {
          const authHeaders = await getSupabaseAuthHeaders();
          await fetch("/api/tasks/google/sync", {
            method: "POST",
            headers: {
              ...authHeaders,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ action: "sync-all" }),
          });
        } catch {
          // silent background push
        }
      }, PUSH_DEBOUNCE_MS);
    };

    const handleFocus = () => {
      pullSilent(false);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        pullSilent(false);
      }
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        pullSilent(false);
      }
    }, PULL_INTERVAL_MS);

    window.addEventListener(GOOGLE_SCHEDULE_CHANGED_EVENT, handleScheduleChanged);
    window.addEventListener(GOOGLE_TASKS_CHANGED_EVENT, handleTasksChanged);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      active = false;
      authSub?.data?.subscription?.unsubscribe();
      window.clearInterval(intervalId);
      if (calTimerRef.current) window.clearTimeout(calTimerRef.current);
      if (taskTimerRef.current) window.clearTimeout(taskTimerRef.current);
      window.removeEventListener(GOOGLE_SCHEDULE_CHANGED_EVENT, handleScheduleChanged);
      window.removeEventListener(GOOGLE_TASKS_CHANGED_EVENT, handleTasksChanged);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [pullSilent]);

  return null;
}
