"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useSubjects } from "@/hooks/useSubjects";
import { useStudyPlans } from "@/hooks/useStudyPlans";
import { useGroups } from "@/hooks/useGroups";
import { useExternalActivities } from "@/hooks/useExternalActivities";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useAppSettings } from "@/hooks/useAppSettings";
import { PlanHeader, PlanSectionTab } from "@/components/plans/PlanHeader";
import { PlanToolbar, PlanSortKey, PlanSourceFilter } from "@/components/plans/PlanToolbar";
import { TaskListView, UnifiedPlanTask } from "@/components/plans/TaskListView";
import { TaskFormDialog } from "@/components/plans/TaskFormDialog";
import { ExternalActivitiesSection } from "@/components/plans/ExternalActivitiesSection";
import { ExternalActivityModal } from "@/components/plans/ExternalActivityModal";
import { ExternalActivityDetailDialog } from "@/components/plans/ExternalActivityDetailDialog";
import { GoogleTasksModal } from "@/components/tasks/GoogleTasksModal";
import { GroupsSection } from "@/components/groups/GroupsSection";
import { GroupProjectModal } from "@/components/groups/GroupProjectModal";
import { GroupDetailDialog } from "@/components/groups/GroupDetailDialog";
import { TabContentSkeleton } from "@/components/ui/page-skeleton";
import {
  StudyTask,
  StudyTaskFormData,
  StudyTaskStatus,
  STUDY_CLASSIFICATIONS,
  normalizeStudyClassification,
  ExternalActivity,
  ExternalActivityFormData,
  EXTERNAL_ACTIVITY_CATEGORIES,
  GroupProject,
  GroupProjectFormData,
} from "@/lib/types";
import { filterExternalTaskForCurrentUser } from "@/lib/externalActivityUtils";

