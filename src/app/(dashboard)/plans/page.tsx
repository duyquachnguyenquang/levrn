"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useSubjects } from "@/hooks/useSubjects";
import { useStudyPlans } from "@/hooks/useStudyPlans";
import { useGroups } from "@/hooks/useGroups";
import { useExternalActivities } from "@/hooks/useExternalActivities";
import { useAppSettings } from "@/hooks/useAppSettings";
import { PlanHeader, PlanSectionTab } from "@/components/plans/PlanHeader";
import { PlanToolbar, PlanSortKey } from "@/components/plans/PlanToolbar";
import { TaskListView } from "@/components/plans/TaskListView";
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
  ExternalActivity,
  ExternalActivityFormData,
  GroupProject,
  GroupProjectFormData,
} from "@/lib/types";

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
    refreshActivities,
  } = useExternalActivities();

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

  // Helper lấy mốc thời gian sắp xếp của nhiệm vụ (ưu tiên deadline, fallback date)
  const getTaskSortTimestamp = (task: StudyTask): number => {
    if (task.deadline) {
      const trimmed = task.deadline.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        const [y, m, d] = trimmed.split("-").map(Number);
        return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
      }
      const ts = new Date(trimmed).getTime();
      if (!isNaN(ts)) return ts;
    }
    if (task.date && /^\d{4}-\d{2}-\d{2}$/.test(task.date)) {
      const [y, m, d] = task.date.split("-").map(Number);
      return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
    }
    return Number.MAX_SAFE_INTEGER;
  };

  // Lọc và sắp xếp nhiệm vụ từ ngày gần nhất đến ngày xa nhất
  const filteredTasks = useMemo(() => {
    const filtered = tasks.filter((task) => {
      // 1. Tìm kiếm theo từ khoá
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = task.title.toLowerCase().includes(q);
        const matchDesc = task.description?.toLowerCase().includes(q);
        const matchNotes = task.notes?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchNotes) return false;
      }

      // 2. Lọc theo Môn học
      if (selectedSubjectId !== "ALL" && task.subjectId !== selectedSubjectId) {
        return false;
      }

      // 3. Lọc theo Phân loại chiến lược
      if (selectedClassification !== "ALL" && task.classification !== selectedClassification) {
        return false;
      }

      // 4. Lọc theo Độ ưu tiên
      if (selectedPriority !== "ALL" && task.priority !== selectedPriority) {
        return false;
      }

      // 5. Lọc theo Thời gian
      if (selectedTimeFilter === "today" && task.date !== getTodayString()) {
        return false;
      }
      if (selectedTimeFilter === "tomorrow" && task.date !== getTomorrowString()) {
        return false;
      }
      if (selectedTimeFilter === "week") {
        if (task.date < weekRange.start || task.date > weekRange.end) {
          return false;
        }
      }

      return true;
    });

    const priorityRank: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
    return [...filtered].sort((a, b) => {
      if (sortBy === "name_asc") {
        return a.title.localeCompare(b.title, "vi");
      }
      if (sortBy === "priority_desc") {
        const pA = priorityRank[a.priority || "medium"] || 2;
        const pB = priorityRank[b.priority || "medium"] || 2;
        if (pA !== pB) return pB - pA;
      }
      const tsA = getTaskSortTimestamp(a);
      const tsB = getTaskSortTimestamp(b);
      if (tsA !== tsB) return sortBy === "deadline_desc" ? tsB - tsA : tsA - tsB;
      if (a.status !== b.status) return a.status === "completed" ? 1 : -1;
      return a.title.localeCompare(b.title, "vi");
    });
  }, [
    tasks,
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
          stats={stats}
          activeSection={activeSection}
          onChangeSection={handleChangeSection}
          groupsCount={groups.length}
          externalCount={externalActivities.length}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
          onAddNew={handleAddNew}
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
          tasks={filteredTasks}
          subjects={subjects}
          onToggleComplete={toggleTaskComplete}
          onEditTask={handleEditTask}
          onDeleteTask={deleteTask}
          onRescheduleTomorrow={handleRescheduleTomorrow}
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
