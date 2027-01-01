"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  GroupProject,
  GroupProjectFormData,
  GroupMember,
  GroupMemberRole,
  GroupTask,
  GroupTaskStatus,
} from "@/lib/types";
import { supabase } from "@/lib/supabase";
import { GOOGLE_PULLED_EVENT, notifyGoogleTasksChanged } from "@/hooks/useGoogleAutoSync";
import { useUserProfile, UserProfile } from "@/hooks/useUserProfile";

const LOCAL_STORAGE_KEY = "levrn_group_projects_data";

/**
 * Nhận diện thành viên đại diện cho chính người dùng hiện tại
 * (bao gồm cả dữ liệu cũ từng bị hardcode "(Bạn)" hoặc MSSV mẫu "2251010045")
 */
export function isSelfGroupMember(member: GroupMember): boolean {
  if (member.isCurrentUser) return true;
  if (member.id === "mem-self") return true;
  if (member.name && member.name.includes("(Bạn)")) return true;
  if (member.studentId === "2251010045") return true;
  return false;
}

function buildSyncedSelfMember(member: GroupMember, profile: UserProfile): GroupMember {
  const fullName = profile.fullName?.trim();
  const studentId = profile.studentId?.trim() || undefined;
  const avatarColor = profile.avatarColor || member.avatarColor || "#7D39EB";

  return {
    id: member.id,
    name: fullName ? `${fullName} (Bạn)` : member.name,
    studentId,
    role: member.role,
    contributionScore: member.contributionScore,
    avatarColor,
    isCurrentUser: true,
  };
}

function stripMemberContactFields(member: GroupMember & { phone?: string; email?: string }): GroupMember {
  return {
    id: member.id,
    name: member.name,
    studentId: member.studentId,
    role: member.role,
    contributionScore: member.contributionScore,
    avatarColor: member.avatarColor,
    ...(member.isCurrentUser ? { isCurrentUser: true } : {}),
  };
}

function syncGroupsWithProfile(
  groups: GroupProject[],
  profile: UserProfile
): { synced: GroupProject[]; changed: boolean } {
  const hasProfileInfo = Boolean(
    profile.fullName?.trim() || profile.studentId?.trim()
  );

  let changed = false;

  const synced = groups.map((group) => {
    const selfNameById = new Map<string, string>();
    let groupChanged = false;

    const nextMembers = (group.members || []).map((rawMember) => {
      const member = rawMember as GroupMember & { phone?: string; email?: string };
      if (member.phone !== undefined || member.email !== undefined) {
        groupChanged = true;
      }

      const cleaned = stripMemberContactFields(member);
      if (!hasProfileInfo || !isSelfGroupMember(cleaned)) return cleaned;

      const updated = buildSyncedSelfMember(cleaned, profile);
      selfNameById.set(updated.id, updated.name);

      if (
        updated.name !== cleaned.name ||
        (updated.studentId || "") !== (cleaned.studentId || "") ||
        (updated.avatarColor || "") !== (cleaned.avatarColor || "") ||
        updated.isCurrentUser !== cleaned.isCurrentUser
      ) {
        groupChanged = true;
      }

      return updated;
    });

    const nextTasks = (group.tasks || []).map((task) => {
      if (task.assigneeMemberId && selfNameById.has(task.assigneeMemberId)) {
        const expectedName = selfNameById.get(task.assigneeMemberId)!;
        if (task.assigneeName !== expectedName) {
          groupChanged = true;
          return { ...task, assigneeName: expectedName };
        }
      }
      return task;
    });

    if (groupChanged) {
      changed = true;
      return {
        ...group,
        members: nextMembers,
        tasks: nextTasks,
      };
    }

    return group;
  });

  return { synced, changed };
}

