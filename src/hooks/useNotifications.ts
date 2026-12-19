"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  AppNotification,
  AppNotificationFormData,
  Subject,
  StudyTask,
  GroupProject,
  ExternalActivity,
  AttendanceRecord,
} from "@/lib/types";
import { supabase } from "@/lib/supabase";
import { calculateOptOutAttendanceStats } from "@/lib/attendanceGradeUtils";
import { getLocalDateKey, isSubjectEnded } from "@/lib/checkinUtils";

const LOCAL_STORAGE_KEY = "levrn_notifications_data";
const AUTO_STATE_KEY = "levrn_auto_notif_state_v1";
const NOTIF_SYNC_EVENT = "levrn_notifications_updated";

interface AutoAlertState {
  readIds: string[];
  dismissedIds: string[];
}

function readAutoState(): AutoAlertState {
  if (typeof window === "undefined") return { readIds: [], dismissedIds: [] };
  try {
    const raw = localStorage.getItem(AUTO_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
        dismissedIds: Array.isArray(parsed.dismissedIds) ? parsed.dismissedIds : [],
      };
    }
  } catch {}
  return { readIds: [], dismissedIds: [] };
}

function writeAutoState(state: AutoAlertState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTO_STATE_KEY, JSON.stringify(state));
  } catch {}
}

/**
 * Nhận diện các thông báo demo ảo cũ hoặc nhật ký điểm danh thừa cần dọn dẹp
 */
