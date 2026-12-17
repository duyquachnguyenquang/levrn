"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Subject,
  StudyTask,
  StudyTaskFormData,
  StudyTaskStatus,
  StudyPlanClassification,
  TaskMaterialItem,
  STUDY_CLASSIFICATIONS,
  normalizeStudyClassification,
} from "@/lib/types";
import { DateTimePicker } from "./DateTimePicker";
import { CURRENT_SEMESTER } from "@/lib/semesterUtils";
import { getSupabaseAuthHeaders, prepareGoogleOAuthCookie } from "@/lib/authHeaders";
import { generateSubjectSessions } from "@/lib/scheduleUtils";
import {
  FileText,
  Layers,
  GraduationCap,
  BookOpen,
  Clock,
  FolderArchive,
  UploadCloud,
  CalendarClock,
  Plus,
  Trash2,
  ExternalLink,
  HardDrive,
  RefreshCw,
  Loader2,
  CornerLeftUp,
} from "lucide-react";

interface DriveFileOption {
  id: string;
  name: string;
  mimeType: string;
  webViewLink: string;
  isFolder: boolean;
}

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: StudyTaskFormData) => Promise<{ success: boolean; error?: string }>;
  initialData?: StudyTask | null;
  defaultDate?: string;
  defaultSubjectId?: string;
  defaultStatus?: StudyTaskStatus;
  subjects: Subject[];
}