export function useGroups() {
  const { profile, isLoading: isProfileLoading } = useUserProfile();
  const [groups, setGroups] = useState<GroupProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSupabaseActive, setIsSupabaseActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Tải dữ liệu nhóm
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    let loadedGroups: GroupProject[] = [];
    let isSupabaseOk = false;

    // 1. Thử tải từ Supabase
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("group_projects")
          .select("*")
          .order("created_at", { ascending: false });

        if (!error && data !== null) {
          loadedGroups = data.map((row: any) => ({
            id: row.id,
            name: row.name,
            subjectId: row.subject_id,
            subjectCode: row.subject_code,
            subjectName: row.subject_name,
            topic: row.topic,
            description: row.description,
            semester: row.semester,
            status: row.status,
            deadline: row.deadline,
            driveUrl: row.drive_url,
            repoUrl: row.repo_url,
            meetingUrl: row.meeting_url,
            chatUrl: row.chat_url,
            gradeComponentId: row.grade_component_id || undefined,
            gradeComponentName: row.grade_component_name || undefined,
            gradeWeight: row.grade_weight !== null && row.grade_weight !== undefined ? Number(row.grade_weight) : undefined,
            gradeScore: row.grade_score !== null && row.grade_score !== undefined ? Number(row.grade_score) : null,
            members: row.members || [],
            tasks: row.tasks || [],
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          }));
          isSupabaseOk = true;
        }
      } catch (err) {
        console.warn("Supabase group_projects fetch skipped, fallback to localStorage:", err);
      }
    }

    // 2. Đọc từ localStorage nếu Supabase không khả dụng
    if (!isSupabaseOk && typeof window !== "undefined") {
      try {
        const local = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (local !== null) {
          const parsed = JSON.parse(local);
          if (Array.isArray(parsed)) {
            loadedGroups = parsed;
          }
        }
      } catch (err) {
        console.error("Error reading groups from localStorage:", err);
      }
    }

    // 3. Dọn dẹp triệt để bất kỳ nhóm mẫu/ảo cũ nào (grp-demo-*, Logistics Warriors, AI Thinkers) còn sót lại trong cache
    loadedGroups = loadedGroups.filter(
      (g) =>
        !g.id.startsWith("grp-demo") &&
        !g.name.includes("Logistics Warriors") &&
        !g.name.includes("AI Thinkers")
    );

    // 4. Dọn dẹp triệt để bất kỳ nhiệm vụ giả nào (gt-initial)
    loadedGroups = loadedGroups.map((g) => ({
      ...g,
      tasks: (g.tasks || []).filter((t) => !t.id.startsWith("gt-initial")),
    }));

    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(loadedGroups));
    }

    setGroups(loadedGroups);
    setIsSupabaseActive(isSupabaseOk);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const handleSync = () => {
      loadData();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("levrn_groups_updated", handleSync);
      window.addEventListener(GOOGLE_PULLED_EVENT, handleSync);
      return () => {
        window.removeEventListener("levrn_groups_updated", handleSync);
        window.removeEventListener(GOOGLE_PULLED_EVENT, handleSync);
      };
    }
  }, [loadData]);

  // Lưu dữ liệu vào localStorage và Supabase
  const saveGroups = useCallback(
    async (newGroups: GroupProject[]) => {
      setGroups(newGroups);
      if (typeof window !== "undefined") {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newGroups));
      }
      notifyGoogleTasksChanged();

      if (supabase && isSupabaseActive) {
        try {
          const rowsWithGrades = newGroups.map((g) => ({
            id: g.id,
            name: g.name,
            subject_id: g.subjectId,
            subject_code: g.subjectCode,
            subject_name: g.subjectName,
            topic: g.topic,
            description: g.description,
            semester: g.semester,
            status: g.status,
            deadline: g.deadline,
            drive_url: g.driveUrl,
            repo_url: g.repoUrl,
            meeting_url: g.meetingUrl,
            chat_url: g.chatUrl,
            grade_component_id: g.gradeComponentId || null,
            grade_component_name: g.gradeComponentName || null,
            grade_weight: g.gradeWeight ?? null,
            grade_score: g.gradeScore ?? null,
            members: g.members,
            tasks: g.tasks,
            updated_at: new Date().toISOString(),
          }));

          const { error: upsertErr } = await supabase.from("group_projects").upsert(rowsWithGrades);
          if (upsertErr) {
            // Nếu bảng Supabase chưa chạy lệnh migration thêm cột điểm, fallback lưu các cột hiện có
            console.warn("Supabase upsert with grade columns failed, running fallback:", upsertErr.message);
            const rowsFallback = newGroups.map((g) => ({
              id: g.id,
              name: g.name,
              subject_id: g.subjectId,
              subject_code: g.subjectCode,
              subject_name: g.subjectName,
              topic: g.topic,
              description: g.description,
              semester: g.semester,
              status: g.status,
              deadline: g.deadline,
              drive_url: g.driveUrl,
              repo_url: g.repoUrl,
              meeting_url: g.meetingUrl,
              chat_url: g.chatUrl,
              members: g.members,
              tasks: g.tasks,
              updated_at: new Date().toISOString(),
            }));
            await supabase.from("group_projects").upsert(rowsFallback);
          }
        } catch (err) {
          console.error("Supabase upsert group_projects error:", err);
        }
      }
    },
    [isSupabaseActive]
  );

  // Thêm mới nhóm đồ án
  const addGroup = useCallback(
    async (formData: GroupProjectFormData) => {
      const newGroup: GroupProject = {
        ...formData,
        id: `grp-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const updated = [newGroup, ...groups];
      await saveGroups(updated);
      return newGroup;
    },
    [groups, saveGroups]
  );

  // Cập nhật thông tin nhóm đồ án
  const updateGroup = useCallback(
    async (id: string, updates: Partial<GroupProject>) => {
      const updated = groups.map((g) =>
        g.id === id ? { ...g, ...updates, updatedAt: new Date().toISOString() } : g
      );
      await saveGroups(updated);
    },
    [groups, saveGroups]
  );

  // Xoá nhóm đồ án
  const deleteGroup = useCallback(
    async (id: string) => {
      const updated = groups.filter((g) => g.id !== id);
      await saveGroups(updated);

      if (supabase && isSupabaseActive) {
        try {
          await supabase.from("group_projects").delete().eq("id", id);
        } catch (err) {
          console.error("Supabase delete group error:", err);
        }
      }
    },
    [groups, isSupabaseActive, saveGroups]
  );

  // Thêm một hoặc nhiều thành viên vào nhóm trong 1 lần cập nhật
  const addMembers = useCallback(
    async (groupId: string, membersData: Omit<GroupMember, "id">[]) => {
      if (membersData.length === 0) return;
      const baseTs = Date.now();
      const newMembers: GroupMember[] = membersData.map((memberData, index) => ({
        ...memberData,
        id: `mem-${baseTs}-${index}`,
      }));
      const updated = groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              members: [...g.members, ...newMembers],
              updatedAt: new Date().toISOString(),
            }
          : g
      );
      await saveGroups(updated);
    },
    [groups, saveGroups]
  );

  // Thêm thành viên vào nhóm
  const addMember = useCallback(
    async (groupId: string, memberData: Omit<GroupMember, "id">) => {
      await addMembers(groupId, [memberData]);
    },
    [addMembers]
  );

  // Cập nhật thông tin thành viên (Tên, MSSV, Vai trò) và tự đồng bộ tên trên các đầu việc đã giao
  const updateMember = useCallback(
    async (
      groupId: string,
      memberId: string,
      updates: { name?: string; studentId?: string; role?: GroupMemberRole }
    ) => {
      const updated = groups.map((g) => {
        if (g.id !== groupId) return g;
        let updatedMemberName: string | undefined;
        const nextMembers = g.members.map((m) => {
          if (m.id !== memberId) return m;
          const nextName =
            updates.name !== undefined ? updates.name.trim() || m.name : m.name;
          updatedMemberName = nextName;
          const nextRole = updates.role ?? m.role;
          return {
            ...m,
            name: nextName,
            studentId:
              updates.studentId !== undefined
                ? updates.studentId.trim() || undefined
                : m.studentId,
            role: nextRole,
            avatarColor: isSelfGroupMember(m)
              ? m.avatarColor
              : nextRole === "leader"
              ? "#7D39EB"
              : nextRole === "secretary"
              ? "#EC4899"
              : "#3B82F6",
          };
        });

        const memberNameMap = new Map(nextMembers.map((m) => [m.id, m.name]));
        const nextTasks = (g.tasks || []).map((t) => {
          let changed = false;
          let assigneeName = t.assigneeName;
          let assigneeNames = t.assigneeNames;
          if (t.assigneeMemberId === memberId && updatedMemberName) {
            assigneeName = updatedMemberName;
            changed = true;
          }
          if (Array.isArray(t.assigneeMemberIds) && t.assigneeMemberIds.includes(memberId)) {
            assigneeNames = t.assigneeMemberIds.map(
              (id) => memberNameMap.get(id) || ""
            ).filter(Boolean);
            changed = true;
          }
          return changed ? { ...t, assigneeName, assigneeNames } : t;
        });

        return {
          ...g,
          members: nextMembers,
          tasks: nextTasks,
          updatedAt: new Date().toISOString(),
        };
      });
      await saveGroups(updated);
    },
    [groups, saveGroups]
  );

  // Cập nhật vai trò thành viên trong nhóm
  const updateMemberRole = useCallback(
    async (groupId: string, memberId: string, role: GroupMemberRole) => {
      const updated = groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              members: g.members.map((m) =>
                m.id === memberId
                  ? {
                      ...m,
                      role,
                      avatarColor: isSelfGroupMember(m)
                        ? m.avatarColor
                        : role === "leader"
                        ? "#7D39EB"
                        : role === "secretary"
                        ? "#EC4899"
                        : "#3B82F6",
                    }
                  : m
              ),
              updatedAt: new Date().toISOString(),
            }
          : g
      );
      await saveGroups(updated);
    },
    [groups, saveGroups]
  );

  // Cập nhật hoặc xoá thành viên
  const removeMember = useCallback(
    async (groupId: string, memberId: string) => {
      const updated = groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              members: g.members.filter((m) => m.id !== memberId),
              updatedAt: new Date().toISOString(),
            }
          : g
      );
      await saveGroups(updated);
    },
    [groups, saveGroups]
  );

  // Thêm nhiệm vụ nhóm (hỗ trợ chọn 1 hoặc nhiều thành viên phụ trách)
  const addTask = useCallback(
    async (groupId: string, taskData: Omit<GroupTask, "id" | "groupId" | "createdAt">) => {
      const group = groups.find((g) => g.id === groupId);
      const members = group?.members || [];
      const rawIds =
        Array.isArray(taskData.assigneeMemberIds) && taskData.assigneeMemberIds.length > 0
          ? taskData.assigneeMemberIds
          : taskData.assigneeMemberId
          ? [taskData.assigneeMemberId]
          : [];
      const validMembers = rawIds
        .map((id) => members.find((m) => m.id === id))
        .filter((m): m is GroupMember => Boolean(m));

      const newTask: GroupTask = {
        ...taskData,
        id: `gt-${Date.now()}`,
        groupId,
        assigneeMemberId: validMembers[0]?.id || taskData.assigneeMemberId,
        assigneeName: validMembers[0]?.name || taskData.assigneeName,
        assigneeMemberIds:
          validMembers.length > 0 ? validMembers.map((m) => m.id) : undefined,
        assigneeNames:
          validMembers.length > 0 ? validMembers.map((m) => m.name) : undefined,
        createdAt: new Date().toISOString(),
      };

      const updated = groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              tasks: [...g.tasks, newTask],
              updatedAt: new Date().toISOString(),
            }
          : g
      );
      await saveGroups(updated);
    },
    [groups, saveGroups]
  );

  // Phân công lại 1 hoặc nhiều người phụ trách cho nhiệm vụ nhóm
  const assignTask = useCallback(
    async (groupId: string, taskId: string, memberIds: string[]) => {
      const group = groups.find((g) => g.id === groupId);
      if (!group) return;
      const validMembers = memberIds
        .map((id) => group.members.find((m) => m.id === id))
        .filter((m): m is GroupMember => Boolean(m));

      const updated = groups.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          tasks: g.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  assigneeMemberId: validMembers[0]?.id,
                  assigneeName: validMembers[0]?.name,
                  assigneeMemberIds:
                    validMembers.length > 0 ? validMembers.map((m) => m.id) : undefined,
                  assigneeNames:
                    validMembers.length > 0 ? validMembers.map((m) => m.name) : undefined,
                }
              : t
          ),
          updatedAt: new Date().toISOString(),
        };
      });
      await saveGroups(updated);
    },
    [groups, saveGroups]
  );

  // Đánh dấu thành viên là chính người dùng hiện tại ("Tôi")
  const setCurrentUserMember = useCallback(
    async (groupId: string, memberId: string) => {
      const updated = groups.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          members: g.members.map((m) => ({
            ...m,
            isCurrentUser: m.id === memberId,
          })),
          updatedAt: new Date().toISOString(),
        };
      });
      await saveGroups(updated);
    },
    [groups, saveGroups]
  );

  // Cập nhật trạng thái nhiệm vụ (todo, in_progress, review, done)
  const updateTaskStatus = useCallback(
    async (groupId: string, taskId: string, newStatus: GroupTaskStatus) => {
      const updated = groups.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          tasks: g.tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)),
          updatedAt: new Date().toISOString(),
        };
      });
      await saveGroups(updated);
    },
    [groups, saveGroups]
  );

  // Xoá nhiệm vụ
  const deleteTask = useCallback(
    async (groupId: string, taskId: string) => {
      const updated = groups.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          tasks: g.tasks.filter((t) => t.id !== taskId),
          updatedAt: new Date().toISOString(),
        };
      });
      await saveGroups(updated);
    },
    [groups, saveGroups]
  );

  // Đồng bộ thông tin thành viên "bản thân" trong các nhóm với Hồ sơ cá nhân
  const { synced: syncedGroups, changed: hasProfileSyncDiff } = useMemo(
    () => syncGroupsWithProfile(groups, profile),
    [groups, profile]
  );

  useEffect(() => {
    if (!isLoading && !isProfileLoading && hasProfileSyncDiff) {
      saveGroups(syncedGroups);
    }
  }, [isLoading, isProfileLoading, hasProfileSyncDiff, syncedGroups, saveGroups]);

  // Thống kê tổng hợp các nhóm
  const stats = useMemo(() => {
    const totalGroups = syncedGroups.length;
    let totalMembers = 0;
    let totalTasks = 0;
    let completedTasks = 0;
    let upcomingDeadlines = 0;

    const now = Date.now();
    const sevenDaysFromNow = now + 7 * 24 * 60 * 60 * 1000;

    syncedGroups.forEach((g) => {
      totalMembers += g.members.length;
      totalTasks += g.tasks.length;
      completedTasks += g.tasks.filter((t) => t.status === "done").length;

      if (g.deadline) {
        const d = new Date(g.deadline).getTime();
        if (d >= now && d <= sevenDaysFromNow) {
          upcomingDeadlines++;
        }
      }
    });

    const overallProgress =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return {
      totalGroups,
      totalMembers,
      totalTasks,
      completedTasks,
      overallProgress,
      upcomingDeadlines,
    };
  }, [syncedGroups]);

  return {
    groups: syncedGroups,
    stats,
    isLoading,
    isSupabaseActive,
    errorMessage,
    addGroup,
    updateGroup,
    deleteGroup,
    addMember,
    addMembers,
    updateMember,
    updateMemberRole,
    setCurrentUserMember,
    removeMember,
    addTask,
    assignTask,
    updateTaskStatus,
    deleteTask,
    updateGroupGradeScore: async (groupId: string, score: number | null) => {
      const target = groups.find((g) => g.id === groupId);
      if (!target) return;
      const updated = groups.map((g) =>
        g.id === groupId ? { ...g, gradeScore: score, updatedAt: new Date().toISOString() } : g
      );
      await saveGroups(updated);

      // Đồng bộ sang bảng điểm course_grades
      if (typeof window !== "undefined") {
        try {
          const rawGrades = localStorage.getItem("levrn_course_grades_data");
          if (rawGrades) {
            const list = JSON.parse(rawGrades);
            if (Array.isArray(list)) {
              let changed = false;
              const synced = list.map((cg: any) => {
                const isMatchSub = (target.subjectId && cg.subjectId === target.subjectId) ||
                  (target.subjectCode && cg.subjectCode === target.subjectCode);
                if (isMatchSub && Array.isArray(cg.components)) {
                  const newComps = cg.components.map((comp: any) => {
                    const isMatchComp = (target.gradeComponentId && comp.id === target.gradeComponentId) ||
                      (target.gradeComponentName && comp.name === target.gradeComponentName);
                    if (isMatchComp) {
                      changed = true;
                      return { ...comp, score };
                    }
                    return comp;
                  });
                  if (changed) {
                    return { ...cg, components: newComps, updatedAt: new Date().toISOString() };
                  }
                }
                return cg;
              });

              if (changed) {
                localStorage.setItem("levrn_course_grades_data", JSON.stringify(synced));
                window.dispatchEvent(new Event("levrn_grades_updated"));

                if (supabase && isSupabaseActive) {
                  const targetCourse = synced.find((cg: any) =>
                    (target.subjectId && cg.subjectId === target.subjectId) ||
                    (target.subjectCode && cg.subjectCode === target.subjectCode)
                  );
                  if (targetCourse) {
                    supabase.from("course_grades").update({
                      components: targetCourse.components,
                      updated_at: new Date().toISOString(),
                    }).eq("id", targetCourse.id).then();
                  }
                }
              }
            }
          }
        } catch (e) {
          console.error("Lỗi đồng bộ sang course_grades:", e);
        }
      }
    },
    refreshGroups: loadData,
  };
}
