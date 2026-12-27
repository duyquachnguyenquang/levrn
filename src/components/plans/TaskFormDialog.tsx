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
  X,
} from "lucide-react";

interface DriveFileOption {
  id: string;
  name: string;
  mimeType: string;
  webViewLink: string;
  isFolder: boolean;
}

export interface TaskFormBodyProps {
  active: boolean;
  onClose: () => void;
  onSubmit: (data: StudyTaskFormData) => Promise<{ success: boolean; error?: string }>;
  initialData?: StudyTask | null;
  defaultDate?: string;
  defaultSubjectId?: string;
  defaultStatus?: StudyTaskStatus;
  subjects: Subject[];
  topSlot?: React.ReactNode;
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
  headerSlot?: React.ReactNode;
}

export function TaskFormBody({
  active,
  onClose,
  onSubmit,
  initialData,
  defaultDate,
  defaultSubjectId,
  defaultStatus = "todo",
  subjects,
  topSlot,
}: TaskFormBodyProps) {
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
    if (!active) return;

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
  }, [active, initialData, defaultSubjectId, defaultStatus, subjects, availableSemesters]);

  // Reset thư mục con khi đổi môn học
  useEffect(() => {
    setDriveFolderStack([]);
    setSelectedDriveValue("");
  }, [subjectId]);

  // Tải danh sách file Google Drive của môn học khi đang chọn phân loại "Tự học lý thuyết"
  const fetchSubjectDriveFiles = useCallback(async () => {
    if (!active || !isTheory) return;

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
  }, [active, isTheory, selectedSubject?.driveUrl, driveFolderStack]);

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
      onClose();
    } else {
      setErrorMsg(res.error || "Đã xảy ra lỗi khi lưu.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
        {topSlot && <div>{topSlot}</div>}

        {errorMsg && (
          <div className="p-3 rounded-md bg-destructive/15 border border-destructive/30 text-destructive text-xs font-medium">
            {errorMsg}
          </div>
        )}
        {/* =========================================================================
            HÀNG 1: Phân loại (đưa lên trước) + Tiêu đề nhiệm vụ
        ========================================================================= */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          {/* Phân loại (Drop-box đứng đầu) */}
          <div className="sm:col-span-4 flex flex-col justify-end space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>Phân loại</span>
              <span className="text-destructive">*</span>
            </Label>
            <select
              value={classification}
              onChange={(e) => setClassification(e.target.value as StudyPlanClassification)}
              className="w-full h-10 rounded-md border border-border/80 bg-background px-3 text-xs sm:text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              {(Object.keys(STUDY_CLASSIFICATIONS) as StudyPlanClassification[]).map((key) => (
                <option key={key} value={key}>
                  {STUDY_CLASSIFICATIONS[key].label}
                </option>
              ))}
            </select>
          </div>

          {/* Tiêu đề */}
          <div className="sm:col-span-8 flex flex-col justify-end space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>Tiêu đề nhiệm vụ</span>
              <span className="text-destructive">*</span>
            </Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Xem trước Chương 1..."
              className="h-10 text-xs sm:text-sm rounded-md bg-background border-border/80"
              autoFocus
            />
          </div>
        </div>

        {/* =========================================================================
            HÀNG 2: Học kỳ + Môn học (bỏ Trạng thái Đã xong/Chưa xong khỏi modal)
        ========================================================================= */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Học kỳ */}
          <div className="flex flex-col justify-end space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>Học kỳ</span>
              <span className="text-destructive">*</span>
            </Label>
            <select
              value={semester}
              onChange={(e) => handleSemesterChange(e.target.value)}
              className="w-full h-10 rounded-md border border-border/80 bg-background px-3 text-xs sm:text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              {availableSemesters.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </div>

          {/* Môn học: Chỉ hiển thị môn thuộc học kỳ, cấu trúc '[CODE] Tên' */}
          <div className="flex flex-col justify-end space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>Môn học</span>
              <span className="text-destructive">*</span>
            </Label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full h-10 rounded-md border border-border/80 bg-background px-3 text-xs sm:text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer truncate"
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
          <div className="flex flex-col justify-end space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <HardDrive className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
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
                      className="h-6 w-6 rounded-md border border-border/70 bg-background hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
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
                    className="h-6 w-6 rounded-md border border-border/70 bg-background hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
                    title="Tải lại danh sách file Drive"
                    aria-label="Tải lại danh sách file Drive"
                  >
                    <RefreshCw className={`h-3 w-3 ${driveLoading ? "animate-spin" : ""}`} />
                  </button>
                </div>
              )}
            </div>

            {!selectedSubject?.driveUrl ? (
              <div className="h-10 px-3 rounded-md border border-dashed border-border/80 bg-background/40 text-xs text-muted-foreground flex items-center justify-between gap-2">
                <span className="truncate">
                  Môn học này chưa gắn link thư mục Google Drive.
                </span>
              </div>
            ) : driveNeedsAuth ? (
              <div className="h-10 px-3 rounded-md border border-border/80 bg-muted/40 text-xs flex items-center justify-between gap-2">
                <span className="text-foreground truncate">
                  {driveError || "Cần cấp quyền đọc Google Drive để chọn file bài giảng."}
                </span>
                <button
                  type="button"
                  onClick={handleAuthorizeGoogleDrive}
                  className="px-2.5 py-1 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] font-semibold text-[11px] shrink-0 transition-colors cursor-pointer"
                >
                  Cấp quyền Drive
                </button>
              </div>
            ) : driveError ? (
              <div className="h-10 px-3 rounded-md border border-destructive/40 bg-destructive/10 text-xs text-destructive flex items-center justify-between gap-2">
                <span className="truncate">{driveError}</span>
              </div>
            ) : (
              <div className="relative flex items-center">
                <select
                  value={selectedDriveValue}
                  onChange={(e) => handleSelectDriveItem(e.target.value)}
                  disabled={driveLoading}
                  className="w-full h-10 rounded-md border border-border/80 bg-background px-3 text-xs sm:text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer disabled:opacity-60"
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
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground absolute right-8 pointer-events-none" />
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
            <div className="flex flex-col justify-end space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span>Thời lượng (phút)</span>
              </Label>
              <Input
                type="number"
                min={5}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                placeholder="60"
                className="h-10 text-xs sm:text-sm rounded-md bg-background font-mono font-medium tabular-nums border-border/80"
              />
            </div>
          )}

          {/* Hạn chót (Drop-down calendar) */}
          <div className="flex flex-col justify-end space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>Hạn chót</span>
            </Label>
            <DateTimePicker
              value={deadline}
              onChange={setDeadline}
              placeholder="Chọn ngày & giờ..."
              highlightedDates={subjectClassDates}
              className="h-10 text-xs sm:text-sm rounded-md"
            />
          </div>

          {/* Nộp bài (ẩn ở phân loại Tự học lý thuyết) */}
          {!isTheory && (
            <div className="flex flex-col justify-end space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <UploadCloud className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span>Link nộp bài</span>
              </Label>
              <Input
                value={submissionUrl}
                onChange={(e) => setSubmissionUrl(e.target.value)}
                placeholder="https://courses.ut.edu.vn/..."
                className="h-10 text-xs sm:text-sm rounded-md bg-background font-mono border-border/80"
              />
            </div>
          )}
        </div>

        {/* =========================================================================
            HÀNG 4: Tài liệu (Đa liên kết, cân đối trọn chiều ngang)
        ========================================================================= */}
        <div className="space-y-2 pt-2 border-t border-border/50">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <FolderArchive className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>Tài liệu</span>
            </Label>
            <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
              {materials.length} liên kết đã thêm
            </span>
          </div>

          {/* Danh sách link tài liệu đã thêm */}
          {materials.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto p-1.5 rounded-md bg-background/50 border border-border/60">
              {materials.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-md bg-card text-xs border border-border/60 group"
                >
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-foreground font-medium hover:underline flex items-center gap-1.5 truncate text-xs min-w-0"
                  >
                    <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0" />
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
              className="h-10 flex-[2] min-w-0 text-xs sm:text-sm rounded-md bg-background font-mono border-border/80"
            />
            <Input
              value={newMaterialTitle}
              onChange={(e) => setNewMaterialTitle(e.target.value)}
              placeholder="Tên gợi nhớ (tuỳ chọn)"
              className="h-10 flex-1 min-w-0 text-xs sm:text-sm rounded-md bg-background border-border/80"
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleAddMaterial}
              className="h-10 w-full sm:w-10 p-0 shrink-0 rounded-md text-xs font-medium border-border/80 bg-background hover:bg-muted cursor-pointer flex items-center justify-center"
              title="Thêm tài liệu"
              aria-label="Thêm tài liệu"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Footer nút hành động ghim cố định đồng bộ chiều cao */}
      <DialogFooter className="shrink-0 px-5 py-3.5 border-t border-border/60 flex items-center justify-end gap-2 bg-card">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="text-xs font-medium h-9 px-4 rounded-md cursor-pointer"
        >
          Hủy
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] font-semibold text-xs h-9 px-4 rounded-md transition-colors active:scale-95 cursor-pointer"
        >
          {isSubmitting ? "Đang lưu..." : initialData ? "Lưu thay đổi" : "Tạo nhiệm vụ"}
        </Button>
      </DialogFooter>
    </form>
  );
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
  headerSlot,
}: TaskFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col gap-0 w-[calc(100vw-2rem)] sm:max-w-2xl h-[600px] max-h-[88vh] p-0 rounded-lg border border-border/80 bg-card shadow-sm overflow-hidden [&>button.absolute]:hidden">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 px-5 py-3.5 border-b border-border/70 space-y-0 shrink-0">
          <DialogTitle className="text-base font-semibold text-foreground tracking-tight">
            {initialData ? "Chỉnh sửa nhiệm vụ" : "Thêm nhiệm vụ mới"}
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

        <TaskFormBody
          active={open}
          onClose={() => onOpenChange(false)}
          onSubmit={onSubmit}
          initialData={initialData}
          defaultDate={defaultDate}
          defaultSubjectId={defaultSubjectId}
          defaultStatus={defaultStatus}
          subjects={subjects}
          topSlot={headerSlot}
        />
      </DialogContent>
    </Dialog>
  );
}