function isLegacySpamNotification(n: { id?: string; title?: string; message?: string }): boolean {
  const id = String(n.id || "");
  const title = String(n.title || "");
  const message = String(n.message || "");
  const hay = `${title}\n${message}`;

  if (id === "notif-1" || id === "notif-3" || id === "notif-5") return true;

  const spamPatterns = [
    "Logistics Warriors",
    "AI Thinkers",
    "Quản trị chuỗi cung ứng",
    "Giải Tích & Đại Số Tuyến Tính",
    "Hệ thống LEVRN đã sẵn sàng",
    "Điểm danh thành công:",
    "Điểm danh bù",
    "Vắng không phép:",
    "Vắng có phép:",
    "Đi trễ:",
  ];

  return spamPatterns.some((p) => hay.includes(p));
}

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatDateViShort(dateStr: string): string {
  const parts = dateStr.slice(0, 10).split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

/**
 * Sinh danh sách cảnh báo thông minh theo thời gian thực từ dữ liệu thật của người dùng:
 * 1. Nhiệm vụ quá hạn (Cá nhân · Nhóm · Hoạt động ngoài)
 * 2. Nhiệm vụ sắp đến hạn trong 48h (Hôm nay / Ngày mai / 2 ngày tới)
 * 3. Cảnh báo chuyên cần (chỉ khi môn học thật chạm ngưỡng sắp/vượt giới hạn vắng)
 */
function computeSmartAlerts(autoState: AutoAlertState): AppNotification[] {
  if (typeof window === "undefined") return [];

  const readSet = new Set(autoState.readIds);
  const dismissedSet = new Set(autoState.dismissedIds);
  const alerts: AppNotification[] = [];

  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const plus2Date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
  const plus2Key = getLocalDateKey(plus2Date);
  const nowIso = now.toISOString();

  const subjects = safeReadJson<Subject[]>("levrn_subjects_data", []);
  const subjectById = new Map<string, Subject>(subjects.map((s) => [s.id, s]));

  // Helper đẩy cảnh báo hạn chót
  const pushDeadlineAlert = (opts: {
    id: string;
    title: string;
    dateStr: string;
    contextLabel: string;
    category: AppNotification["category"];
    link: string;
  }) => {
    const isOverdue = opts.dateStr < todayKey;
    const isUpcoming48h = opts.dateStr >= todayKey && opts.dateStr <= plus2Key;
    if (!isOverdue && !isUpcoming48h) return;

    const alertId = `${isOverdue ? "auto-overdue" : "auto-due"}-${opts.id}`;
    if (dismissedSet.has(alertId)) return;

    const dateVi = formatDateViShort(opts.dateStr);
    const whenText = isOverdue
      ? `Quá hạn từ ${dateVi}`
      : opts.dateStr === todayKey
      ? "Hạn hôm nay"
      : `Hạn ${dateVi}`;

    alerts.push({
      id: alertId,
      title: `${isOverdue ? "Quá hạn" : "Sắp đến hạn"}: ${opts.title}`,
      message: `${opts.contextLabel} · ${whenText}`,
      type: isOverdue ? "deadline" : "warning",
      category: opts.category,
      read: readSet.has(alertId),
      link: opts.link,
      createdAt: `${opts.dateStr}T00:00:00.000Z`,
    });
  };

  // 1. Nhiệm vụ cá nhân (study_tasks)
  const personalTasks = safeReadJson<StudyTask[]>("levrn_study_tasks_data", []);
  for (const t of personalTasks) {
    if (t.status === "completed") continue;
    const dateStr = t.deadline ? t.deadline.slice(0, 10) : t.date?.slice(0, 10);
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;
    const sub = t.subjectId ? subjectById.get(t.subjectId) : undefined;
    pushDeadlineAlert({
      id: `personal-${t.id}`,
      title: t.title,
      dateStr,
      contextLabel: sub ? `[${sub.code}] ${sub.name}` : "Kế hoạch cá nhân",
      category: "schedule",
      link: "/plans",
    });
  }

  // 2. Nhiệm vụ nhóm (group_projects)
  const groups = safeReadJson<GroupProject[]>("levrn_group_projects_data", []);
  for (const g of groups) {
    if (String(g.id).startsWith("grp-demo")) continue;
    for (const gt of g.tasks || []) {
      if (gt.status === "done") continue;
      const dateStr = gt.dueDate ? gt.dueDate.slice(0, 10) : "";
      if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;
      pushDeadlineAlert({
        id: `group-${gt.id}`,
        title: gt.title,
        dateStr,
        contextLabel: `Nhóm ${g.name}${g.subjectCode ? ` [${g.subjectCode}]` : ""}`,
        category: "groups",
        link: "/plans?tab=groups",
      });
    }
  }

  // 3. Hoạt động ngoài (external_activities)
  const activities = safeReadJson<ExternalActivity[]>("levrn_external_activities_data", []);
  for (const act of activities) {
    for (const et of act.tasks || []) {
      if (et.status === "done") continue;
      const dateStr = et.deadline ? et.deadline.slice(0, 10) : "";
      if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;
      pushDeadlineAlert({
        id: `ext-${et.id}`,
        title: et.title,
        dateStr,
        contextLabel: `[${act.code}] ${act.name}`,
        category: "schedule",
        link: "/plans?tab=external",
      });
    }
  }

  // 4. Cảnh báo chuyên cần thật (chỉ báo khi sắp hoặc đã vượt ngưỡng cấm thi)
  const attendanceRecords = safeReadJson<AttendanceRecord[]>("levrn_attendance_data", []);
  const appSettings = safeReadJson<{ maxAbsencePercent?: number }>("levrn_app_settings_v1", {});
  const maxAbsRatio = Math.min(0.5, Math.max(0.05, (appSettings.maxAbsencePercent ?? 20) / 100));

  for (const sub of subjects) {
    if (sub.isCompleted || isSubjectEnded(sub, attendanceRecords)) continue;
    const subRecords = attendanceRecords.filter((r) => r.subjectId === sub.id);
    const stats = calculateOptOutAttendanceStats(sub, subRecords, todayKey);
    if (stats.totalAbsences <= 0) continue;

    const maxAllowed = Math.max(1, Math.floor(stats.totalScheduled * maxAbsRatio));
    const isBarred = stats.totalAbsences > maxAllowed;
    const isAtRisk = !isBarred && stats.totalAbsences >= maxAllowed - 1;
    if (!isBarred && !isAtRisk) continue;

    const alertId = `auto-att-${sub.id}-${stats.totalAbsences}`;
    if (dismissedSet.has(alertId)) continue;

    alerts.push({
      id: alertId,
      title: isBarred
        ? `Vượt ngưỡng vắng: [${sub.code}] ${sub.name}`
        : `Nguy cơ cấm thi: [${sub.code}] ${sub.name}`,
      message: isBarred
        ? `Đã vắng ${stats.totalAbsences}/${maxAllowed} buổi cho phép (${stats.totalScheduled} buổi cả khóa)`
        : `Đã vắng ${stats.totalAbsences}/${maxAllowed} buổi cho phép · Chỉ còn ${Math.max(0, maxAllowed - stats.totalAbsences)} buổi được nghỉ`,
      type: isBarred ? "deadline" : "warning",
      category: "attendance",
      read: readSet.has(alertId),
      link: "/dashboard",
      createdAt: nowIso,
    });
  }

  return alerts;
}

export function useNotifications() {
  const [manualNotifications, setManualNotifications] = useState<AppNotification[]>([]);
  const [autoState, setAutoState] = useState<AutoAlertState>(() => readAutoState());
  const [autoTick, setAutoTick] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSupabaseActive, setIsSupabaseActive] = useState(false);

  const emitSync = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(NOTIF_SYNC_EVENT));
    }
  };

  // Tải danh sách nhắc nhở thủ công & tự động dọn sạch thông báo demo/rác cũ
  const loadData = useCallback(async () => {
    setIsLoading(true);

    let loaded: AppNotification[] = [];
    let isSupabaseOk = false;

    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("app_notifications")
          .select("*")
          .order("created_at", { ascending: false });

        if (!error) {
          isSupabaseOk = true;
          if (data && data.length > 0) {
            loaded = data.map((row: any) => ({
              id: row.id,
              title: row.title,
              message: row.message,
              type: row.type,
              category: row.category,
              read: row.read,
              link: row.link,
              createdAt: row.created_at,
            }));
          }
        }
      } catch (err) {
        console.warn("Supabase notifications fetch skipped, fallback to localStorage:", err);
      }
    }

    if (!isSupabaseOk && typeof window !== "undefined") {
      try {
        const local = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (local) {
          loaded = JSON.parse(local);
        }
      } catch (err) {
        console.error("Error reading notifications from localStorage:", err);
      }
    }

    // Dọn triệt để thông báo demo ảo & nhật ký điểm danh rác cũ
    const spamIds = loaded.filter(isLegacySpamNotification).map((n) => n.id);
    const cleaned = loaded.filter((n) => !isLegacySpamNotification(n));

    if (spamIds.length > 0 && supabase && isSupabaseOk) {
      try {
        await supabase.from("app_notifications").delete().in("id", spamIds);
      } catch (err) {
        console.error("Supabase purge legacy spam notifications error:", err);
      }
    }

    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cleaned));
    }

    setManualNotifications(cleaned);
    setAutoState(readAutoState());
    setIsSupabaseActive(isSupabaseOk);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadData();

    const handleRefresh = () => {
      setAutoState(readAutoState());
      setAutoTick((t) => t + 1);
    };
    const handleNotifEvent = () => {
      loadData();
      setAutoTick((t) => t + 1);
    };

    if (typeof window !== "undefined") {
      window.addEventListener(NOTIF_SYNC_EVENT, handleNotifEvent);
      window.addEventListener("levrn_groups_updated", handleRefresh);
      window.addEventListener("levrn_external_activities_updated", handleRefresh);
      window.addEventListener("levrn_google_pulled", handleRefresh);
      window.addEventListener("focus", handleRefresh);
      return () => {
        window.removeEventListener(NOTIF_SYNC_EVENT, handleNotifEvent);
        window.removeEventListener("levrn_groups_updated", handleRefresh);
        window.removeEventListener("levrn_external_activities_updated", handleRefresh);
        window.removeEventListener("levrn_google_pulled", handleRefresh);
        window.removeEventListener("focus", handleRefresh);
      };
    }
  }, [loadData]);

  // Hợp nhất Cảnh báo thông minh thời gian thực + Nhắc nhở thủ công
  const notifications = useMemo<AppNotification[]>(() => {
    void autoTick;
    const smartAlerts = computeSmartAlerts(autoState);
    return [...smartAlerts, ...manualNotifications];
  }, [autoState, manualNotifications, autoTick]);

  // Lưu nhắc nhở thủ công vào localStorage và Supabase
  const saveManualNotifications = useCallback(
    async (newList: AppNotification[]) => {
      setManualNotifications(newList);
      if (typeof window !== "undefined") {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newList));
      }

      if (supabase && isSupabaseActive && newList.length > 0) {
        try {
          const rows = newList.map((n) => ({
            id: n.id,
            title: n.title,
            message: n.message,
            type: n.type,
            category: n.category,
            read: n.read,
            link: n.link,
            created_at: n.createdAt,
          }));
          await supabase.from("app_notifications").upsert(rows);
        } catch (err) {
          console.error("Supabase upsert notifications error:", err);
        }
      }
      emitSync();
    },
    [isSupabaseActive]
  );

  // Thêm nhắc nhở thủ công
  const addNotification = useCallback(
    async (formData: AppNotificationFormData) => {
      const newNotif: AppNotification = {
        ...formData,
        id: `notif-${Date.now()}`,
        read: false,
        createdAt: new Date().toISOString(),
      };
      const updated = [newNotif, ...manualNotifications];
      await saveManualNotifications(updated);
      return newNotif;
    },
    [manualNotifications, saveManualNotifications]
  );

  // Đánh dấu 1 thông báo là đã đọc (hỗ trợ cả auto-* và thủ công)
  const markAsRead = useCallback(
    async (id: string) => {
      if (id.startsWith("auto-")) {
        const next: AutoAlertState = {
          ...autoState,
          readIds: Array.from(new Set([...autoState.readIds, id])),
        };
        setAutoState(next);
        writeAutoState(next);
        emitSync();
        return;
      }

      const updated = manualNotifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
      await saveManualNotifications(updated);
    },
    [autoState, manualNotifications, saveManualNotifications]
  );

  // Đánh dấu tất cả thông báo là đã đọc
  const markAllAsRead = useCallback(async () => {
    const autoIds = notifications.filter((n) => n.id.startsWith("auto-")).map((n) => n.id);
    if (autoIds.length > 0) {
      const next: AutoAlertState = {
        ...autoState,
        readIds: Array.from(new Set([...autoState.readIds, ...autoIds])),
      };
      setAutoState(next);
      writeAutoState(next);
    }

    if (manualNotifications.some((n) => !n.read)) {
      const updated = manualNotifications.map((n) => ({ ...n, read: true }));
      await saveManualNotifications(updated);
    } else {
      emitSync();
    }
  }, [notifications, autoState, manualNotifications, saveManualNotifications]);

  // Xoá 1 thông báo (ẩn vĩnh viễn nếu là auto-*, xoá thật trên Supabase nếu là thủ công)
  const deleteNotification = useCallback(
    async (id: string) => {
      if (id.startsWith("auto-")) {
        const next: AutoAlertState = {
          ...autoState,
          dismissedIds: Array.from(new Set([...autoState.dismissedIds, id])),
        };
        setAutoState(next);
        writeAutoState(next);
        emitSync();
        return;
      }

      const updated = manualNotifications.filter((n) => n.id !== id);
      setManualNotifications(updated);
      if (typeof window !== "undefined") {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      }

      if (supabase && isSupabaseActive) {
        try {
          await supabase.from("app_notifications").delete().eq("id", id);
        } catch (err) {
          console.error("Supabase delete notification error:", err);
        }
      }
      emitSync();
    },
    [autoState, manualNotifications, isSupabaseActive]
  );

  // Xoá toàn bộ thông báo đã đọc (xoá thật trên Supabase + ẩn các auto-* đã đọc)
  const clearReadNotifications = useCallback(async () => {
    const readAutoIds = notifications
      .filter((n) => n.id.startsWith("auto-") && n.read)
      .map((n) => n.id);
    if (readAutoIds.length > 0) {
      const next: AutoAlertState = {
        ...autoState,
        dismissedIds: Array.from(new Set([...autoState.dismissedIds, ...readAutoIds])),
      };
      setAutoState(next);
      writeAutoState(next);
    }

    const readManualIds = manualNotifications.filter((n) => n.read).map((n) => n.id);
    const remainingManual = manualNotifications.filter((n) => !n.read);

    setManualNotifications(remainingManual);
    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(remainingManual));
    }

    if (readManualIds.length > 0 && supabase && isSupabaseActive) {
      try {
        await supabase.from("app_notifications").delete().in("id", readManualIds);
      } catch (err) {
        console.error("Supabase clear read notifications error:", err);
      }
    }
    emitSync();
  }, [notifications, autoState, manualNotifications, isSupabaseActive]);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  return {
    notifications,
    unreadCount,
    isLoading,
    isSupabaseActive,
    addNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearReadNotifications,
    refreshNotifications: loadData,
  };
}
