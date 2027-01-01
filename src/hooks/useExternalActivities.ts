"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  ExternalActivity,
  ExternalActivityFormData,
  ExternalActivityMember,
  ExternalActivityTask,
  ExternalCompetitionRound,
  ExternalTaskStatus,
  GroupMemberRole,
  getCompetitionActiveRound,
} from "@/lib/types";
import { supabase } from "@/lib/supabase";
import { GOOGLE_PULLED_EVENT, notifyGoogleTasksChanged } from "@/hooks/useGoogleAutoSync";

const LOCAL_STORAGE_KEY = "levrn_external_activities_data";
const SYNC_EVENT = "levrn_external_activities_updated";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRowToActivity(row: any): ExternalActivity {
  return {
    id: String(row.id),
    code: String(row.code || "EXT").toUpperCase(),
    name: row.name || "",
    category: row.category || "research",
    participationMode: row.participation_mode || row.participationMode || "individual",
    status: row.status || "active",
    deadline: row.deadline || undefined,
    rounds: Array.isArray(row.rounds) ? row.rounds : [],
    organizer: row.organizer || undefined,
    driveUrl: row.drive_url || row.driveUrl || undefined,
    referenceUrl: row.reference_url || row.referenceUrl || undefined,
    notes: row.notes || undefined,
    members: Array.isArray(row.members) ? row.members : [],
    tasks: Array.isArray(row.tasks) ? row.tasks : [],
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    updatedAt: row.updated_at || row.updatedAt || undefined,
  };
}

function mapActivityToRow(act: ExternalActivity) {
  return {
    id: act.id,
    code: act.code.trim().toUpperCase(),
    name: act.name.trim(),
    category: act.category,
    participation_mode: act.participationMode || "individual",
    status: act.status,
    deadline: act.deadline || null,
    rounds: act.rounds || [],
    organizer: act.organizer?.trim() || null,
    drive_url: act.driveUrl?.trim() || null,
    reference_url: act.referenceUrl?.trim() || null,
    notes: act.notes?.trim() || null,
    members: act.members || [],
    tasks: act.tasks || [],
    created_at: act.createdAt,
    updated_at: new Date().toISOString(),
  };
}

function notifyUpdated(sourceId?: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(SYNC_EVENT, { detail: { sourceId } })
    );
  }
}