export function TaskFormDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  defaultDate,
  defaultSubjectId,
  defaultStatus = "todo",
  subjects,
}: TaskFormDialogProps) {
  // Hàng 1: Phân loại & Tiêu đề
  const [classification, setClassification] = useState<StudyPlanClassification>("theory");
  const [title, setTitle] = useState("");

  // Hàng 2: Học kỳ & Môn học (giữ nguyên status ẩn bên trong, không hiển thị trên form)
  const [semester, setSemester] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [status, setStatus] = useState<StudyTaskStatus>("todo");

  // Chọn file bài giảng từ Google Drive của đúng môn học (chỉ cho Tự học lý thuyết)
  const [driveFiles, setDriveFiles] = useState<DriveFileOption[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveNeedsAuth, setDriveNeedsAuth] = useState(false);
  const [selectedDriveValue, setSelectedDriveValue] = useState("");
  const [driveFolderStack, setDriveFolderStack] = useState<{ id: string; name: string }[]>([]);

  // Hàng 3: Thời lượng, Hạn chót, Link nộp bài
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [deadline, setDeadline] = useState<string | undefined>(undefined);
  const [submissionUrl, setSubmissionUrl] = useState("");

  // Hàng 4: Tài liệu
  const [materials, setMaterials] = useState<TaskMaterialItem[]>([]);
  const [newMaterialUrl, setNewMaterialUrl] = useState("");
  const [newMaterialTitle, setNewMaterialTitle] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isTheory = classification === "theory";

  // Môn học đang được chọn
  const selectedSubject = useMemo(
    () => subjects.find((s) => s.id === subjectId) || null,
    [subjects, subjectId]
  );

  // Danh sách các ngày có ca học thực tế của môn học đang chọn (để làm nổi bật trên lịch chọn Deadline)
  const subjectClassDates = useMemo(() => {
    const map: Record<string, string> = {};
    if (!selectedSubject) return map;

    const sessions = generateSubjectSessions(selectedSubject);
    sessions.forEach((s) => {
      const timeRange =
        s.startTime && s.endTime ? `${s.startTime} - ${s.endTime}` : s.startTime || "";
      const roomPart = s.room ? `P.${s.room}` : "";
      const label = [
        `[${selectedSubject.code}]`,
        timeRange,
        roomPart,
      ]
        .filter(Boolean)
        .join(" • ");

      map[s.dateStr] = map[s.dateStr] ? `${map[s.dateStr]} | ${label}` : label;
    });
    return map;
  }, [selectedSubject]);

  // Danh sách các học kỳ duy nhất lấy từ danh sách Môn học của tôi
  const availableSemesters = useMemo(() => {
    const list = Array.from(new Set(subjects.map((s) => s.semester))).filter(Boolean);
    return list.length > 0 ? list : [CURRENT_SEMESTER];
  }, [subjects]);

  // Khởi tạo form khi mở dialog
  useEffect(() => {
    if (!open) return;

    if (initialData) {
      setTitle(initialData.title);
      setClassification(normalizeStudyClassification(initialData.classification));
      setStatus(initialData.status || "todo");
      setDurationMinutes(initialData.durationMinutes || 60);
      setSubmissionUrl(initialData.submissionUrl || "");
      setDeadline(initialData.deadline || undefined);

      // Tìm môn học tương ứng để xác định học kỳ
      const matchedSubject = subjects.find((s) => s.id === initialData.subjectId);
      const currentSem = initialData.semester || matchedSubject?.semester || availableSemesters[0] || "";
      setSemester(currentSem);
      setSubjectId(initialData.subjectId);

      // Materials
      setMaterials(initialData.materials || []);
    } else {
      // Tạo mới
      setTitle("");
      setClassification("theory");
      setStatus(defaultStatus);
      setDurationMinutes(60);
      setSubmissionUrl("");
      setDeadline(undefined);
      setMaterials([]);

      // Khởi tạo học kỳ và môn học
      let initSem = availableSemesters[0] || "";
      let initSubId = defaultSubjectId || "";

      if (defaultSubjectId) {
        const found = subjects.find((s) => s.id === defaultSubjectId);
        if (found && found.semester) {
          initSem = found.semester;
        }
      } else if (subjects.length > 0) {
        const firstInSem = subjects.find((s) => s.semester === initSem) || subjects[0];
        initSubId = firstInSem.id;
        initSem = firstInSem.semester || initSem;
      }

      setSemester(initSem);
      setSubjectId(initSubId);
    }

    setNewMaterialUrl("");
    setNewMaterialTitle("");
    setSelectedDriveValue("");
    setDriveFolderStack([]);
    setErrorMsg(null);
  }, [open, initialData, defaultSubjectId, defaultStatus, subjects, availableSemesters]);

  // Reset thư mục con khi đổi môn học
  useEffect(() => {
    setDriveFolderStack([]);
    setSelectedDriveValue("");
  }, [subjectId]);

  // Tải danh sách file Google Drive của môn học khi đang chọn phân loại "Tự học lý thuyết"
  const fetchSubjectDriveFiles = useCallback(async () => {
    if (!open || !isTheory) return;

    const currentFolder = driveFolderStack[driveFolderStack.length - 1];
    const subjectDriveUrl = selectedSubject?.driveUrl?.trim();

    if (!currentFolder && !subjectDriveUrl) {
      setDriveFiles([]);
      setDriveError(null);
      setDriveNeedsAuth(false);
      return;
    }

    setDriveLoading(true);
    setDriveError(null);
    setDriveNeedsAuth(false);

    try {
      const params = new URLSearchParams();
      if (currentFolder) {
        params.set("folderId", currentFolder.id);
      } else if (subjectDriveUrl) {
        params.set("folderUrl", subjectDriveUrl);
      }

      const authHeaders = await getSupabaseAuthHeaders();
      const res = await fetch(`/api/drive/files?${params.toString()}`, {
        headers: authHeaders,
        cache: "no-store",
      });
      const data = await res.json();

      if (data.needsGoogleAuth) {
        setDriveFiles([]);
        setDriveNeedsAuth(true);
        setDriveError(data.error || "Cần cấp quyền đọc Google Drive.");
      } else if (!res.ok || data.error) {
        setDriveFiles([]);
        setDriveError(data.error || "Không thể tải danh sách tệp từ Google Drive.");
      } else {
        setDriveFiles(Array.isArray(data.files) ? data.files : []);
      }
    } catch {
      setDriveFiles([]);
      setDriveError("Không thể kết nối tới Google Drive.");
    } finally {
      setDriveLoading(false);
    }
  }, [open, isTheory, selectedSubject?.driveUrl, driveFolderStack]);

  useEffect(() => {
    fetchSubjectDriveFiles();
  }, [fetchSubjectDriveFiles]);

  // Cấp quyền đọc Google Drive thông qua Google OAuth (đặt cookie xác thực trước khi chuyển trang)
  const handleAuthorizeGoogleDrive = async () => {
    await prepareGoogleOAuthCookie();
    const currentPath =
      typeof window !== "undefined" ? window.location.pathname : "/plans";
    window.location.href = `/api/auth/google?returnUrl=${encodeURIComponent(currentPath)}`;
  };

  // Khi người dùng chọn một file hoặc thư mục con từ danh sách Drive
  const handleSelectDriveItem = (itemId: string) => {
    if (!itemId) return;
    const item = driveFiles.find((f) => f.id === itemId);
    if (!item) return;

    if (item.isFolder) {
      setDriveFolderStack((prev) => [...prev, { id: item.id, name: item.name }]);
      setSelectedDriveValue("");
      return;
    }

    // Thêm file bài giảng vào danh sách Tài liệu (tránh trùng URL)
    setMaterials((prev) => {
      if (prev.some((m) => m.url === item.webViewLink)) return prev;
      return [
        ...prev,
        {
          id: `drive-${item.id}`,
          title: item.name,
          url: item.webViewLink,
        },
      ];
    });

    // Nếu tiêu đề nhiệm vụ đang trống, tự điền theo tên file (bỏ đuôi mở rộng)
    if (!title.trim()) {
      const cleanName = item.name.replace(/\.[^/.]+$/, "");
      setTitle(cleanName);
    }

    setSelectedDriveValue("");
  };

  // Lọc danh sách môn học thuộc Học kỳ đã chọn
  const semesterSubjects = useMemo(() => {
    if (!semester) return subjects;
    const filtered = subjects.filter((s) => s.semester === semester);
    return filtered.length > 0 ? filtered : subjects;
  }, [subjects, semester]);

  // Tự động chuyển môn học hợp lệ khi đổi học kỳ
  const handleSemesterChange = (newSem: string) => {
    setSemester(newSem);
    const validInNewSem = subjects.filter((s) => s.semester === newSem);
    if (validInNewSem.length > 0) {
      const isStillValid = validInNewSem.some((s) => s.id === subjectId);
      if (!isStillValid) {
        setSubjectId(validInNewSem[0].id);
      }
    }
  };

  // Thêm tài liệu
  const handleAddMaterial = () => {
    if (!newMaterialUrl.trim()) return;
    let url = newMaterialUrl.trim();
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      url = "https://" + url;
    }
    const titleText = newMaterialTitle.trim() || url;
    setMaterials([
      ...materials,
      { id: "mat-" + Date.now(), title: titleText, url },
    ]);
    setNewMaterialUrl("");
    setNewMaterialTitle("");
  };

  const handleRemoveMaterial = (id: string) => {
    setMaterials(materials.filter((m) => m.id !== id));
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Vui lòng nhập tiêu đề nhiệm vụ.");
      return;
    }
    if (!subjectId) {
      setErrorMsg("Vui lòng chọn môn học.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    // Tính ngày
    let taskDate = defaultDate || new Date().toISOString().split("T")[0];
    if (deadline) {
      try {
        const dObj = new Date(deadline);
        const y = dObj.getFullYear();
        const m = String(dObj.getMonth() + 1).padStart(2, "0");
        const d = String(dObj.getDate()).padStart(2, "0");
        taskDate = `${y}-${m}-${d}`;
      } catch {}
    }

    const formData: StudyTaskFormData = {
      title: title.trim(),
      subjectId,
      semester: semester || undefined,
      classification,
      status,
      durationMinutes: isTheory ? 0 : (Number(durationMinutes) || 60),
      subtasks: initialData?.subtasks || undefined,
      checklist: initialData?.checklist || undefined,
      materials: materials.length > 0 ? materials : undefined,
      submissionUrl: isTheory ? undefined : (submissionUrl.trim() || undefined),
      deadline: deadline || undefined,
      date: taskDate,
    };

    const res = await onSubmit(formData);
    setIsSubmitting(false);

    if (res.success) {
      onOpenChange(false);
    } else {
      setErrorMsg(res.error || "Đã xảy ra lỗi khi lưu.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 rounded-lg border border-border/80 bg-card shadow-sm">
        <DialogHeader className="pb-3 border-b border-border/60">
          <DialogTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C6FF33]" />
            <span>{initialData ? "Chỉnh sửa nhiệm vụ học tập" : "Thêm nhiệm vụ học tập mới"}</span>
          </DialogTitle>
        </DialogHeader>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* =========================================================================
              HÀNG 1: Phân loại (đưa lên trước) + Tiêu đề nhiệm vụ
          ========================================================================= */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            {/* Phân loại (Drop-box đứng đầu) */}
            <div className="sm:col-span-4 flex flex-col justify-end">
              <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground h-5 mb-1.5">
                <Layers className="h-3.5 w-3.5 text-primary" />
                <span>Phân loại</span>
                <span className="text-destructive">*</span>
              </Label>
              <select
                value={classification}
                onChange={(e) => setClassification(e.target.value as StudyPlanClassification)}
                className="w-full h-10 rounded-lg border border-input bg-background/80 px-3 text-xs sm:text-sm font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                {(Object.keys(STUDY_CLASSIFICATIONS) as StudyPlanClassification[]).map((key) => (
                  <option key={key} value={key}>
                    {STUDY_CLASSIFICATIONS[key].label}
                  </option>
                ))}
              </select>
            </div>

            {/* Tiêu đề */}
            <div className="sm:col-span-8 flex flex-col justify-end">
              <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground h-5 mb-1.5">
                <FileText className="h-3.5 w-3.5 text-primary" />
                <span>Tiêu đề nhiệm vụ</span>
                <span className="text-destructive">*</span>
              </Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Xem trước Chương 1..."
                className="h-10 text-xs sm:text-sm rounded-lg bg-background/80 border-input focus-visible:ring-primary"
                autoFocus
              />
            </div>
          </div>

          {/* =========================================================================
              HÀNG 2: Học kỳ + Môn học (bỏ Trạng thái Đã xong/Chưa xong khỏi modal)
          ========================================================================= */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Học kỳ */}
            <div className="flex flex-col justify-end">
              <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground h-5 mb-1.5">
                <GraduationCap className="h-3.5 w-3.5 text-primary" />
                <span>Học kỳ</span>
                <span className="text-destructive">*</span>
              </Label>
              <select
                value={semester}
                onChange={(e) => handleSemesterChange(e.target.value)}
                className="w-full h-10 rounded-lg border border-input bg-background/80 px-3 text-xs sm:text-sm font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                {availableSemesters.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>

            {/* Môn học: Chỉ hiển thị môn thuộc học kỳ, cấu trúc '[CODE] Tên' */}
            <div className="flex flex-col justify-end">
              <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground h-5 mb-1.5">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                <span>Môn học</span>
                <span className="text-destructive">*</span>
              </Label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full h-10 rounded-lg border border-input bg-background/80 px-3 text-xs sm:text-sm font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer truncate"
              >
                {semesterSubjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    [{sub.code}] {sub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* =========================================================================
              CHỌN FILE TỪ GOOGLE DRIVE CỦA MÔN HỌC (Chỉ hiển thị ở phân loại Tự học lý thuyết)
          ========================================================================= */}
          {isTheory && (
            <div className="flex flex-col justify-end">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground h-5">
                  <HardDrive className="h-3.5 w-3.5 text-primary" />
                  <span>
                    File bài giảng từ Google Drive
                    {driveFolderStack.length > 0
                      ? ` / ${driveFolderStack[driveFolderStack.length - 1].name}`
                      : ""}
                  </span>
                </Label>
                {selectedSubject?.driveUrl && (
                  <div className="flex items-center gap-1">
                    {driveFolderStack.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setDriveFolderStack((prev) => prev.slice(0, -1))}
                        className="h-6 w-6 rounded-md border border-border/70 bg-background/80 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors"
                        title="Quay lại thư mục cha"
                        aria-label="Quay lại thư mục cha"
                      >
                        <CornerLeftUp className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fetchSubjectDriveFiles()}
                      disabled={driveLoading}
                      className="h-6 w-6 rounded-md border border-border/70 bg-background/80 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors disabled:opacity-50"
                      title="Tải lại danh sách file Drive"
                      aria-label="Tải lại danh sách file Drive"
                    >
                      <RefreshCw className={`h-3 w-3 ${driveLoading ? "animate-spin" : ""}`} />
                    </button>
                  </div>
                )}
              </div>

              {!selectedSubject?.driveUrl ? (
                <div className="h-10 px-3 rounded-lg border border-dashed border-border/80 bg-background/40 text-xs text-muted-foreground flex items-center justify-between gap-2">
                  <span className="truncate">
                    Môn học này chưa gắn link thư mục Google Drive.
                  </span>
                </div>
              ) : driveNeedsAuth ? (
                <div className="h-10 px-3 rounded-lg border border-primary/40 bg-primary/10 text-xs flex items-center justify-between gap-2">
                  <span className="text-foreground truncate">
                    {driveError || "Cần cấp quyền đọc Google Drive để chọn file bài giảng."}
                  </span>
                  <button
                    type="button"
                    onClick={handleAuthorizeGoogleDrive}
                    className="px-2.5 py-1 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] font-bold text-[11px] shrink-0 transition-colors cursor-pointer"
                  >
                    Cấp quyền Drive
                  </button>
                </div>
              ) : driveError ? (
                <div className="h-10 px-3 rounded-lg border border-destructive/40 bg-destructive/10 text-xs text-destructive flex items-center justify-between gap-2">
                  <span className="truncate">{driveError}</span>
                </div>
              ) : (
                <div className="relative flex items-center">
                  <select
                    value={selectedDriveValue}
                    onChange={(e) => handleSelectDriveItem(e.target.value)}
                    disabled={driveLoading}
                    className="w-full h-10 rounded-lg border border-input bg-background/80 px-3 text-xs sm:text-sm font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer disabled:opacity-60"
                  >
                    <option value="">
                      {driveLoading
                        ? "Đang tải danh sách file từ Google Drive..."
                        : driveFiles.length === 0
                        ? "Thư mục Google Drive trống"
                        : `Chọn file bài giảng (${driveFiles.length} mục)...`}
                    </option>
                    {driveFiles.map((file) => (
                      <option key={file.id} value={file.id}>
                        {file.isFolder ? `[Thư mục] ${file.name}` : file.name}
                      </option>
                    ))}
                  </select>
                  {driveLoading && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary absolute right-8 pointer-events-none" />
                  )}
                </div>
              )}
            </div>
          )}

          {/* =========================================================================
              HÀNG 3:
              - Tự học lý thuyết: chỉ giữ Hạn chót (bỏ Thời lượng & Link nộp bài)
              - Các loại khác: Thời lượng + Hạn chót + Link nộp bài
          ========================================================================= */}
          <div className={isTheory ? "grid grid-cols-1 gap-3.5" : "grid grid-cols-1 sm:grid-cols-3 gap-3.5"}>
            {/* Thời lượng (ẩn ở phân loại Tự học lý thuyết) */}
            {!isTheory && (
              <div className="flex flex-col justify-end">
                <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground h-5 mb-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  <span>Thời lượng (phút)</span>
                </Label>
                <Input
                  type="number"
                  min={5}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  placeholder="60"
                  className="h-10 text-xs sm:text-sm rounded-lg bg-background/80 font-mono font-bold border-input"
                />
              </div>
            )}

            {/* Hạn chót (Drop-down calendar) */}
            <div className="flex flex-col justify-end">
              <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground h-5 mb-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-primary" />
                <span>Hạn chót (Deadline)</span>
              </Label>
              <DateTimePicker
                value={deadline}
                onChange={setDeadline}
                placeholder="Chọn ngày & giờ..."
                highlightedDates={subjectClassDates}
                className="h-10 text-xs sm:text-sm rounded-lg"
              />
            </div>

            {/* Nộp bài (ẩn ở phân loại Tự học lý thuyết) */}
            {!isTheory && (
              <div className="flex flex-col justify-end">
                <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground h-5 mb-1.5">
                  <UploadCloud className="h-3.5 w-3.5 text-primary" />
                  <span>Link nộp bài</span>
                </Label>
                <Input
                  value={submissionUrl}
                  onChange={(e) => setSubmissionUrl(e.target.value)}
                  placeholder="https://courses.ut.edu.vn/..."
                  className="h-10 text-xs sm:text-sm rounded-lg bg-background/80 font-mono border-input"
                />
              </div>
            )}
          </div>

          {/* =========================================================================
              HÀNG 4: Tài liệu (Đa liên kết, cân đối trọn chiều ngang)
          ========================================================================= */}
          <div className="space-y-2 pt-2 border-t border-border/50">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                <FolderArchive className="h-3.5 w-3.5 text-primary" />
                <span>Tài liệu</span>
              </Label>
              <span className="text-[11px] font-mono text-muted-foreground font-semibold">
                {materials.length} liên kết đã thêm
              </span>
            </div>

            {/* Danh sách link tài liệu đã thêm */}
            {materials.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto p-1.5 rounded-lg bg-background/50 border border-border/60">
                {materials.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card text-xs border border-border/60 shadow-xs group"
                  >
                    <a
                      href={m.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary dark:text-[#C6FF33] font-bold hover:underline flex items-center gap-1.5 truncate text-xs min-w-0"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{m.title || m.url}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRemoveMaterial(m.id)}
                      className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors cursor-pointer shrink-0"
                      title="Xoá liên kết"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Nhập link tài liệu mới: Trải đều 100% chiều ngang pop-up */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full">
              <Input
                value={newMaterialUrl}
                onChange={(e) => setNewMaterialUrl(e.target.value)}
                placeholder="Dán link tài liệu (Google Drive, LMS, PDF)..."
                className="h-10 flex-[2] min-w-0 text-xs sm:text-sm rounded-lg bg-background/80 font-mono border-input"
              />
              <Input
                value={newMaterialTitle}
                onChange={(e) => setNewMaterialTitle(e.target.value)}
                placeholder="Tên gợi nhớ (tuỳ chọn)"
                className="h-10 flex-1 min-w-0 text-xs sm:text-sm rounded-lg bg-background/80 border-input"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleAddMaterial}
                className="h-10 w-full sm:w-10 p-0 shrink-0 rounded-lg text-xs font-bold border-border/80 hover:bg-primary/15 hover:text-primary cursor-pointer flex items-center justify-center"
                title="Thêm tài liệu"
                aria-label="Thêm tài liệu"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Footer nút hành động */}
          <DialogFooter className="pt-3 border-t border-border/60 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="text-xs font-bold h-10 px-4 rounded-lg"
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] font-semibold text-xs h-10 px-5 rounded-md transition-colors active:scale-95 cursor-pointer"
            >
              {isSubmitting ? "Đang lưu..." : initialData ? "Lưu thay đổi" : "Tạo nhiệm vụ"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
