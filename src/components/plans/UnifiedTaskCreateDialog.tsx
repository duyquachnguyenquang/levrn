"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DateTimePicker } from "./DateTimePicker";
import { ExternalMultiAssigneePicker } from "./ExternalMultiAssigneePicker";
import { TaskFormBody } from "./TaskFormDialog";
import {
  ExternalActivity,
  ExternalActivityMember,
  ExternalActivityTask,
  GroupProject,
  GroupTaskPriority,
  GroupTaskStatus,
  StudyPriority,
  STUDY_PRIORITIES,
  StudyTaskFormData,
  StudyTaskStatus,
  Subject,
} from "@/lib/types";
import { useUserProfile } from "@/hooks/useUserProfile";
import { resolveGroupCurrentUserMemberId } from "@/lib/externalActivityUtils";
import { motion, AnimatePresence } from "motion/react";
import { EASE_OUT_EXPO, LAYOUT_SPRING } from "@/components/ui/motion";
import {
  X,
  Plus,
  User,
  Users,
  Compass,
  Type,
  CalendarClock,
  Flag,
  Layers,
  Link2,
  ExternalLink,
  FileText,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export type UnifiedCreateSource = "personal" | "group" | "external";

/**
 * Thanh chuyển 3 nguồn nhiệm vụ dùng chung giữa TaskFormDialog (Cá nhân)
 * và UnifiedTaskCreateDialog (Nhóm / Hoạt động ngoài) để trải nghiệm như 1 Modal duy nhất.
 */
export function UnifiedTaskSourceTabs({
  value,
  onChange,
}: {
  value: UnifiedCreateSource;
  onChange: (next: UnifiedCreateSource) => void;
}) {
  return (
    <div className="grid grid-cols-3 p-0.5 rounded-md bg-muted/60 border border-border/70 w-full">
      {(
        [
          { key: "personal", label: "Cá nhân", icon: User },
          { key: "group", label: "Nhóm", icon: Users },
          { key: "external", label: "Hoạt động ngoài", icon: Compass },
        ] as const
      ).map((tab) => {
        const Icon = tab.icon;
        const active = value === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={cn(
              "relative h-8 px-2 rounded-sm text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
              active
                ? "text-[#7D39EB] font-semibold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active && (
              <motion.span
                layoutId="unified-task-source-tab"
                transition={LAYOUT_SPRING}
                className="absolute inset-0 rounded-sm bg-[#C6FF33]"
                aria-hidden="true"
              />
            )}
            <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
            <span className="relative z-10 truncate">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface UnifiedTaskCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: UnifiedCreateSource;
  onChangeSource: (next: UnifiedCreateSource) => void;
  subjects: Subject[];
  defaultDate?: string;
  defaultStatus?: StudyTaskStatus;
  groups: GroupProject[];
  externalActivities: ExternalActivity[];
  preferredGroupId?: string | null;
  preferredActivityId?: string | null;
  onRequestCreateGroup: () => void;
  onRequestCreateExternalActivity: () => void;
  onAddPersonalTask: (
    data: StudyTaskFormData
  ) => Promise<{ success: boolean; error?: string }>;
  onAddGroupTask: (
    groupId: string,
    taskData: {
      title: string;
      description?: string;
      assigneeMemberId?: string;
      assigneeName?: string;
      assigneeMemberIds?: string[];
      assigneeNames?: string[];
      status: GroupTaskStatus;
      priority: GroupTaskPriority;
      dueDate?: string;
    }
  ) => Promise<any> | void;
  onAddExternalTask: (
    activityId: string,
    task: Omit<ExternalActivityTask, "id" | "activityId" | "createdAt">
  ) => Promise<{ success: boolean; error?: string }>;
}

export function UnifiedTaskCreateDialog({
  open,
  onOpenChange,
  source,
  onChangeSource,
  subjects,
  defaultDate,
  defaultStatus = "todo",
  groups,
  externalActivities,
  preferredGroupId,
  preferredActivityId,
  onRequestCreateGroup,
  onRequestCreateExternalActivity,
  onAddPersonalTask,
  onAddGroupTask,
  onAddExternalTask,
}: UnifiedTaskCreateDialogProps) {
  // --- EXTERNAL ACTIVITY TASK STATE ---
  const [selectedActivityId, setSelectedActivityId] = useState<string>("");
  const [extTitle, setExtTitle] = useState("");
  const [extDeadline, setExtDeadline] = useState<string | undefined>(undefined);
  const [extAssigneeIds, setExtAssigneeIds] = useState<string[]>([]);
  const [showExtDetails, setShowExtDetails] = useState(false);
  const [extMilestone, setExtMilestone] = useState("");
  const [extPriority, setExtPriority] = useState<StudyPriority>("medium");
  const [extMaterialUrl, setExtMaterialUrl] = useState("");
  const [extSubmissionUrl, setExtSubmissionUrl] = useState("");
  const extTitleRef = useRef<HTMLInputElement | null>(null);

  // --- GROUP TASK STATE ---
  const { profile } = useUserProfile();
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [grpTitle, setGrpTitle] = useState("");
  const [grpAssigneeIds, setGrpAssigneeIds] = useState<string[]>([]);
  const [grpPriority, setGrpPriority] = useState<GroupTaskPriority>("medium");
  const [grpDueDate, setGrpDueDate] = useState<string | undefined>(undefined);
  const [grpDescription, setGrpDescription] = useState("");
  const grpTitleRef = useRef<HTMLInputElement | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const selectedActivity = useMemo(
    () => externalActivities.find((a) => a.id === selectedActivityId) || null,
    [externalActivities, selectedActivityId]
  );

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  );

  // Đồng bộ lựa chọn dự án mặc định khi mở modal hoặc khi vừa tạo dự án mới
  useEffect(() => {
    if (!open) return;
    if (preferredActivityId && externalActivities.some((a) => a.id === preferredActivityId)) {
      setSelectedActivityId(preferredActivityId);
    } else if (!selectedActivityId || !externalActivities.some((a) => a.id === selectedActivityId)) {
      setSelectedActivityId(externalActivities[0]?.id || "");
    }
  }, [open, preferredActivityId, externalActivities, selectedActivityId]);

  useEffect(() => {
    if (!open) return;
    if (preferredGroupId && groups.some((g) => g.id === preferredGroupId)) {
      setSelectedGroupId(preferredGroupId);
    } else if (!selectedGroupId || !groups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupId(groups[0]?.id || "");
    }
  }, [open, preferredGroupId, groups, selectedGroupId]);

  // Mặc định gán sẵn "Tôi" (isCurrentUser) khi chọn Hoạt động ngoài dạng Nhóm
  useEffect(() => {
    if (!open || !selectedActivity) return;
    if (selectedActivity.participationMode === "group") {
      const me = (selectedActivity.members || []).find((m) => m.isCurrentUser);
      setExtAssigneeIds(me ? [me.id] : []);
    } else {
      setExtAssigneeIds([]);
    }
  }, [open, selectedActivity?.id, selectedActivity?.participationMode]);

  // Mặc định gán sẵn "Tôi" khi chọn Nhóm đồ án
  useEffect(() => {
    if (!open || !selectedGroup) return;
    const myId = resolveGroupCurrentUserMemberId(selectedGroup, profile);
    setGrpAssigneeIds(myId ? [myId] : []);
  }, [open, selectedGroup?.id, profile]);

  // Reset form khi đóng modal
  useEffect(() => {
    if (!open) {
      setExtTitle("");
      setExtDeadline(undefined);
      setShowExtDetails(false);
      setExtMilestone("");
      setExtPriority("medium");
      setExtMaterialUrl("");
      setExtSubmissionUrl("");
      setGrpTitle("");
      setGrpPriority("medium");
      setGrpDueDate(undefined);
      setGrpDescription("");
    }
  }, [open]);

  const isSelectedActivityGroup =
    selectedActivity?.participationMode === "group" &&
    Array.isArray(selectedActivity.members) &&
    selectedActivity.members.length > 0;

  const submitExternal = async (keepOpen: boolean) => {
    if (!selectedActivity || !extTitle.trim() || submitting) return;
    setSubmitting(true);

    const members = selectedActivity.members || [];
    const validAssignees = isSelectedActivityGroup
      ? extAssigneeIds
          .map((id) => members.find((m) => m.id === id))
          .filter((m): m is ExternalActivityMember => Boolean(m))
      : [];

    const res = await onAddExternalTask(selectedActivity.id, {
      title: extTitle.trim(),
      milestone: extMilestone.trim() || undefined,
      deadline: extDeadline,
      priority: extPriority,
      status: "todo",
      assigneeMemberId: validAssignees[0]?.id,
      assigneeName: validAssignees[0]?.name,
      assigneeMemberIds:
        validAssignees.length > 0 ? validAssignees.map((m) => m.id) : undefined,
      assigneeNames:
        validAssignees.length > 0 ? validAssignees.map((m) => m.name) : undefined,
      materialUrl: extMaterialUrl.trim() || undefined,
      submissionUrl: extSubmissionUrl.trim() || undefined,
    });
    setSubmitting(false);

    if (res.success) {
      if (keepOpen) {
        toast.success(`Đã thêm đầu việc vào [${selectedActivity.code}]`);
        setExtTitle("");
        setExtMilestone("");
        setExtMaterialUrl("");
        setExtSubmissionUrl("");
        setTimeout(() => extTitleRef.current?.focus(), 20);
      } else {
        onOpenChange(false);
      }
    }
  };

  const submitGroup = async (keepOpen: boolean) => {
    if (!selectedGroup || !grpTitle.trim() || submitting) return;
    setSubmitting(true);
    const members = selectedGroup.members || [];
    const validAssignees = grpAssigneeIds
      .map((id) => members.find((m) => m.id === id))
      .filter((m): m is (typeof members)[number] => Boolean(m));

    await onAddGroupTask(selectedGroup.id, {
      title: grpTitle.trim(),
      description: grpDescription.trim() || undefined,
      assigneeMemberId: validAssignees[0]?.id,
      assigneeName: validAssignees[0]?.name,
      assigneeMemberIds:
        validAssignees.length > 0 ? validAssignees.map((m) => m.id) : undefined,
      assigneeNames:
        validAssignees.length > 0 ? validAssignees.map((m) => m.name) : undefined,
      status: "todo",
      priority: grpPriority,
      dueDate: grpDueDate || undefined,
    });
    setSubmitting(false);

    if (keepOpen) {
      toast.success(`Đã thêm nhiệm vụ vào ${selectedGroup.name}`);
      setGrpTitle("");
      setGrpDescription("");
      setTimeout(() => grpTitleRef.current?.focus(), 20);
    } else {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col gap-0 w-[calc(100vw-2rem)] sm:max-w-2xl h-[600px] max-h-[88vh] p-0 rounded-lg border border-border/80 bg-card shadow-sm overflow-hidden [&>button.absolute]:hidden">
        {/* Header 1 dòng gọn cùng nút đóng vuông */}
        <DialogHeader className="flex flex-row items-center justify-between gap-2 px-5 py-3.5 border-b border-border/70 space-y-0 shrink-0">
          <DialogTitle className="text-base font-semibold text-foreground tracking-tight">
            Thêm nhiệm vụ mới
          </DialogTitle>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => onOpenChange(false)}
            className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted shrink-0 cursor-pointer"
            title="Đóng"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        {/* Thanh chuyển 3 nguồn ghim cố định ngay dưới Header -> animation trượt LAYOUT_SPRING đồng nhất 100% */}
        <div className="shrink-0 px-5 pt-4 pb-1">
          <UnifiedTaskSourceTabs value={source} onChange={onChangeSource} />
        </div>

        {/* Nội dung từng tab chuyển mượt trong cùng 1 Dialog duy nhất */}
        <AnimatePresence mode="wait" initial={false}>
          {source === "personal" ? (
            <motion.div
              key="personal"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <TaskFormBody
                active={open && source === "personal"}
                onClose={() => onOpenChange(false)}
                onSubmit={onAddPersonalTask}
                defaultDate={defaultDate}
                defaultStatus={defaultStatus}
                subjects={subjects}
              />
            </motion.div>
          ) : source === "external" ? (
            <motion.form
              key="external"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
              onSubmit={(e) => {
                e.preventDefault();
                submitExternal(false);
              }}
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
              {/* Hàng 1: Chọn Hoạt động ngoài + Nút (+) tạo hoạt động mới ngay cạnh */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Compass className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Hoạt động ngoài</span>
                </Label>
                <div className="flex items-center gap-2 w-full">
                  {externalActivities.length > 0 ? (
                    <select
                      value={selectedActivityId}
                      onChange={(e) => setSelectedActivityId(e.target.value)}
                      className="flex-1 min-w-0 h-10 px-3 rounded-md border border-border/80 bg-background text-xs sm:text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary truncate"
                    >
                      {externalActivities.map((act) => (
                        <option key={act.id} value={act.id}>
                          [{act.code}] {act.name}
                          {act.participationMode === "group" ? " (Nhóm)" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex-1 h-10 px-3 rounded-md border border-dashed border-border/80 bg-muted/20 text-xs text-muted-foreground flex items-center">
                      Chưa có hoạt động ngoài nào — bấm nút (+) để tạo mới
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={onRequestCreateExternalActivity}
                    className="h-10 w-10 rounded-md border-border/80 bg-background hover:border-primary hover:text-primary hover:bg-primary/10 shrink-0 cursor-pointer"
                    title="Tạo hoạt động ngoài mới"
                    aria-label="Tạo hoạt động ngoài mới"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Hàng 2: Tên đầu việc */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Type className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Tên đầu việc</span>
                </Label>
                <Input
                  ref={extTitleRef}
                  value={extTitle}
                  onChange={(e) => setExtTitle(e.target.value)}
                  placeholder="VD: Thu thập dữ liệu, Nộp đề cương chi tiết..."
                  className="h-10 rounded-md text-xs sm:text-sm w-full"
                  autoFocus
                  required
                />
              </div>

              {/* Hàng 3: Hạn chót + Người phụ trách (chỉ 2 cột khi hoạt động là Nhóm; 1 cột full-width khi Cá nhân) */}
              <div
                className={cn(
                  "grid gap-3",
                  isSelectedActivityGroup ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
                )}
              >
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Hạn chót</span>
                  </Label>
                  <DateTimePicker
                    value={extDeadline}
                    onChange={setExtDeadline}
                    placeholder="Chọn hạn đầu việc (tuỳ chọn)"
                  />
                </div>

                {isSelectedActivityGroup && selectedActivity?.members && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Người phụ trách</span>
                    </Label>
                    <ExternalMultiAssigneePicker
                      members={selectedActivity.members}
                      selectedIds={extAssigneeIds}
                      onChange={setExtAssigneeIds}
                      emptyLabel="Chưa phân công"
                      size="lg"
                      fullWidth
                      title="Chọn 1 hoặc nhiều người phụ trách"
                    />
                  </div>
                )}
              </div>

              {/* Nút mở rộng tùy chọn chi tiết */}
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowExtDetails((v) => !v)}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Chi tiết thêm (Mốc, Ưu tiên, Tài liệu)</span>
                  {showExtDetails ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {showExtDetails && (
                <div className="space-y-3 pl-3 border-l-2 border-primary py-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5" />
                        <span>Giai đoạn / Mốc</span>
                      </Label>
                      <Input
                        value={extMilestone}
                        onChange={(e) => setExtMilestone(e.target.value)}
                        placeholder="VD: Vòng loại"
                        className="h-9 rounded-md text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                        <Flag className="h-3.5 w-3.5" />
                        <span>Mức ưu tiên</span>
                      </Label>
                      <select
                        value={extPriority}
                        onChange={(e) => setExtPriority(e.target.value as StudyPriority)}
                        className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground"
                      >
                        {Object.entries(STUDY_PRIORITIES).map(([k, meta]) => (
                          <option key={k} value={k}>
                            {meta.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                        <Link2 className="h-3.5 w-3.5" />
                        <span>Link tài liệu</span>
                      </Label>
                      <Input
                        type="url"
                        value={extMaterialUrl}
                        onChange={(e) => setExtMaterialUrl(e.target.value)}
                        placeholder="https://..."
                        className="h-9 rounded-md text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Link nộp bài</span>
                      </Label>
                      <Input
                        type="url"
                        value={extSubmissionUrl}
                        onChange={(e) => setExtSubmissionUrl(e.target.value)}
                        placeholder="https://..."
                        className="h-9 rounded-md text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer ghim cố định đồng bộ chiều cao */}
            <div className="shrink-0 px-5 py-3.5 border-t border-border/60 flex items-center justify-end gap-2 bg-card">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-9 px-4 rounded-md text-xs font-medium cursor-pointer"
              >
                Hủy
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!selectedActivity || !extTitle.trim() || submitting}
                onClick={() => submitExternal(true)}
                className="h-9 px-3.5 rounded-md text-xs font-medium border-primary/50 text-primary hover:bg-primary/10 cursor-pointer"
              >
                Tạo & thêm tiếp
              </Button>
              <Button
                type="submit"
                disabled={!selectedActivity || !extTitle.trim() || submitting}
                className="h-9 px-4 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
              >
                {submitting ? "Đang lưu..." : "Tạo nhiệm vụ"}
              </Button>
            </div>
          </motion.form>
        ) : (
          /* ================================================================
             NGUỒN 2: ĐẦU VIỆC NHÓM ĐỒ ÁN
          ================================================================ */
          <motion.form
            key="group"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
            onSubmit={(e) => {
              e.preventDefault();
              submitGroup(false);
            }}
            className="flex-1 min-h-0 flex flex-col overflow-hidden"
          >
            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
              {/* Hàng 1: Chọn Nhóm đồ án + Nút (+) tạo nhóm mới ngay cạnh */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Nhóm đồ án</span>
                </Label>
                <div className="flex items-center gap-2 w-full">
                  {groups.length > 0 ? (
                    <select
                      value={selectedGroupId}
                      onChange={(e) => setSelectedGroupId(e.target.value)}
                      className="flex-1 min-w-0 h-10 px-3 rounded-md border border-border/80 bg-background text-xs sm:text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary truncate"
                    >
                      {groups.map((grp) => (
                        <option key={grp.id} value={grp.id}>
                          [{grp.subjectCode}] {grp.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex-1 h-10 px-3 rounded-md border border-dashed border-border/80 bg-muted/20 text-xs text-muted-foreground flex items-center">
                      Chưa có nhóm đồ án nào — bấm nút (+) để tạo mới
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={onRequestCreateGroup}
                    className="h-10 w-10 rounded-md border-border/80 bg-background hover:border-primary hover:text-primary hover:bg-primary/10 shrink-0 cursor-pointer"
                    title="Tạo nhóm đồ án mới"
                    aria-label="Tạo nhóm đồ án mới"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Hàng 2: Tiêu đề nhiệm vụ */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Type className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Tiêu đề nhiệm vụ</span>
                </Label>
                <Input
                  ref={grpTitleRef}
                  value={grpTitle}
                  onChange={(e) => setGrpTitle(e.target.value)}
                  placeholder="VD: Hoàn thiện slide thuyết trình chương 2..."
                  className="h-10 rounded-md text-xs sm:text-sm w-full"
                  autoFocus
                  required
                />
              </div>

              {/* Hàng 3: Người phụ trách + Mức ưu tiên + Hạn chót */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Người phụ trách</span>
                  </Label>
                  <ExternalMultiAssigneePicker
                    members={(selectedGroup?.members || []).map((m) => {
                      const myId = selectedGroup
                        ? resolveGroupCurrentUserMemberId(selectedGroup, profile)
                        : undefined;
                      return {
                        ...m,
                        isCurrentUser: Boolean(m.isCurrentUser || (myId && m.id === myId)),
                      };
                    })}
                    selectedIds={grpAssigneeIds}
                    onChange={setGrpAssigneeIds}
                    emptyLabel="Chưa phân công"
                    size="lg"
                    fullWidth
                    title="Chọn 1 hoặc nhiều người phụ trách"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <Flag className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Mức ưu tiên</span>
                  </Label>
                  <select
                    value={grpPriority}
                    onChange={(e) => setGrpPriority(e.target.value as GroupTaskPriority)}
                    className="w-full h-10 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground"
                  >
                    <option value="low">Thấp</option>
                    <option value="medium">Bình thường</option>
                    <option value="high">Quan trọng</option>
                    <option value="urgent">Khẩn cấp</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Hạn chót</span>
                  </Label>
                  <DateTimePicker
                    value={grpDueDate}
                    onChange={setGrpDueDate}
                    placeholder="Chọn hạn chót"
                  />
                </div>
              </div>

              {/* Hàng 4: Ghi chú / Mô tả */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Ghi chú</span>
                </Label>
                <Textarea
                  value={grpDescription}
                  onChange={(e) => setGrpDescription(e.target.value)}
                  placeholder="Yêu cầu cụ thể hoặc link tài liệu tham khảo..."
                  rows={2}
                  className="rounded-md text-xs resize-none"
                />
              </div>

            </div>

            {/* Footer ghim cố định đồng bộ chiều cao */}
            <div className="shrink-0 px-5 py-3.5 border-t border-border/60 flex items-center justify-end gap-2 bg-card">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-9 px-4 rounded-md text-xs font-medium cursor-pointer"
              >
                Hủy
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!selectedGroup || !grpTitle.trim() || submitting}
                onClick={() => submitGroup(true)}
                className="h-9 px-3.5 rounded-md text-xs font-medium border-primary/50 text-primary hover:bg-primary/10 cursor-pointer"
              >
                Tạo & thêm tiếp
              </Button>
              <Button
                type="submit"
                disabled={!selectedGroup || !grpTitle.trim() || submitting}
                className="h-9 px-4 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
              >
                {submitting ? "Đang lưu..." : "Tạo nhiệm vụ"}
              </Button>
            </div>
          </motion.form>
        )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
