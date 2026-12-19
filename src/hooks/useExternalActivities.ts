"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ExternalActivity,
  ExternalActivityFormData,
  ExternalActivityTask,
  ExternalTaskStatus,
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
    status: row.status || "active",
    deadline: row.deadline || undefined,
    organizer: row.organizer || undefined,
    driveUrl: row.drive_url || row.driveUrl || undefined,
    referenceUrl: row.reference_url || row.referenceUrl || undefined,
    notes: row.notes || undefined,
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
    status: act.status,
    deadline: act.deadline || null,
    organizer: act.organizer?.trim() || null,
    drive_url: act.driveUrl?.trim() || null,
    reference_url: act.referenceUrl?.trim() || null,
    notes: act.notes?.trim() || null,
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
          loaded = data.map(mapRowToActivity);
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
        tasks: Array.isArray(formData.tasks) ? formData.tasks : [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const next = [newActivity, ...activities];
      persistLocal(next);

      if (supabase && isSupabaseActive) {
        try {
          const { error } = await supabase
            .from("external_activities")
            .insert([mapActivityToRow(newActivity)]);
          if (error) {
            console.error("Supabase insert external_activities error:", error);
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
          await supabase
            .from("external_activities")
            .update(mapActivityToRow(updatedTarget))
            .eq("id", id);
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
        return { ...t, status: nextStatus };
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
    refreshActivities: loadData,
  };
}