// Helper lấy ngày YYYY-MM-DD
function getTodayString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getTomorrowString(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function PlansPage() {
  const { subjects } = useSubjects();
  const {
    groups,
    stats: groupStats,
    isLoading: isGroupsLoading,
    addGroup,
    updateGroup,
    deleteGroup,
    addMember,
    addMembers,
    updateMemberRole,
    removeMember,
    addTask: addGroupTask,
    updateTaskStatus: updateGroupTaskStatus,
    deleteTask: deleteGroupTask,
    updateGroupGradeScore,
    refreshGroups,
  } = useGroups();
  const {
    activities: externalActivities,
    stats: externalStats,
    addActivity,
    updateActivity,
    deleteActivity,
    addTaskToActivity,
    toggleActivityTaskStatus,
    deleteActivityTask,
    addSubtaskToActivityTask,
    toggleActivitySubtask,
    deleteActivitySubtask,
    addMembersToActivity,
    updateActivityMemberRole,
    setCurrentUserActivityMember,
    removeActivityMember,
    assignActivityTask,
    assignActivitySubtask,
    refreshActivities,
  } = useExternalActivities();

  const { profile } = useUserProfile();
  const { settings } = useAppSettings();
  const [activeSection, setActiveSection] = useState<PlanSectionTab>("personal");
  const [isSwitchingSection, setIsSwitchingSection] = useState(false);
  const switchTimerRef = useRef<number | null>(null);

  // State modal Nhóm đồ án
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupToEdit, setGroupToEdit] = useState<GroupProject | null>(null);
  const [detailGroupId, setDetailGroupId] = useState<string | null>(null);

  const currentDetailGroup = useMemo(
    () => groups.find((g) => g.id === detailGroupId) || null,
    [groups, detailGroupId]
  );

  // Đọc ?tab=personal|groups|external khi điều hướng vào /plans
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "groups" || tab === "external" || tab === "personal") {
      setActiveSection(tab);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
    };
  }, []);

  const handleChangeSection = useCallback(
    (next: PlanSectionTab) => {
      if (next === activeSection) return;
      setActiveSection(next);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        if (next === "personal") {
          url.searchParams.delete("tab");
        } else {
          url.searchParams.set("tab", next);
        }
        window.history.replaceState({}, "", url.toString());
      }
      if (settings.reduceMotion) return;
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
      setIsSwitchingSection(true);
      switchTimerRef.current = window.setTimeout(() => {
        setIsSwitchingSection(false);
      }, 190);
    },
    [activeSection, settings.reduceMotion]
  );
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ExternalActivity | null>(null);
  const [detailActivityId, setDetailActivityId] = useState<string | null>(null);

  const currentDetailActivity = useMemo(
    () => externalActivities.find((a) => a.id === detailActivityId) || null,
    [externalActivities, detailActivityId]
  );
  const {
    tasks,
    isLoading,
    isSupabaseActive,
    errorMessage,
    stats,
    addTask,
    updateTask,
    updateTaskStatus,
    toggleTaskComplete,
    deleteTask,
    rescheduleTask,
    refreshTasks,
  } = useStudyPlans();

  // Google Tasks modal
  const [isGoogleTasksOpen, setIsGoogleTasksOpen] = useState(false);

  // Bộ lọc & Sắp xếp
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<PlanSortKey>("deadline_asc");
  const [selectedSource, setSelectedSource] = useState<PlanSourceFilter>("ALL");
  const [selectedSubjectId, setSelectedSubjectId] = useState("ALL");
  const [selectedClassification, setSelectedClassification] = useState("ALL");
  const [selectedTimeFilter, setSelectedTimeFilter] = useState("ALL");
  const [selectedPriority, setSelectedPriority] = useState("ALL");

  // State Dialog Thêm / Sửa
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [dialogStatus, setDialogStatus] = useState<StudyTaskStatus>("todo");
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Đặt lại toàn bộ bộ lọc
  const handleResetFilters = useCallback(() => {
    setSelectedSource("ALL");
    setSelectedSubjectId("ALL");
    setSelectedClassification("ALL");
    setSelectedTimeFilter("ALL");
    setSelectedPriority("ALL");
    setSearchQuery("");
  }, []);

  // Tính khoảng ngày tuần hiện tại (Thứ 2 -> Chủ Nhật)
  const weekRange = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diffToMonday = (dayOfWeek + 6) % 7;
    const monday = new Date(today);
    monday.setDate(today.getDate() - diffToMonday);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const format = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };

    return {
      start: format(monday),
      end: format(sunday),
    };
  }, []);

  // Hợp nhất toàn bộ nhiệm vụ từ 3 nguồn: Cá nhân + Nhóm + Hoạt động ngoài
  const allUnifiedTasks = useMemo<UnifiedPlanTask[]>(() => {
    const subjectsMap = new Map(subjects.map((s) => [s.id, s]));
    const list: UnifiedPlanTask[] = [];

    // 1. Cá nhân (StudyTask)
    tasks.forEach((t) => {
      const sub = subjectsMap.get(t.subjectId);
      const cls = normalizeStudyClassification(t.classification);
      const clsMeta = STUDY_CLASSIFICATIONS[cls];
      list.push({
        id: t.id,
        source: "personal",
        title: t.title,
        code: sub?.code || "MÔN",
        codeTooltip: sub ? `[${sub.code}] ${sub.name}` : "Môn học",
        categoryLabel: clsMeta.label,
        shortCategoryLabel: clsMeta.shortLabel,
        deadline: t.deadline,
        date: t.date,
        durationMinutes: t.durationMinutes,
        priority: t.priority,
        completed: t.status === "completed",
        materials: t.materials,
        submissionUrl: t.submissionUrl,
        personalTask: t,
      });
    });

    // 2. Nhóm (GroupProject.tasks)
    groups.forEach((grp) => {
      (grp.tasks || []).forEach((gt) => {
        const materials = [];
        if (grp.driveUrl) materials.push({ id: `${gt.id}-drive`, title: "Google Drive nhóm", url: grp.driveUrl });
        if (grp.repoUrl) materials.push({ id: `${gt.id}-repo`, title: "Kho tài liệu / Repo", url: grp.repoUrl });
        list.push({
          id: gt.id,
          source: "group",
          title: gt.title,
          code: grp.subjectCode || "NHÓM",
          codeTooltip: `${grp.name} · ${grp.subjectName}`,
          categoryLabel: "Nhóm đồ án",
          shortCategoryLabel: "Nhóm",
          deadline: gt.dueDate,
          date: gt.dueDate ? gt.dueDate.slice(0, 10) : undefined,
          priority: gt.priority,
          completed: gt.status === "done",
          materials: materials.length > 0 ? materials : undefined,
          assigneeName: gt.assigneeName,
          groupId: grp.id,
          groupProject: grp,
        });
      });
    });

    // 3. Hoạt động ngoài (ExternalActivity.tasks + subtasks — lọc thông minh theo "Tôi" cho chế độ Nhóm)
    externalActivities.forEach((act) => {
      const catMeta =
        EXTERNAL_ACTIVITY_CATEGORIES[act.category] || EXTERNAL_ACTIVITY_CATEGORIES.other;
      (act.tasks || []).forEach((et) => {
        const filtered = filterExternalTaskForCurrentUser(act, et);
        if (!filtered.include) return;

        const materials = [];
        if (et.materialUrl) {
          materials.push({ id: `${et.id}-mat`, title: "Tài liệu đầu việc", url: et.materialUrl });
        }
        if (act.driveUrl) {
          materials.push({ id: `${et.id}-drive`, title: `Drive [${act.code}]`, url: act.driveUrl });
        }
        list.push({
          id: et.id,
          source: "external",
          title: et.title,
          code: act.code || "NGOÀI",
          codeTooltip: `[${act.code}] ${act.name}`,
          categoryLabel:
            act.participationMode === "group"
              ? `Nhóm ngoài · ${catMeta.label}`
              : `Ngoài · ${catMeta.label}`,
          shortCategoryLabel:
            act.participationMode === "group" ? `Nhóm · ${catMeta.label}` : catMeta.label,
          deadline: et.deadline,
          date: et.deadline ? et.deadline.slice(0, 10) : undefined,
          priority: et.priority,
          completed: et.status === "done",
          materials: materials.length > 0 ? materials : undefined,
          submissionUrl: et.submissionUrl || act.referenceUrl,
          subtasks: filtered.visibleSubtasks,
          milestone: et.milestone,
          assigneeName: et.assigneeName,
          activityId: act.id,
          externalActivity: act,
        });
      });
    });

    return list;
  }, [tasks, groups, externalActivities, subjects]);

  // Thống kê tổng hợp toàn bộ nhiệm vụ duy nhất (KPI Strip ở Tab 1)
  const unifiedStats = useMemo(() => {
    const todayStr = getTodayString();
    const nowTs = Date.now();
    let overdueCount = 0;
    let weekCount = 0;
    let weekCompletedCount = 0;
    let totalCompleted = 0;

    allUnifiedTasks.forEach((item) => {
      if (item.completed) totalCompleted += 1;
      const dateStr = item.deadline ? item.deadline.slice(0, 10) : item.date;

      if (dateStr && dateStr >= weekRange.start && dateStr <= weekRange.end) {
        weekCount += 1;
        if (item.completed) weekCompletedCount += 1;
      }

      if (!item.completed) {
        if (item.deadline) {
          const trimmed = item.deadline.trim();
          const ts = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
            ? new Date(
                Number(trimmed.slice(0, 4)),
                Number(trimmed.slice(5, 7)) - 1,
                Number(trimmed.slice(8, 10)),
                23,
                59,
                59,
                999
              ).getTime()
            : new Date(trimmed).getTime();
          if (!isNaN(ts) && ts < nowTs) overdueCount += 1;
        } else if (item.date && item.date < todayStr) {
          overdueCount += 1;
        }
      }
    });

    const totalCount = allUnifiedTasks.length;
    const weekProgressPercent =
      weekCount > 0 ? Math.round((weekCompletedCount / weekCount) * 100) : 0;

    return {
      overdueCount,
      weekCount,
      weekCompletedCount,
      totalCompleted,
      totalCount,
      weekProgressPercent,
    };
  }, [allUnifiedTasks, weekRange]);

  // Helper lấy mốc thời gian sắp xếp (ưu tiên deadline, fallback date, không có hạn xếp cuối)
  const getUnifiedSortTimestamp = (item: UnifiedPlanTask): number => {
    if (item.deadline) {
      const trimmed = item.deadline.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        const [y, m, d] = trimmed.split("-").map(Number);
        return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
      }
      const ts = new Date(trimmed).getTime();
      if (!isNaN(ts)) return ts;
    }
    if (item.date && /^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
      const [y, m, d] = item.date.split("-").map(Number);
      return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
    }
    return Number.MAX_SAFE_INTEGER;
  };

  // Lọc và sắp xếp danh sách nhiệm vụ duy nhất
  const filteredUnifiedTasks = useMemo(() => {
    const todayStr = getTodayString();
    const tomorrowStr = getTomorrowString();

    const filtered = allUnifiedTasks.filter((item) => {
      // 1. Nguồn nhiệm vụ
      if (selectedSource !== "ALL" && item.source !== selectedSource) {
        return false;
      }

      // 2. Từ khoá tìm kiếm (khớp cả tiêu đề, mã, mốc và tên sub-task)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchCode = item.code.toLowerCase().includes(q);
        const matchTooltip = item.codeTooltip?.toLowerCase().includes(q);
        const matchMilestone = item.milestone?.toLowerCase().includes(q);
        const matchSub = (item.subtasks || []).some((s) =>
          s.text.toLowerCase().includes(q)
        );
        if (!matchTitle && !matchCode && !matchTooltip && !matchMilestone && !matchSub) {
          return false;
        }
      }

      // 3. Môn học
      if (selectedSubjectId !== "ALL") {
        if (item.source === "personal") {
          if (item.personalTask?.subjectId !== selectedSubjectId) return false;
        } else if (item.source === "group") {
          if (item.groupProject?.subjectId !== selectedSubjectId) return false;
        } else {
          return false;
        }
      }

      // 4. Phân loại chiến lược (áp dụng cho nhiệm vụ cá nhân)
      if (selectedClassification !== "ALL") {
        if (
          item.source !== "personal" ||
          item.personalTask?.classification !== selectedClassification
        ) {
          return false;
        }
      }

      // 5. Độ ưu tiên
      if (selectedPriority !== "ALL" && (item.priority || "medium") !== selectedPriority) {
        return false;
      }

      // 6. Thời gian
      const itemDate = item.deadline ? item.deadline.slice(0, 10) : item.date;
      if (selectedTimeFilter === "today" && itemDate !== todayStr) {
        return false;
      }
      if (selectedTimeFilter === "tomorrow" && itemDate !== tomorrowStr) {
        return false;
      }
      if (selectedTimeFilter === "week") {
        if (!itemDate || itemDate < weekRange.start || itemDate > weekRange.end) {
          return false;
        }
      }

      return true;
    });

    const priorityRank: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
    return [...filtered].sort((a, b) => {
      // Đưa nhiệm vụ đã hoàn thành xuống cuối
      if (a.completed !== b.completed) return a.completed ? 1 : -1;

      if (sortBy === "name_asc") {
        return a.title.localeCompare(b.title, "vi");
      }
      if (sortBy === "priority_desc") {
        const pA = priorityRank[a.priority || "medium"] || 2;
        const pB = priorityRank[b.priority || "medium"] || 2;
        if (pA !== pB) return pB - pA;
      }
      const tsA = getUnifiedSortTimestamp(a);
      const tsB = getUnifiedSortTimestamp(b);
      if (tsA !== tsB) {
        // Mục không có deadline luôn nằm sau mục có deadline
        if (tsA === Number.MAX_SAFE_INTEGER) return 1;
        if (tsB === Number.MAX_SAFE_INTEGER) return -1;
        return sortBy === "deadline_desc" ? tsB - tsA : tsA - tsB;
      }
      return a.title.localeCompare(b.title, "vi");
    });
  }, [
    allUnifiedTasks,
    selectedSource,
    searchQuery,
    sortBy,
    selectedSubjectId,
    selectedClassification,
    selectedPriority,
    selectedTimeFilter,
    weekRange,
  ]);

  // Làm mới dữ liệu
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refreshTasks(), refreshGroups(), refreshActivities()]);
    setIsRefreshing(false);
  };

  // Mở Dialog thêm mới theo phân khu đang mở
  const handleAddNew = () => {
    if (activeSection === "external") {
      setEditingActivity(null);
      setActivityModalOpen(true);
      return;
    }
    if (activeSection === "groups") {
      setGroupToEdit(null);
      setGroupModalOpen(true);
      return;
    }
    setEditingTask(null);
    setDialogStatus("todo");
    setTaskDialogOpen(true);
  };

  const handleSaveGroup = async (data: GroupProjectFormData, id?: string) => {
    if (id) {
      await updateGroup(id, data);
    } else {
      await addGroup(data);
    }
  };

  const handleActivitySubmit = async (formData: ExternalActivityFormData) => {
    if (editingActivity) {
      return await updateActivity(editingActivity.id, formData);
    }
    return await addActivity(formData);
  };

  // Mở Dialog thêm mới với trạng thái chỉ định từ cột Kanban
  const handleAddNewWithStatus = (status: StudyTaskStatus) => {
    setEditingTask(null);
    setDialogStatus(status);
    setTaskDialogOpen(true);
  };

  // Mở Dialog chỉnh sửa nhiệm vụ
  const handleEditTask = (task: StudyTask) => {
    setEditingTask(task);
    setDialogStatus(task.status);
    setTaskDialogOpen(true);
  };

  // Dời sang ngày mai
  const handleRescheduleTomorrow = async (id: string) => {
    await rescheduleTask(id, getTomorrowString());
  };

  // Mở nhanh theo 3 lựa chọn ở nút (+) trên tab Tất cả nhiệm vụ
  const handleAddPersonalTaskQuick = () => {
    setEditingTask(null);
    setDialogStatus("todo");
    setTaskDialogOpen(true);
  };

  const handleAddGroupTaskQuick = () => {
    if (groups.length > 0) {
      setDetailGroupId(groups[0].id);
    } else {
      setGroupToEdit(null);
      setGroupModalOpen(true);
    }
  };

  const handleAddExternalTaskQuick = () => {
    if (externalActivities.length > 0) {
      setDetailActivityId(externalActivities[0].id);
    } else {
      setEditingActivity(null);
      setActivityModalOpen(true);
    }
  };

  // Thao tác 2 chiều trên danh sách nhiệm vụ hợp nhất
  const handleToggleUnifiedComplete = async (item: UnifiedPlanTask) => {
    if (item.source === "personal") {
      await toggleTaskComplete(item.id);
    } else if (item.source === "group" && item.groupId) {
      await updateGroupTaskStatus(item.groupId, item.id, item.completed ? "in_progress" : "done");
    } else if (item.source === "external" && item.activityId) {
      await toggleActivityTaskStatus(item.activityId, item.id, item.completed ? "todo" : "done");
    }
  };

  const handleOpenUnifiedItem = (item: UnifiedPlanTask) => {
    if (item.source === "personal" && item.personalTask) {
      handleEditTask(item.personalTask);
    } else if (item.source === "group" && item.groupId) {
      setDetailGroupId(item.groupId);
    } else if (item.source === "external" && item.activityId) {
      setDetailActivityId(item.activityId);
    }
  };

  const handleDeleteUnifiedItem = async (item: UnifiedPlanTask) => {
    if (item.source === "personal") {
      await deleteTask(item.id);
    } else if (item.source === "group" && item.groupId) {
      await deleteGroupTask(item.groupId, item.id);
    } else if (item.source === "external" && item.activityId) {
      await deleteActivityTask(item.activityId, item.id);
    }
  };

  // Lưu nhiệm vụ từ Form Dialog
  const handleTaskSubmit = async (formData: StudyTaskFormData) => {
    if (editingTask) {
      return await updateTask(editingTask.id, formData);
    } else {
      return await addTask(formData);
    }
  };

  return (
    <div className="flex flex-col gap-3.5 h-[calc(100vh-3rem-1.75rem)] sm:h-[calc(100vh-3rem-2rem)] lg:h-[calc(100vh-2.5rem)] min-h-[480px] overflow-hidden">
      {/* 1. Header Trang + Thanh công cụ (Ghim cố định phía trên) */}
      <div className="shrink-0 space-y-4">
        <PlanHeader
          stats={unifiedStats}
          activeSection={activeSection}
          onChangeSection={handleChangeSection}
          groupsCount={groups.length}
          externalCount={externalActivities.length}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
          onAddNew={handleAddNew}
          onAddPersonalTask={handleAddPersonalTaskQuick}
          onAddGroupTaskQuick={handleAddGroupTaskQuick}
          onAddExternalTaskQuick={handleAddExternalTaskQuick}
          onGoogleTasks={() => setIsGoogleTasksOpen(true)}
          isSupabaseActive={isSupabaseActive}
          errorMessage={errorMessage}
        />

        {activeSection === "personal" && (
          <PlanToolbar
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            selectedSource={selectedSource}
            onSelectSource={setSelectedSource}
            selectedSubjectId={selectedSubjectId}
            onSelectSubjectId={setSelectedSubjectId}
            selectedClassification={selectedClassification}
            onSelectClassification={setSelectedClassification}
            selectedTimeFilter={selectedTimeFilter}
            onSelectTimeFilter={setSelectedTimeFilter}
            selectedPriority={selectedPriority}
            onSelectPriority={setSelectedPriority}
            onResetFilters={handleResetFilters}
            subjects={subjects}
          />
        )}
      </div>

      {/* 3. Khu vực hiển thị danh sách theo phân khu đang chọn */}
      {isSwitchingSection ? (
        <TabContentSkeleton rows={6} />
      ) : activeSection === "groups" ? (
        <GroupsSection
          groups={groups}
          stats={groupStats}
          isLoading={isGroupsLoading}
          onSelectGroup={(grp) => setDetailGroupId(grp.id)}
          onEditGroup={(grp) => {
            setGroupToEdit(grp);
            setGroupModalOpen(true);
          }}
          onDeleteGroup={deleteGroup}
          onCreateGroup={() => {
            setGroupToEdit(null);
            setGroupModalOpen(true);
          }}
        />
      ) : activeSection === "external" ? (
        <ExternalActivitiesSection
          activities={externalActivities}
          stats={externalStats}
          onSelectActivity={(act) => setDetailActivityId(act.id)}
        />
      ) : isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center space-y-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-xs text-muted-foreground font-medium">Đang tải kế hoạch học tập...</p>
        </div>
      ) : (
        <TaskListView
          items={filteredUnifiedTasks}
          subjects={subjects}
          onToggleComplete={handleToggleUnifiedComplete}
          onOpenItem={handleOpenUnifiedItem}
          onDeleteItem={handleDeleteUnifiedItem}
          onToggleExternalSubtask={async (actId, taskId, subId) => {
            await toggleActivitySubtask(actId, taskId, subId);
          }}
          onAddExternalSubtask={addSubtaskToActivityTask}
          onDeleteExternalSubtask={async (actId, taskId, subId) => {
            await deleteActivitySubtask(actId, taskId, subId);
          }}
        />
      )}

      {/* 4. Dialog Thêm / Sửa Nhiệm vụ Môn học */}
      <TaskFormDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        onSubmit={handleTaskSubmit}
        initialData={editingTask}
        defaultDate={getTodayString()}
        defaultStatus={dialogStatus}
        subjects={subjects}
      />

      {/* 5. Dialog Tạo / Sửa Hoạt động ngoài */}
      <ExternalActivityModal
        open={activityModalOpen}
        onOpenChange={setActivityModalOpen}
        initialData={editingActivity}
        onSubmit={handleActivitySubmit}
      />

      {/* 6. Dialog Chi tiết Hoạt động ngoài & Quản lý Đầu việc / Mốc */}
      <ExternalActivityDetailDialog
        open={Boolean(currentDetailActivity)}
        onOpenChange={(open) => {
          if (!open) setDetailActivityId(null);
        }}
        activity={currentDetailActivity}
        onEditActivity={(act) => {
          setEditingActivity(act);
          setActivityModalOpen(true);
        }}
        onDeleteActivity={async (id) => {
          await deleteActivity(id);
        }}
        onAddTask={addTaskToActivity}
        onToggleTask={async (actId, taskId) => {
          await toggleActivityTaskStatus(actId, taskId);
        }}
        onDeleteTask={async (actId, taskId) => {
          await deleteActivityTask(actId, taskId);
        }}
        onAddSubtask={addSubtaskToActivityTask}
        onToggleSubtask={async (actId, taskId, subId) => {
          await toggleActivitySubtask(actId, taskId, subId);
        }}
        onDeleteSubtask={async (actId, taskId, subId) => {
          await deleteActivitySubtask(actId, taskId, subId);
        }}
        onAddMembers={addMembersToActivity}
        onUpdateMemberRole={updateActivityMemberRole}
        onSetCurrentUserMember={setCurrentUserActivityMember}
        onRemoveMember={removeActivityMember}
        onAssignTask={assignActivityTask}
        onAssignSubtask={assignActivitySubtask}
        onSwitchToGroup={async (actId) => {
          const act = externalActivities.find((a) => a.id === actId);
          const existingMembers = Array.isArray(act?.members) ? act!.members! : [];
          const nextMembers =
            existingMembers.length > 0
              ? existingMembers
              : [
                  {
                    id: `ext-mem-${Date.now().toString(36)}-self`,
                    name: profile.fullName?.trim() || "Tôi",
                    studentId: profile.studentId?.trim() || undefined,
                    role: "leader" as const,
                    isCurrentUser: true,
                  },
                ];
          return await updateActivity(actId, {
            participationMode: "group",
            members: nextMembers,
          });
        }}
      />

      {/* Dialog Tạo / Sửa Nhóm đồ án */}
      <GroupProjectModal
        open={groupModalOpen}
        onOpenChange={setGroupModalOpen}
        subjects={subjects}
        groupToEdit={groupToEdit}
        onSave={handleSaveGroup}
      />

      {/* Dialog Chi tiết Nhóm đồ án (Kanban + Thành viên + Điểm) */}
      <GroupDetailDialog
        open={Boolean(currentDetailGroup)}
        onOpenChange={(open) => {
          if (!open) setDetailGroupId(null);
        }}
        group={currentDetailGroup}
        onAddTask={addGroupTask}
        onUpdateTaskStatus={updateGroupTaskStatus}
        onDeleteTask={deleteGroupTask}
        onAddMember={addMember}
        onAddMembers={addMembers}
        onUpdateMemberRole={updateMemberRole}
        onRemoveMember={removeMember}
        onUpdateGradeScore={updateGroupGradeScore}
        onEdit={(grp) => {
          setGroupToEdit(grp);
          setGroupModalOpen(true);
        }}
      />

      {/* Google Tasks Sync Modal */}
      <GoogleTasksModal
        isOpen={isGoogleTasksOpen}
        onClose={() => setIsGoogleTasksOpen(false)}
        personalTasks={tasks}
        groups={groups}
        externalActivities={externalActivities}
        subjects={subjects}
      />
    </div>
  );
}
