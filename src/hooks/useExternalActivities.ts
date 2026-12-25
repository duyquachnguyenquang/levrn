"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ExternalActivity,
  ExternalActivityFormData,
  ExternalActivityMember,
  ExternalActivityTask,
  ExternalSubtaskItem,
  ExternalTaskStatus,
  GroupMemberRole,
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
    organizer: row.organizer || undefined,
    driveUrl: row.drive_url || row.driveUrl || undefined,
    referenceUrl: row.reference_url || row.referenceUrl || undefined,
    notes: row.notes || undefined,
    members: Array.isArray(row.members) ? row.members : [],
    tasks: Array.isArray(row.tasks)
      ? row.tasks.map((t: ExternalActivityTask) => ({
          ...t,
          subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
        }))
      : [],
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

function notifyUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SYNC_EVENT));
  }
}

export function useExternalActivities() {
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
    const handleSync = () => loadData();
    if (typeof window !== "undefined") {
      window.addEventListener(SYNC_EVENT, handleSync);
      window.addEventListener(GOOGLE_PULLED_EVENT, handleSync);
      return () => {
        window.removeEventListener(SYNC_EVENT, handleSync);
        window.removeEventListener(GOOGLE_PULLED_EVENT, handleSync);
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
    notifyUpdated();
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

      const newActivity: ExternalActivity = {
        ...formData,
        id: `ext-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        code,
        name: formData.name.trim(),
        participationMode: formData.participationMode || "individual",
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
            // Fallback tương thích ngược nếu người dùng chưa kịp chạy ALTER TABLE thêm 2 cột mới
            if (error.message?.includes("participation_mode") || error.message?.includes("members")) {
              const { participation_mode: _pm, members: _m, ...legacyRow } = row;
              await supabase.from("external_activities").insert([legacyRow]);
            } else {
              console.error("Supabase insert external_activities error:", error);
            }
          }
        } catch {}
      }

      return { success: true, id: newActivity.id };
    },
    [activities, isSupabaseActive, persistLocal]
  );

  const updateActivity = useCallback(
    async (
      id: string,
      updates: Partial<ExternalActivityFormData>
    ): Promise<{ success: boolean; error?: string }> => {
      let updatedTarget: ExternalActivity | null = null;
      const next = activities.map((act) => {
        if (act.id !== id) return act;
        updatedTarget = {
          ...act,
          ...updates,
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
          if (error && (error.message?.includes("participation_mode") || error.message?.includes("members"))) {
            const { participation_mode: _pm, members: _m, ...legacyRow } = row;
            await supabase.from("external_activities").update(legacyRow).eq("id", id);
            setErrorMessage(
              "Bảng external_activities trên Supabase chưa có cột participation_mode / members. Đang lưu tạm cục bộ — vui lòng chạy lệnh ALTER TABLE trên Supabase SQL Editor."
            );
          }
        } catch {}
      }

      return { success: true };
    },
    [activities, isSupabaseActive, persistLocal]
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
      return { success: true };
    },
    [activities, isSupabaseActive, persistLocal]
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
        const existingSubs = Array.isArray(t.subtasks) ? t.subtasks : [];
        let nextSubs = existingSubs;
        if (existingSubs.length > 0) {
          if (nextStatus === "done") {
            nextSubs = existingSubs.map((s) => ({ ...s, done: true }));
          } else if (existingSubs.every((s) => s.done)) {
            nextSubs = existingSubs.map((s) => ({ ...s, done: false }));
          }
        }
        return { ...t, status: nextStatus, subtasks: nextSubs };
      });
      return await updateActivity(activityId, { tasks: nextTasks });
    },
    [activities, updateActivity]
  );

  const addSubtaskToActivityTask = useCallback(
    async (
      activityId: string,
      taskId: string,
      text: string,
      deadline?: string,
      assigneeMemberId?: string
    ): Promise<{ success: boolean; subtaskId?: string; error?: string }> => {
      const trimmed = text.trim();
      if (!trimmed) return { success: false, error: "Vui lòng nhập nội dung sub-task." };
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false, error: "Không tìm thấy hoạt động." };

      const assignee = assigneeMemberId
        ? (target.members || []).find((m) => m.id === assigneeMemberId)
        : undefined;

      const newSub: ExternalSubtaskItem = {
        id: `ext-sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        done: false,
        deadline: deadline?.trim() || undefined,
        assigneeMemberId: assignee?.id,
        assigneeName: assignee?.name,
      };

      const nextTasks = (target.tasks || []).map((t) => {
        if (t.id !== taskId) return t;
        const nextSubs = [...(Array.isArray(t.subtasks) ? t.subtasks : []), newSub];
        return {
          ...t,
          status: t.status === "done" ? ("todo" as ExternalTaskStatus) : t.status,
          subtasks: nextSubs,
        };
      });

      const res = await updateActivity(activityId, { tasks: nextTasks });
      return { ...res, subtaskId: newSub.id };
    },
    [activities, updateActivity]
  );

  const toggleActivitySubtask = useCallback(
    async (
      activityId: string,
      taskId: string,
      subtaskId: string,
      done?: boolean
    ): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };

      const nextTasks = (target.tasks || []).map((t) => {
        if (t.id !== taskId) return t;
        const existingSubs = Array.isArray(t.subtasks) ? t.subtasks : [];
        const nextSubs = existingSubs.map((s) =>
          s.id === subtaskId ? { ...s, done: done ?? !s.done } : s
        );
        const allDone = nextSubs.length > 0 && nextSubs.every((s) => s.done);
        let nextStatus: ExternalTaskStatus = t.status;
        if (allDone) {
          nextStatus = "done";
        } else if (t.status === "done") {
          nextStatus = "todo";
        }
        return { ...t, status: nextStatus, subtasks: nextSubs };
      });

      return await updateActivity(activityId, { tasks: nextTasks });
    },
    [activities, updateActivity]
  );

  const updateActivitySubtask = useCallback(
    async (
      activityId: string,
      taskId: string,
      subtaskId: string,
      updates: { text?: string; deadline?: string }
    ): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };

      const nextTasks = (target.tasks || []).map((t) => {
        if (t.id !== taskId) return t;
        const nextSubs = (Array.isArray(t.subtasks) ? t.subtasks : []).map((s) =>
          s.id === subtaskId
            ? {
                ...s,
                text: updates.text !== undefined ? updates.text.trim() || s.text : s.text,
                deadline: updates.deadline !== undefined ? updates.deadline || undefined : s.deadline,
              }
            : s
        );
        return { ...t, subtasks: nextSubs };
      });

      return await updateActivity(activityId, { tasks: nextTasks });
    },
    [activities, updateActivity]
  );

  const deleteActivitySubtask = useCallback(
    async (
      activityId: string,
      taskId: string,
      subtaskId: string
    ): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };

      const nextTasks = (target.tasks || []).map((t) => {
        if (t.id !== taskId) return t;
        const nextSubs = (Array.isArray(t.subtasks) ? t.subtasks : []).filter(
          (s) => s.id !== subtaskId
        );
        const allDone = nextSubs.length > 0 && nextSubs.every((s) => s.done);
        return {
          ...t,
          status: allDone ? ("done" as ExternalTaskStatus) : t.status,
          subtasks: nextSubs,
        };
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
      const nextTasks = (target.tasks || []).map((t) => {
        const nextSubs = (Array.isArray(t.subtasks) ? t.subtasks : []).map((s) =>
          s.assigneeMemberId === memberId
            ? { ...s, assigneeMemberId: undefined, assigneeName: undefined }
            : s
        );
        return {
          ...t,
          assigneeMemberId: t.assigneeMemberId === memberId ? undefined : t.assigneeMemberId,
          assigneeName: t.assigneeMemberId === memberId ? undefined : t.assigneeName,
          subtasks: nextSubs,
        };
      });
      return await updateActivity(activityId, { members: nextMembers, tasks: nextTasks });
    },
    [activities, updateActivity]
  );

  const assignActivityTask = useCallback(
    async (
      activityId: string,
      taskId: string,
      memberId?: string
    ): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };
      const member = memberId
        ? (target.members || []).find((m) => m.id === memberId)
        : undefined;
      const nextTasks = (target.tasks || []).map((t) =>
        t.id === taskId
          ? {
              ...t,
              assigneeMemberId: member?.id,
              assigneeName: member?.name,
            }
          : t
      );
      return await updateActivity(activityId, { tasks: nextTasks });
    },
    [activities, updateActivity]
  );

  const assignActivitySubtask = useCallback(
    async (
      activityId: string,
      taskId: string,
      subtaskId: string,
      memberId?: string
    ): Promise<{ success: boolean }> => {
      const target = activities.find((a) => a.id === activityId);
      if (!target) return { success: false };
      const member = memberId
        ? (target.members || []).find((m) => m.id === memberId)
        : undefined;
      const nextTasks = (target.tasks || []).map((t) => {
        if (t.id !== taskId) return t;
        const nextSubs = (Array.isArray(t.subtasks) ? t.subtasks : []).map((s) =>
          s.id === subtaskId
            ? {
                ...s,
                assigneeMemberId: member?.id,
                assigneeName: member?.name,
              }
            : s
        );
        return { ...t, subtasks: nextSubs };
      });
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
    addSubtaskToActivityTask,
    toggleActivitySubtask,
    updateActivitySubtask,
    deleteActivitySubtask,
    addMembersToActivity,
    updateActivityMemberRole,
    setCurrentUserActivityMember,
    removeActivityMember,
    assignActivityTask,
    assignActivitySubtask,
    refreshActivities: loadData,
  };
}
