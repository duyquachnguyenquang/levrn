"use client";

import React, { useState, useEffect } from "react";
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
import {
  ExternalActivity,
  ExternalActivityCategory,
  ExternalActivityFormData,
  ExternalActivityMember,
  ExternalActivityStatus,
  ExternalCompetitionRound,
  ExternalParticipationMode,
  EXTERNAL_ACTIVITY_CATEGORIES,
  getCompetitionActiveRound,
} from "@/lib/types";
import { useUserProfile } from "@/hooks/useUserProfile";
import {
  Hash,
  Type,
  Tag,
  Activity,
  CalendarClock,
  UserCheck,
  Folder,
  Link2,
  FileText,
  X,
  AlertCircle,
  Users,
  Flag,
  Plus,
  Trash2,
} from "lucide-react";

interface ExternalActivityModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: ExternalActivity | null;
  onSubmit: (
    data: ExternalActivityFormData
  ) => Promise<{ success: boolean; error?: string }>;
}

export function ExternalActivityModal({
  open,
  onOpenChange,
  initialData,
  onSubmit,
}: ExternalActivityModalProps) {
  const { profile } = useUserProfile();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ExternalActivityCategory>("research");
  const [participationMode, setParticipationMode] =
    useState<ExternalParticipationMode>("individual");
  const [status, setStatus] = useState<ExternalActivityStatus>("active");
  const [deadline, setDeadline] = useState<string | undefined>(undefined);
  const [rounds, setRounds] = useState<ExternalCompetitionRound[]>([]);
  const [organizer, setOrganizer] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSaving(false);

    if (initialData) {
      setCode(initialData.code || "");
      setName(initialData.name || "");
      setCategory(initialData.category || "research");
      setParticipationMode(initialData.participationMode || "individual");
      setStatus(initialData.status || "active");
      setDeadline(initialData.deadline);
      if (initialData.category === "competition") {
        const existingRounds = Array.isArray(initialData.rounds) ? initialData.rounds : [];
        setRounds(
          existingRounds.length > 0
            ? existingRounds
            : [
                {
                  id: `round-${Date.now().toString(36)}-1`,
                  name: "Vòng 1",
                  deadline: initialData.deadline,
                },
              ]
        );
      } else {
        setRounds([]);
      }
      setOrganizer(initialData.organizer || "");
      setDriveUrl(initialData.driveUrl || "");
      setReferenceUrl(initialData.referenceUrl || "");
      setNotes(initialData.notes || "");
    } else {
      setCode("");
      setName("");
      setCategory("research");
      setParticipationMode("individual");
      setStatus("active");
      setDeadline(undefined);
      setRounds([]);
      setOrganizer("");
      setDriveUrl("");
      setReferenceUrl("");
      setNotes("");
    }
  }, [open, initialData]);

  const isCompetition = category === "competition";

  const handleCategoryChange = (nextCategory: ExternalActivityCategory) => {
    setCategory(nextCategory);
    if (nextCategory === "competition" && rounds.length === 0) {
      setRounds([
        {
          id: `round-${Date.now().toString(36)}-1`,
          name: "Vòng 1",
          deadline: deadline,
        },
      ]);
    }
  };

  const handleAddRound = () => {
    setRounds((prev) => [
      ...prev,
      {
        id: `round-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: `Vòng ${prev.length + 1}`,
        deadline: undefined,
      },
    ]);
  };

  const handleUpdateRound = (
    roundId: string,
    patch: Partial<Pick<ExternalCompetitionRound, "name" | "deadline">>
  ) => {
    setRounds((prev) =>
      prev.map((r) => (r.id === roundId ? { ...r, ...patch } : r))
    );
  };

  const handleRemoveRound = (roundId: string) => {
    setRounds((prev) => {
      const next = prev.filter((r) => r.id !== roundId);
      return next.length > 0
        ? next
        : [{ id: `round-${Date.now().toString(36)}-1`, name: "Vòng 1", deadline: undefined }];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!code.trim()) {
      setError("Vui lòng nhập mã ngắn (VD: NCKH, CASE, IELTS).");
      return;
    }
    if (!name.trim()) {
      setError("Vui lòng nhập tên hoạt động.");
      return;
    }

    // Nếu chuyển sang / tạo mới chế độ Nhóm mà chưa có thành viên -> tự động khởi tạo chính mình ("Tôi")
    let nextMembers: ExternalActivityMember[] = Array.isArray(initialData?.members)
      ? [...initialData.members]
      : [];
    if (participationMode === "group" && nextMembers.length === 0) {
      nextMembers = [
        {
          id: `ext-mem-${Date.now().toString(36)}-self`,
          name: profile.fullName?.trim() || "Tôi",
          studentId: profile.studentId?.trim() || undefined,
          role: "leader",
          isCurrentUser: true,
        },
      ];
    }

    const cleanedRounds: ExternalCompetitionRound[] = isCompetition
      ? rounds
          .map((r, idx) => ({
            id: r.id,
            name: r.name.trim() || `Vòng ${idx + 1}`,
            deadline: r.deadline || undefined,
          }))
          .filter((r) => r.deadline || r.name)
      : [];
    const activeRound = isCompetition
      ? getCompetitionActiveRound(cleanedRounds)
      : null;

    setSaving(true);
    const res = await onSubmit({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      category,
      participationMode,
      status,
      deadline: isCompetition ? activeRound?.round.deadline : deadline,
      rounds: isCompetition ? cleanedRounds : [],
      organizer: organizer.trim() || undefined,
      driveUrl: driveUrl.trim() || undefined,
      referenceUrl: referenceUrl.trim() || undefined,
      notes: notes.trim() || undefined,
      members: nextMembers,
      tasks: initialData?.tasks || [],
    });
    setSaving(false);

    if (res.success) {
      onOpenChange(false);
    } else {
      setError(res.error || "Không thể lưu hoạt động.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 rounded-lg border-border/80 bg-card overflow-hidden [&>button.absolute]:hidden">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 px-4 py-3 border-b border-border/70 space-y-0">
          <DialogTitle className="text-base font-semibold text-foreground tracking-tight truncate">
            {initialData ? "Chỉnh sửa hoạt động ngoài" : "Thêm hoạt động ngoài"}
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

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Hàng 1: Mã ngắn & Tên hoạt động */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4 space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Mã ngắn</span>
              </Label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 10))}
                placeholder="VD: NCKH"
                className="h-10 rounded-md font-mono font-semibold uppercase text-xs"
                required
              />
            </div>

            <div className="sm:col-span-8 space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Type className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Tên hoạt động</span>
              </Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Nghiên cứu khoa học cấp trường 2026"
                className="h-10 rounded-md text-sm font-medium"
                required
              />
            </div>
          </div>

          {/* Hàng 2: Phân loại, Hình thức & Trạng thái */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Phân loại</span>
              </Label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as ExternalActivityCategory)}
                className="w-full h-10 px-3 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {Object.values(EXTERNAL_ACTIVITY_CATEGORIES).map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Hình thức</span>
              </Label>
              <select
                value={participationMode}
                onChange={(e) => setParticipationMode(e.target.value as ExternalParticipationMode)}
                className="w-full h-10 px-3 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option value="individual">Cá nhân</option>
                <option value="group">Nhóm</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Trạng thái</span>
              </Label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ExternalActivityStatus)}
                className="w-full h-10 px-3 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option value="active">Đang chạy</option>
                <option value="paused">Tạm dừng</option>
                <option value="completed">Hoàn thành</option>
              </select>
            </div>
          </div>

          {/* Hàng 3: Các vòng thi (khi là Cuộc thi) hoặc Hạn chót tổng + GV hướng dẫn / Đơn vị */}
          {isCompetition ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <Flag className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Các vòng thi</span>
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleAddRound}
                    className="h-7 w-7 rounded-md border-border/80 bg-background hover:bg-muted shrink-0 cursor-pointer"
                    title="Thêm vòng thi"
                    aria-label="Thêm vòng thi"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="space-y-2">
                  {rounds.map((round, idx) => (
                    <div key={round.id} className="flex items-center gap-2 w-full">
                      <Input
                        value={round.name}
                        onChange={(e) =>
                          handleUpdateRound(round.id, { name: e.target.value })
                        }
                        placeholder={`Vòng ${idx + 1}`}
                        className="w-32 sm:w-40 shrink-0 h-9 rounded-md text-xs font-medium bg-background border-border/80"
                      />
                      <div className="flex-1 min-w-0">
                        <DateTimePicker
                          value={round.deadline}
                          onChange={(val) =>
                            handleUpdateRound(round.id, { deadline: val })
                          }
                          placeholder="Thời gian / Hạn nộp"
                          className="h-9 text-xs"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveRound(round.id)}
                        className="h-9 w-9 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
                        title="Xóa vòng"
                        aria-label="Xóa vòng"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Đơn vị tổ chức / GV hướng dẫn</span>
                </Label>
                <Input
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  placeholder="VD: Khoa Kinh tế / BTC Cuộc thi..."
                  className="h-10 rounded-md text-xs"
                />
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Hạn chót tổng</span>
                </Label>
                <DateTimePicker
                  value={deadline}
                  onChange={setDeadline}
                  placeholder="Chọn hạn tổng"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>GV hướng dẫn / Đơn vị</span>
                </Label>
                <Input
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  placeholder="VD: TS. Nguyễn Văn A / Khoa Kinh tế"
                  className="h-10 rounded-md text-xs"
                />
              </div>
            </div>
          )}

          {/* Hàng 4: Link Drive & Link thể lệ / cổng nộp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Folder className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Google Drive</span>
              </Label>
              <Input
                type="url"
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="h-10 rounded-md text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Link cuộc thi / Nộp bài</span>
              </Label>
              <Input
                type="url"
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://..."
                className="h-10 rounded-md text-xs"
              />
            </div>
          </div>

          {/* Hàng 5: Ghi chú */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Ghi chú</span>
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Mục tiêu, tiêu chí chấm điểm, thành viên tham gia..."
              rows={2}
              className="rounded-md text-xs resize-none"
            />
          </div>

          <div className="pt-2 border-t border-border/60 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-10 sm:h-9 px-4 rounded-md text-xs font-medium cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="h-10 sm:h-9 px-4 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
            >
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
