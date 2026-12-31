"use client";

import React, { useState, useEffect, useRef } from "react";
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
import { Subject } from "@/lib/types";
import {
  SubjectReviewConfig,
  SubjectReviewContent,
  SubjectReviewProgress,
  SubjectReviewSet,
  RMA_DECISION_FRAMEWORK,
  GENERIC_DECISION_FRAMEWORK,
} from "@/lib/reviewTypes";
import {
  buildAiReviewPrompt,
  parseImportedReviewJson,
} from "@/lib/reviewImportExport";
import {
  BookOpen,
  Layers,
  Percent,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Copy,
  Check,
  X,
  FileJson,
  AlertCircle,
  Type,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ReviewSetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjects: Subject[];
  existingSubjectIds: string[];
  editingSet?: SubjectReviewSet | null;
  onCreate: (params: {
    subject: Pick<Subject, "id" | "code" | "name">;
    config: SubjectReviewConfig;
    content?: SubjectReviewContent;
    progress?: SubjectReviewProgress;
  }) => Promise<{ success: boolean; error?: string }>;
  onUpdateConfig: (
    id: string,
    config: SubjectReviewConfig,
    importedContent?: SubjectReviewContent
  ) => Promise<{ success: boolean }>;
}

export function ReviewSetModal({
  open,
  onOpenChange,
  subjects,
  existingSubjectIds,
  editingSet,
  onCreate,
  onUpdateConfig,
}: ReviewSetModalProps) {
  const availableSubjects = editingSet
    ? subjects
    : subjects.filter((s) => !existingSubjectIds.includes(s.id));

  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [subtitle, setSubtitle] = useState("Ôn thi Cuối khóa");
  const [modules, setModules] = useState({
    handbook: true,
    mcq: true,
    essay: true,
    practice: true,
    mock: true,
  });
  const [weights, setWeights] = useState({ mcq: 40, essay: 40, practice: 20 });
  const [frameworkPreset, setFrameworkPreset] = useState<"generic" | "rma">("generic");
  const [jsonText, setJsonText] = useState("");
  const [importPreview, setImportPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setJsonText("");
    setImportPreview(null);
    setCopiedPrompt(false);
    setSaving(false);

    if (editingSet) {
      setSelectedSubjectId(editingSet.subjectId);
      setSubtitle(editingSet.config.subtitle || "Ôn thi Cuối khóa");
      setModules({ ...editingSet.config.modules });
      setWeights({ ...editingSet.config.weights });
      setFrameworkPreset(
        editingSet.config.decisionFramework?.matrix?.enabled ? "rma" : "generic"
      );
    } else {
      const first = availableSubjects[0];
      setSelectedSubjectId(first?.id || "");
      setSubtitle("Ôn thi Cuối khóa");
      setModules({
        handbook: true,
        mcq: true,
        essay: true,
        practice: true,
        mock: true,
      });
      setWeights({ mcq: 40, essay: 40, practice: 20 });
      setFrameworkPreset("generic");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingSet]);

  const currentSubject =
    subjects.find((s) => s.id === selectedSubjectId) ||
    (editingSet
      ? {
          id: editingSet.subjectId,
          code: editingSet.subjectCode,
          name: editingSet.subjectName,
        }
      : null);

  const buildCurrentConfig = (): SubjectReviewConfig => ({
    subtitle: subtitle.trim() || "Bộ ôn tập môn học",
    modules,
    weights: {
      mcq: modules.mcq ? Math.max(0, Number(weights.mcq) || 0) : 0,
      essay: modules.essay ? Math.max(0, Number(weights.essay) || 0) : 0,
      practice: modules.practice ? Math.max(0, Number(weights.practice) || 0) : 0,
    },
    decisionFramework:
      frameworkPreset === "rma"
        ? RMA_DECISION_FRAMEWORK
        : editingSet?.config.decisionFramework && !editingSet.config.decisionFramework.matrix?.enabled
        ? editingSet.config.decisionFramework
        : GENERIC_DECISION_FRAMEWORK,
  });

  const handleCopyPrompt = async () => {
    const code = currentSubject?.code || "MON";
    const name = currentSubject?.name || "Tên môn học";
    const prompt = buildAiReviewPrompt({
      subjectCode: code,
      subjectName: name,
      config: buildCurrentConfig(),
    });
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      toast.success("Đã sao chép Prompt chuẩn JSON cho AI");
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      toast.error("Không thể sao chép vào clipboard");
    }
  };

  const handleJsonChange = (raw: string) => {
    setJsonText(raw);
    setError(null);
    if (!raw.trim()) {
      setImportPreview(null);
      return;
    }
    const res = parseImportedReviewJson(raw);
    if (!res.success) {
      setImportPreview(null);
      setError(res.error || "JSON không hợp lệ");
      return;
    }
    const s = res.stats!;
    setImportPreview(
      `Hợp lệ: ${s.chapters} chương · ${s.mcqs} TN · ${s.essays} TL · ${s.cases} Case · ${s.quantDrills} ĐL · ${s.mockExams} Đề`
    );
    if (res.data?.config?.weights) {
      setWeights({
        mcq: res.data.config.weights.mcq ?? weights.mcq,
        essay: res.data.config.weights.essay ?? weights.essay,
        practice: res.data.config.weights.practice ?? weights.practice,
      });
    }
    if (res.data?.config?.modules) {
      setModules((prev) => ({ ...prev, ...res.data?.config?.modules }));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        handleJsonChange(reader.result);
      }
    };
    reader.readAsText(file, "utf-8");
    e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!editingSet && !currentSubject) {
      setError("Vui lòng chọn môn học.");
      return;
    }

    let importedContent: SubjectReviewContent | undefined;
    let importedProgress: SubjectReviewProgress | undefined;
    let importedConfigOverride: Partial<SubjectReviewConfig> | undefined;

    if (jsonText.trim()) {
      const parsed = parseImportedReviewJson(jsonText);
      if (!parsed.success || !parsed.data) {
        setError(parsed.error || "Dữ liệu JSON không hợp lệ.");
        return;
      }
      importedContent = parsed.data.content;
      importedProgress = parsed.data.progress as SubjectReviewProgress | undefined;
      importedConfigOverride = parsed.data.config;
    }

    const baseConfig = buildCurrentConfig();
    const finalConfig: SubjectReviewConfig = {
      ...baseConfig,
      ...(importedConfigOverride?.decisionFramework
        ? { decisionFramework: importedConfigOverride.decisionFramework }
        : {}),
    };

    setSaving(true);
    if (editingSet) {
      await onUpdateConfig(editingSet.id, finalConfig, importedContent);
      toast.success(
        importedContent
          ? `Đã cập nhật cấu hình & nạp dữ liệu JSON cho [${editingSet.subjectCode}]`
          : `Đã cập nhật cấu hình ôn tập [${editingSet.subjectCode}]`
      );
      setSaving(false);
      onOpenChange(false);
    } else if (currentSubject) {
      const res = await onCreate({
        subject: currentSubject,
        config: finalConfig,
        content: importedContent,
        progress: importedProgress,
      });
      setSaving(false);
      if (res.success) {
        toast.success(`Đã tạo bộ ôn tập cho [${currentSubject.code}]`);
        onOpenChange(false);
      } else {
        setError(res.error || "Không thể tạo bộ ôn tập.");
      }
    }
  };

  const totalWeight =
    (modules.mcq ? Number(weights.mcq) || 0 : 0) +
    (modules.essay ? Number(weights.essay) || 0 : 0) +
    (modules.practice ? Number(weights.practice) || 0 : 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col gap-0 w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[88vh] p-0 rounded-lg border border-border/80 bg-card shadow-sm overflow-hidden [&>button.absolute]:hidden">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 px-5 py-3.5 border-b border-border/70 space-y-0 shrink-0">
          <DialogTitle className="text-base font-semibold text-foreground tracking-tight truncate">
            {editingSet
              ? `Cấu hình & Import · [${editingSet.subjectCode}] ${editingSet.subjectName}`
              : "Tạo bộ ôn tập môn học"}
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

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
            {error && (
              <div className="p-2.5 rounded-md bg-destructive/10 border border-destructive/30 text-destructive text-xs font-medium flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Chọn môn học + Mô tả ngắn */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>Môn học</span>
                </Label>
                {editingSet ? (
                  <div className="h-10 px-3 rounded-md border border-border/80 bg-muted/40 flex items-center text-xs sm:text-sm font-medium text-foreground truncate">
                    [{editingSet.subjectCode}] {editingSet.subjectName}
                  </div>
                ) : availableSubjects.length > 0 ? (
                  <select
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-border/80 bg-background text-xs sm:text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary truncate"
                  >
                    {availableSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.code}] {s.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="h-10 px-3 rounded-md border border-dashed border-border/80 bg-muted/20 flex items-center text-xs text-muted-foreground">
                    Tất cả môn học đã có bộ ôn tập
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Type className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>Kỳ thi / Nhãn bộ ôn</span>
                </Label>
                <Input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="VD: Ôn thi Cuối khóa · HK1 2026-2027"
                  className="h-10 rounded-md text-xs sm:text-sm bg-background border-border/80"
                />
              </div>
            </div>

            {/* Bật / tắt mô-đun theo môn */}
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span>Chế độ ôn tập kích hoạt</span>
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  [
                    { key: "handbook", label: "Sổ tay" },
                    { key: "mcq", label: "Trắc nghiệm" },
                    { key: "essay", label: "Tự luận" },
                    { key: "practice", label: "Thực hành" },
                    { key: "mock", label: "Thi thử" },
                  ] as const
                ).map((item) => {
                  const active = modules[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        setModules((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      className={cn(
                        "h-9 px-2.5 rounded-md border text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5",
                        active
                          ? "bg-[#7D39EB]/10 border-[#7D39EB]/50 text-foreground font-semibold"
                          : "bg-background border-border/70 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tỷ trọng điểm thi + Khung thực hành */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-7 space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <Percent className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Tỷ trọng điểm thi (%)</span>
                  </Label>
                  <span
                    className={cn(
                      "text-[11px] font-mono tabular-nums",
                      totalWeight === 100 ? "text-muted-foreground" : "text-amber-600 dark:text-amber-400"
                    )}
                  >
                    Tổng {totalWeight}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">Trắc nghiệm</span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!modules.mcq}
                      value={modules.mcq ? weights.mcq : 0}
                      onChange={(e) =>
                        setWeights((w) => ({ ...w, mcq: Number(e.target.value) }))
                      }
                      className="h-9 rounded-md font-mono tabular-nums text-xs bg-background border-border/80"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">Tự luận</span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!modules.essay}
                      value={modules.essay ? weights.essay : 0}
                      onChange={(e) =>
                        setWeights((w) => ({ ...w, essay: Number(e.target.value) }))
                      }
                      className="h-9 rounded-md font-mono tabular-nums text-xs bg-background border-border/80"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">Thực hành</span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!modules.practice}
                      value={modules.practice ? weights.practice : 0}
                      onChange={(e) =>
                        setWeights((w) => ({ ...w, practice: Number(e.target.value) }))
                      }
                      className="h-9 rounded-md font-mono tabular-nums text-xs bg-background border-border/80"
                    />
                  </div>
                </div>
              </div>

              <div className="sm:col-span-5 space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>Khung phân tích Case</span>
                </Label>
                <select
                  value={frameworkPreset}
                  onChange={(e) => setFrameworkPreset(e.target.value as "generic" | "rma")}
                  disabled={!modules.practice}
                  className="w-full h-9 mt-5 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                >
                  <option value="generic">Khung tình huống đa môn chuẩn</option>
                  <option value="rma">Ma trận 5×5 & 4 Chiến lược rủi ro</option>
                </select>
              </div>
            </div>

            {/* Nhập nhanh gói JSON từ AI (1 chạm) */}
            <div className="space-y-2 pt-3 border-t border-border/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <FileJson className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>Nạp gói dữ liệu JSON (tuỳ chọn)</span>
                </Label>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyPrompt}
                    className="h-7 px-2.5 rounded-md text-xs font-medium border-border/80 bg-background hover:bg-muted cursor-pointer gap-1.5"
                  >
                    {copiedPrompt ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                    <span>Copy Prompt AI</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-7 px-2.5 rounded-md text-xs font-medium border-border/80 bg-background hover:bg-muted cursor-pointer gap-1.5"
                  >
                    <Upload className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Chọn file JSON</span>
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </div>

              <Textarea
                value={jsonText}
                onChange={(e) => handleJsonChange(e.target.value)}
                placeholder='Dán khối JSON do AI tạo từ slide bài giảng hoặc file backup LEVRN Review (.json)...'
                rows={4}
                className="font-mono text-xs rounded-md bg-background border-border/80 resize-y"
              />

              {importPreview && (
                <div className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>{importPreview}</span>
                </div>
              )}
            </div>
          </div>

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
              type="submit"
              disabled={saving || (!editingSet && !currentSubject)}
              className="h-9 px-4 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
            >
              {saving ? "Đang lưu..." : editingSet ? "Lưu thay đổi" : "Tạo bộ ôn tập"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