export function useExternalActivities() {
  const instanceIdRef = useRef<string>(
    `ext-hook-${Math.random().toString(36).slice(2, 9)}`
  );
  const [activities, setActivities] = useState<ExternalActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSupabaseActive, setIsSupabaseActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    let loaded: ExternalActivity[] = [];
    let isSupaOk = false;

    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("external_activities")
          .select("*")
          .order("created_at", { ascending: false });

        if (!error && data) {
          isSupaOk = true;
          // Đọc bản local hiện có để bảo toàn participationMode & members nếu Supabase chưa chạy ALTER TABLE
          let localById = new Map<string, ExternalActivity>();
          if (typeof window !== "undefined") {
            try {
              const rawLocal = localStorage.getItem(LOCAL_STORAGE_KEY);
              if (rawLocal) {
                const parsedLocal = JSON.parse(rawLocal);
                if (Array.isArray(parsedLocal)) {
                  localById = new Map(
                    parsedLocal.map((item: ExternalActivity) => [String(item.id), item])
                  );
                }
              }
            } catch {}
          }
          loaded = data.map((row) => {
            const mapped = mapRowToActivity(row);
            const localItem = localById.get(mapped.id);
            if (row.participation_mode === undefined && localItem?.participationMode) {
              mapped.participationMode = localItem.participationMode;
            }
            if (row.members === undefined && Array.isArray(localItem?.members) && localItem.members.length > 0) {
              mapped.members = localItem.members;
            }
            return mapped;
          });
        } else if (error) {
          setErrorMessage(error.message);
        }
      } catch (err) {
        console.error("Supabase external_activities fetch error:", err);
      }
    }

    if (!isSupaOk && typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            loaded = parsed.map(mapRowToActivity);
          }
        }
      } catch (err) {
        console.error("localStorage external_activities parse error:", err);
      }
    }

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(loaded));
      } catch {}
    }

    setActivities(loaded);
    setIsSupabaseActive(isSupaOk);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const handleSync = (evt: Event) => {
      const detail = (evt as CustomEvent<{ sourceId?: string }>).detail;
      // Bỏ qua sự kiện do chính hook instance này phát ra để tránh race condition đọc ngược dữ liệu cũ
      if (detail?.sourceId && detail.sourceId === instanceIdRef.current) return;
      loadData();
    };
    const handleGooglePulled = () => loadData();
    if (typeof window !== "undefined") {
      window.addEventListener(SYNC_EVENT, handleSync);
      window.addEventListener(GOOGLE_PULLED_EVENT, handleGooglePulled);
      return () => {
        window.removeEventListener(SYNC_EVENT, handleSync);
        window.removeEventListener(GOOGLE_PULLED_EVENT, handleGooglePulled);
      };
    }
  }, [loadData]);

  const persistLocal = useCallback((next: ExternalActivity[]) => {
    setActivities(next);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
      } catch {}
    }
  }, []);

  const broadcastChange = useCallback(() => {
    notifyUpdated(instanceIdRef.current);
    notifyGoogleTasksChanged();
  }, []);

  const addActivity = useCallback(
    async (
      formData: ExternalActivityFormData
    ): Promise<{ success: boolean; id?: string; error?: string }> => {
      const code = (formData.code || "EXT").trim().toUpperCase().slice(0, 10);
      if (!formData.name.trim()) {
        return { success: false, error: "Vui lòng nhập tên hoạt động." };
      }

      const normalizedRounds: ExternalCompetitionRound[] = Array.isArray(formData.rounds)
        ? formData.rounds.filter((r) => r.name.trim() || r.deadline)
        : [];
      const activeRound =
        formData.category === "competition"
          ? getCompetitionActiveRound(normalizedRounds)
          : null;

      const newActivity: ExternalActivity = {
        ...formData,
        id: `ext-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        code,
        name: formData.name.trim(),
        participationMode: formData.participationMode || "individual",
        deadline:
          formData.category === "competition"
            ? activeRound?.round.deadline || undefined
            : formData.deadline,
        rounds: formData.category === "competition" ? normalizedRounds : [],
        members: Array.isArray(formData.members) ? formData.members : [],
        tasks: Array.isArray(formData.tasks) ? formData.tasks : [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const next = [newActivity, ...activities];
      persistLocal(next);

      if (supabase && isSupabaseActive) {
        try {
          const row = mapActivityToRow(newActivity);
          const { error } = await supabase.from("external_activities").insert([row]);
          if (error) {
            // Fallback tương thích ngược nếu người dùng chưa kịp chạy ALTER TABLE thêm cột mới
            if (
              error.message?.includes("participation_mode") ||
              error.message?.includes("members") ||
              error.message?.includes("rounds")
            ) {
              const { participation_mode: _pm, members: _m, rounds: _r, ...legacyRow } = row;
              await supabase.from("external_activities").insert([legacyRow]);
            } else {
              console.error("Supabase insert external_activities error:", error);
            }
          }
        } catch {}
      }

      broadcastChange();
      return { success: true, id: newActivity.id };
    },
    [activities, isSupabaseActive, persistLocal, broadcastChange]
  );

  const updateActivity = useCallback(
    async (
      id: string,
      updates: Partial<ExternalActivityFormData>
    ): Promise<{ success: boolean; error?: string }> => {
      let updatedTarget: ExternalActivity | null = null;
      const next = activities.map((act) => {
        if (act.id !== id) return act;
        const nextCategory = updates.category ?? act.category;
        const nextRounds =
          updates.rounds !== undefined
            ? updates.rounds.filter((r) => r.name.trim() || r.deadline)
            : act.rounds || [];
        const activeRound =
          nextCategory === "competition"
            ? getCompetitionActiveRound(nextRounds)
            : null;
        const nextDeadline =
          nextCategory === "competition"
            ? activeRound?.round.deadline || undefined
            : updates.deadline !== undefined
            ? updates.deadline
            : act.deadline;

        updatedTarget = {
          ...act,
          ...updates,
          category: nextCategory,
          deadline: nextDeadline,
          rounds: nextCategory === "competition" ? nextRounds : [],
          code: updates.code ? updates.code.trim().toUpperCase().slice(0, 10) : act.code,
          name: updates.name ? updates.name.trim() : act.name,
          updatedAt: new Date().toISOString(),
        };
        return updatedTarget;
      });

      if (!updatedTarget) {
        return { success: false, error: "Không tìm thấy hoạt động." };
      }

      persistLocal(next);

      if (supabase && isSupabaseActive) {
        try {
          const row = mapActivityToRow(updatedTarget);
          const { error } = await supabase
            .from("external_activities")
            .update(row)
            .eq("id", id);
          if (
            error &&
            (error.message?.includes("participation_mode") ||
              error.message?.includes("members") ||
              error.message?.includes("rounds"))
          ) {
            const { participation_mode: _pm, members: _m, rounds: _r, ...legacyRow } = row;
            await supabase.from("external_activities").update(legacyRow).eq("id", id);
            setErrorMessage(
              "Bảng external_activities trên Supabase chưa có cột mới (rounds). Đang lưu tạm cục bộ — vui lòng chạy lệnh ALTER TABLE trên Supabase SQL Editor."
            );
          }
        } catch {}
      }

      broadcastChange();
      return { success: true };
    },
    [activities, isSupabaseActive, persistLocal, broadcastChange]
  );

  const deleteActivity = useCallback(
    async (id: string): Promise<{ success: boolean }> => {
      const next = activities.filter((a) => a.id !== id);
      persistLocal(next);

      if (supabase && isSupabaseActive) {
        try {
          await supabase.from("external_activities").delete().eq("id", id);
        } catch {}
      }
      broadcastChange();
      return { success: true };
    },
    [activities, isSupabaseActive, persistLocal, broadcastChange]
  );

  const addTaskToActivity = useCallback(
    async (
      activityId: string,
      taskData: Omit<ExternalActivityTask, "id" | "activityId" | "createdAt">
    ): Promise<{ success: boolean; error?: string }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false, error: "Không tìm thấy hoạt động." };

      const newTask: ExternalActivityTask = {
        ...taskData,
        id: `ext-task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        activityId,
        title: taskData.title.trim(),
        createdAt: new Date().toISOString(),
      };

      return await updateActivity(activityId, {
        tasks: [...(target.tasks || []), newTask],
      });
    },
    [activities, updateActivity]
  );

  const updateActivityTask = useCallback(
    async (
      activityId: string,
      taskId: string,
      updates: Partial<Omit<ExternalActivityTask, "id" | "activityId" | "createdAt">>
    ): Promise<{ success: boolean; error?: string }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false, error: "Không tìm thấy hoạt động." };

      const nextTasks = (target.tasks || []).map((t) =>
        t.id === taskId ? { ...t, ...updates } : t
      );
      return await updateActivity(activityId, { tasks: nextTasks });
    },
    [activities, updateActivity]
  );

  const toggleActivityTaskStatus = useCallback(
    async (
      activityId: string,
      taskId: string,
      status?: ExternalTaskStatus
    ): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };

      const nextTasks = (target.tasks || []).map((t) => {
        if (t.id !== taskId) return t;
        const nextStatus: ExternalTaskStatus =
          status ?? (t.status === "done" ? "todo" : "done");
        return { ...t, status: nextStatus };
      });
      return await updateActivity(activityId, { tasks: nextTasks });
    },
    [activities, updateActivity]
  );

  // =========================================================================
  // QUẢN LÝ THÀNH VIÊN & PHÂN CÔNG (CHO HOẠT ĐỘNG NGOÀI DẠNG NHÓM)
  // =========================================================================

  const addMembersToActivity = useCallback(
    async (
      activityId: string,
      membersData: Omit<ExternalActivityMember, "id">[]
    ): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target || membersData.length === 0) return { success: false };

      const existing = Array.isArray(target.members) ? target.members : [];
      const hasCurrentAlready = existing.some((m) => m.isCurrentUser);
      const created: ExternalActivityMember[] = membersData.map((m, idx) => ({
        id: `ext-mem-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        name: m.name.trim(),
        studentId: m.studentId?.trim() || undefined,
        role: m.role || "member",
        isCurrentUser: Boolean(m.isCurrentUser && !hasCurrentAlready),
      }));

      return await updateActivity(activityId, {
        members: [...existing, ...created],
      });
    },
    [activities, updateActivity]
  );

  const updateActivityMember = useCallback(
    async (
      activityId: string,
      memberId: string,
      updates: { name?: string; studentId?: string; role?: GroupMemberRole }
    ): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };

      let updatedMemberName: string | undefined;
      const nextMembers = (target.members || []).map((m) => {
        if (m.id !== memberId) return m;
        const nextName =
          updates.name !== undefined ? updates.name.trim() || m.name : m.name;
        updatedMemberName = nextName;
        return {
          ...m,
          name: nextName,
          studentId:
            updates.studentId !== undefined
              ? updates.studentId.trim() || undefined
              : m.studentId,
          role: updates.role ?? m.role,
        };
      });

      const memberNameMap = new Map(nextMembers.map((m) => [m.id, m.name]));
      const nextTasks = (target.tasks || []).map((t) => {
        let changed = false;
        let assigneeName = t.assigneeName;
        let assigneeNames = t.assigneeNames;
        if (t.assigneeMemberId === memberId && updatedMemberName) {
          assigneeName = updatedMemberName;
          changed = true;
        }
        if (Array.isArray(t.assigneeMemberIds) && t.assigneeMemberIds.includes(memberId)) {
          assigneeNames = t.assigneeMemberIds
            .map((id) => memberNameMap.get(id) || "")
            .filter(Boolean);
          changed = true;
        }
        return changed ? { ...t, assigneeName, assigneeNames } : t;
      });

      return await updateActivity(activityId, {
        members: nextMembers,
        tasks: nextTasks,
      });
    },
    [activities, updateActivity]
  );

  const updateActivityMemberRole = useCallback(
    async (
      activityId: string,
      memberId: string,
      role: GroupMemberRole
    ): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };
      const nextMembers = (target.members || []).map((m) =>
        m.id === memberId ? { ...m, role } : m
      );
      return await updateActivity(activityId, { members: nextMembers });
    },
    [activities, updateActivity]
  );

  const setCurrentUserActivityMember = useCallback(
    async (activityId: string, memberId: string): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };
      const nextMembers = (target.members || []).map((m) => ({
        ...m,
        isCurrentUser: m.id === memberId,
      }));
      return await updateActivity(activityId, { members: nextMembers });
    },
    [activities, updateActivity]
  );

  const removeActivityMember = useCallback(
    async (activityId: string, memberId: string): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };
      const nextMembers = (target.members || []).filter((m) => m.id !== memberId);
      const memberMap = new Map(nextMembers.map((m) => [m.id, m.name]));

      const stripMember = <T extends {
        assigneeMemberId?: string;
        assigneeName?: string;
        assigneeMemberIds?: string[];
        assigneeNames?: string[];
      }>(item: T): T => {
        const rawIds =
          Array.isArray(item.assigneeMemberIds) && item.assigneeMemberIds.length > 0
            ? item.assigneeMemberIds
            : item.assigneeMemberId
            ? [item.assigneeMemberId]
            : [];
        const remainingIds = rawIds.filter((id) => id !== memberId && memberMap.has(id));
        const remainingNames = remainingIds
          .map((id) => memberMap.get(id))
          .filter((n): n is string => Boolean(n));
        return {
          ...item,
          assigneeMemberId: remainingIds[0],
          assigneeName: remainingNames[0],
          assigneeMemberIds: remainingIds.length > 0 ? remainingIds : undefined,
          assigneeNames: remainingNames.length > 0 ? remainingNames : undefined,
        };
      };

      const nextTasks = (target.tasks || []).map((t) => stripMember(t));
      return await updateActivity(activityId, { members: nextMembers, tasks: nextTasks });
    },
    [activities, updateActivity]
  );

  const assignActivityTask = useCallback(
    async (
      activityId: string,
      taskId: string,
      memberIds: string[]
    ): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };
      const validMembers = memberIds
        .map((id) => (target.members || []).find((m) => m.id === id))
        .filter((m): m is ExternalActivityMember => Boolean(m));

      const nextTasks = (target.tasks || []).map((t) =>
        t.id === taskId
          ? {
              ...t,
              assigneeMemberId: validMembers[0]?.id,
              assigneeName: validMembers[0]?.name,
              assigneeMemberIds: validMembers.length > 0 ? validMembers.map((m) => m.id) : undefined,
              assigneeNames: validMembers.length > 0 ? validMembers.map((m) => m.name) : undefined,
            }
          : t
      );
      return await updateActivity(activityId, { tasks: nextTasks });
    },
    [activities, updateActivity]
  );

  const deleteActivityTask = useCallback(
    async (activityId: string, taskId: string): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };

      const nextTasks = (target.tasks || []).filter((t) => t.id !== taskId);
      return await updateActivity(activityId, { tasks: nextTasks });
    },
    [activities, updateActivity]
  );

  const stats = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    let totalTasks = 0;
    let doneTasks = 0;
    let overdueTasks = 0;

    activities.forEach((act) => {
      (act.tasks || []).forEach((t) => {
        totalTasks += 1;
        if (t.status === "done") {
          doneTasks += 1;
        } else if (t.deadline && t.deadline.slice(0, 10) < todayStr) {
          overdueTasks += 1;
        }
      });
    });

    return {
      totalActivities: activities.length,
      activeActivities: activities.filter((a) => a.status === "active").length,
      totalTasks,
      doneTasks,
      overdueTasks,
    };
  }, [activities]);

  return {
    activities,
    stats,
    isLoading,
    isSupabaseActive,
    errorMessage,
    addActivity,
    updateActivity,
    deleteActivity,
    addTaskToActivity,
    updateActivityTask,
    toggleActivityTaskStatus,
    deleteActivityTask,
    addMembersToActivity,
    updateActivityMember,
    updateActivityMemberRole,
    setCurrentUserActivityMember,
    removeActivityMember,
    assignActivityTask,
    refreshActivities: loadData,
  };
}
