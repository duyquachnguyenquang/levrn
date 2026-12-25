"use client";

import React, { useState } from "react";
import {
  CheckSquare,
  Mail,
  RefreshCw,
  ExternalLink,
  User,
  Users,
  CheckCircle2,
  Paperclip,
  Calendar,
  X,
  ShieldCheck,
  Tag,
  AlertTriangle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { StudyTask, GroupProject, Subject, ExternalActivity } from "@/lib/types";
import { useGoogleTasks } from "@/hooks/useGoogleTasks";
import { cn } from "@/lib/utils";

interface GoogleTasksModalProps {
  isOpen: boolean;
  onClose: () => void;
  personalTasks?: StudyTask[];
  groups?: GroupProject[];
  externalActivities?: ExternalActivity[];
  subjects?: Subject[];
}

export function GoogleTasksModal({
  isOpen,
  onClose,
  personalTasks = [],
  groups = [],
  externalActivities = [],
  subjects = [],
}: GoogleTasksModalProps) {
  const {
    connected,
    email,
    isLoading,
    isSyncing,
    connect,
    syncAll,
    syncPersonal,
    syncGroup,
  } = useGoogleTasks();

  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [apiDisabledUrl, setApiDisabledUrl] = useState<string | null>(null);

  // Tổng hợp số lượng task nhóm & hoạt động ngoài (kèm sub-task)
  const totalGroupTasks = groups.reduce(
    (acc, g) => acc + (Array.isArray(g.tasks) ? g.tasks.length : 0),
    0
  );
  const totalExternalTasks = externalActivities.reduce(
    (acc, a) =>
      acc +
      (Array.isArray(a.tasks)
        ? a.tasks.reduce(
            (s, t) => s + 1 + (Array.isArray(t.subtasks) ? t.subtasks.length : 0),
            0
          )
        : 0),
    0
  );
  const totalAllTasks = personalTasks.length + totalGroupTasks + totalExternalTasks;

  const handleConnect = () => {
    setMessage(null);
    setNeedsReauth(false);
    setApiDisabledUrl(null);
    connect(typeof window !== "undefined" ? window.location.pathname : "/dashboard");
  };

  const handleSyncAll = async () => {
    setMessage(null);
    const res = await syncAll({ personalTasks, groups, externalActivities, subjects });
    if (res.success) {
      setNeedsReauth(false);
      setApiDisabledUrl(null);
      setMessage({
        type: "success",
        text: `Đã đồng bộ ${res.total || 0} nhiệm vụ vào "My Tasks" (Cá nhân: ${res.personalSynced || 0}, Nhóm: ${res.groupSynced || 0}, Hoạt động ngoài & Sub-task: ${res.externalSynced || 0})${
          res.totalDeleted ? ` và dọn sạch ${res.totalDeleted} mục cũ` : ""
        }`,
      });
    } else {
      if (res.needsReauth) setNeedsReauth(true);
      if (res.isApiDisabled && res.enableApiUrl) setApiDisabledUrl(res.enableApiUrl);
      setMessage({
        type: "error",
        text: res.error || "Đồng bộ thất bại, vui lòng kiểm tra lại quyền truy cập Google",
      });
    }
  };

  const handleSyncPersonal = async () => {
    setMessage(null);
    const res = await syncPersonal({ personalTasks, subjects });
    if (res.success) {
      setNeedsReauth(false);
      setApiDisabledUrl(null);
      setMessage({
        type: "success",
        text: `Đã đồng bộ ${res.synced || 0} nhiệm vụ cá nhân vào "My Tasks"${
          res.deleted ? ` và dọn sạch ${res.deleted} nhiệm vụ cũ` : ""
        }`,
      });
    } else {
      if (res.needsReauth) setNeedsReauth(true);
      if (res.isApiDisabled && res.enableApiUrl) setApiDisabledUrl(res.enableApiUrl);
      setMessage({
        type: "error",
        text: res.error || "Đồng bộ nhiệm vụ cá nhân thất bại",
      });
    }
  };

  const handleSyncGroup = async () => {
    setMessage(null);
    const res = await syncGroup({ groups, subjects });
    if (res.success) {
      setNeedsReauth(false);
      setApiDisabledUrl(null);
      setMessage({
        type: "success",
        text: `Đã đồng bộ ${res.synced || 0} nhiệm vụ nhóm vào "Groupworks"${
          res.deleted ? ` và dọn sạch ${res.deleted} nhiệm vụ cũ/mẫu` : ""
        }`,
      });
    } else {
      if (res.needsReauth) setNeedsReauth(true);
      if (res.isApiDisabled && res.enableApiUrl) setApiDisabledUrl(res.enableApiUrl);
      setMessage({
        type: "error",
        text: res.error || "Đồng bộ nhiệm vụ nhóm thất bại",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {/* Container Dialog bo tròn 5-10% (rounded-lg) theo Rule 1.6 & 1.12 */}
      <DialogContent className="sm:max-w-[560px] p-5 rounded-lg border border-border/80 bg-card shadow-sm [&>button.absolute]:hidden">
        {/* Header Tinh gọn - Không subtitle thừa bên dưới (Rule 1.1), Nút X chuẩn Rule 1.12 */}
        <DialogHeader className="p-0 border-b border-border/60 pb-3 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <CheckSquare className="h-4 w-4" />
            </div>
            <DialogTitle className="text-base font-bold text-foreground">
              Google Tasks
            </DialogTitle>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-md border border-border/80 bg-background hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer active:scale-95 shrink-0"
            title="Đóng hộp thoại"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </DialogHeader>

        {/* Nội dung chính */}
        <div className="space-y-4 py-1 text-xs">
          {/* Thông báo kết quả thao tác */}
          {message && (
            <div
              className={cn(
                "p-3 rounded-md text-xs font-semibold flex items-center gap-2 border animate-in fade-in-50 duration-200",
                message.type === "success"
                  ? "bg-muted/60 border-border/80 text-primary"
                  : "bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300"
              )}
            >
              {message.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              ) : (
                <X className="h-4 w-4 shrink-0 text-rose-500" />
              )}
              <span className="flex-1">{message.text}</span>
            </div>
          )}

          {/* 1. Trạng thái kết nối Google */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <ShieldCheck className="w-3.5 h-3.5" /> Trạng thái tài khoản Google
            </Label>
            <div className="p-3 rounded-md bg-muted/40 border border-border/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-7 w-7 rounded-md bg-background border border-border/80 flex items-center justify-center shrink-0">
                  <Mail className="h-3.5 w-3.5 text-primary" />
                </div>
                <div className="min-w-0">
                  {connected && email ? (
                    <>
                      <p className="font-bold text-foreground text-xs truncate">
                        {email}
                      </p>
                      {needsReauth ? (
                        <span className="text-[10px] text-muted-foreground font-bold flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-muted/60" />
                          Cần cấp thêm quyền Google Tasks
                        </span>
                      ) : (
                        <span className="text-[10px] text-primary font-bold flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-muted/60" />
                          Đã liên kết tài khoản Google
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="font-bold text-foreground text-xs">
                        Chưa liên kết tài khoản Google
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Đăng nhập để đồng bộ nhiệm vụ vào Google Tasks
                      </p>
                    </>
                  )}
                </div>
              </div>

              {connected ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleConnect}
                    disabled={isLoading || isSyncing}
                    className="h-8 px-2.5 rounded-md border-border/80 text-xs font-semibold hover:bg-muted"
                    title="Cấp lại quyền truy cập hoặc đổi tài khoản Google"
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Cấp lại quyền
                  </Button>
                  <a
                    href="https://tasks.google.com/tasks/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 w-8 rounded-md border border-border/80 bg-background hover:bg-muted text-foreground flex items-center justify-center font-bold text-xs shrink-0 transition-colors cursor-pointer active:scale-95"
                    title="Mở ứng dụng Google Tasks trên web"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                  </a>
                </div>
              ) : (
                <Button
                  type="button"
                  onClick={handleConnect}
                  disabled={isLoading}
                  className="h-8 px-3 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-bold shrink-0 shadow-xs cursor-pointer active:scale-95"
                >
                  Kết nối Google
                </Button>
              )}
            </div>
          </div>

          {/* Cảnh báo thiếu quyền & nút cấp quyền nhanh */}
          {needsReauth && (
            <div className="p-3 rounded-md bg-muted/60 border border-border/80 text-xs space-y-2 animate-in fade-in-50 duration-200">
              <div className="flex items-center gap-2 font-bold text-muted-foreground">
                <AlertTriangle className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span>Yêu cầu cấp thêm quyền Google Tasks</span>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Tài khoản Google hiện tại chưa được cấp quyền Google Tasks (do đã đăng nhập từ trước khi có tính năng Tasks). Vui lòng bấm nút bên dưới để cấp quyền Google Tasks.
              </p>
              <Button
                type="button"
                onClick={handleConnect}
                className="h-8 px-3 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-bold cursor-pointer active:scale-95 w-full sm:w-auto"
              >
                Cấp quyền Google Tasks ngay
              </Button>
            </div>
          )}

          {/* Cảnh báo API chưa được Bật trên Google Cloud */}
          {apiDisabledUrl && (
            <div className="p-3 rounded-md bg-muted/60 border border-border/80 text-xs space-y-2 animate-in fade-in-50 duration-200">
              <div className="flex items-center gap-2 font-bold text-muted-foreground">
                <AlertTriangle className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span>Google Tasks API chưa được Bật trên Google Cloud</span>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Dự án Google Cloud của bạn chưa kích hoạt dịch vụ Google Tasks API. Bấm nút bên dưới để mở trang Google Cloud Console và bấm <strong>Bật (Enable)</strong>, sau đó đợi 1-2 phút rồi thử đồng bộ lại.
              </p>
              <a
                href={apiDisabledUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-bold transition-colors cursor-pointer active:scale-95 shadow-xs"
              >
                <span>Mở Google Cloud Console để Bật Tasks API</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}

          {/* 2. Cấu hình đồng bộ hợp nhất 1 danh sách duy nhất: My Tasks */}
          <div className="p-3 rounded-md bg-muted/20 border border-border/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <CheckSquare className="h-3.5 w-3.5 text-primary" />
                <span className="font-bold text-foreground text-xs">
                  My Tasks (Danh sách duy nhất)
                </span>
              </div>
              <Badge variant="outline" className="font-mono tabular-nums text-[10px] px-1.5 py-0">
                {totalAllTasks} mục
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-0.5 text-[11px]">
              <div className="px-2 py-1.5 rounded-sm bg-background border border-border/60">
                <div className="text-muted-foreground">Cá nhân</div>
                <div className="font-mono tabular-nums font-semibold text-foreground">
                  {personalTasks.length}
                </div>
              </div>
              <div className="px-2 py-1.5 rounded-sm bg-background border border-border/60">
                <div className="text-muted-foreground">Nhóm</div>
                <div className="font-mono tabular-nums font-semibold text-foreground">
                  {totalGroupTasks}
                </div>
              </div>
              <div className="px-2 py-1.5 rounded-sm bg-background border border-border/60">
                <div className="text-muted-foreground">Ngoài & Sub-task</div>
                <div className="font-mono tabular-nums font-semibold text-foreground">
                  {totalExternalTasks}
                </div>
              </div>
            </div>

            <div className="space-y-1 text-[11px] text-muted-foreground pt-1 border-t border-border/50">
              <div className="flex items-center gap-1">
                <Tag className="h-3 w-3 text-muted-foreground shrink-0" />
                <span>
                  Tiền tố: <strong className="text-foreground">[MÃ MÔN]</strong> ·{" "}
                  <strong className="text-foreground">[NHÓM · MÃ]</strong> ·{" "}
                  <strong className="text-foreground">[NGOÀI · CODE]</strong>
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3 text-muted-foreground shrink-0" />
                <span>
                  Sub-task Hoạt động ngoài đồng bộ thành <strong className="text-foreground">sub-task thật</strong> dưới đầu việc cha
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Paperclip className="h-3 w-3 text-muted-foreground shrink-0" />
                <span>Tự động dọn các mục LEVRN cũ ở Groupworks & Activities</span>
              </div>
            </div>
          </div>
        </div>

        {/* Nút hành động Footer */}
        <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="h-9 px-3 text-xs font-bold rounded-md hover:bg-muted text-muted-foreground cursor-pointer"
          >
            Đóng
          </Button>

          <Button
            type="button"
            onClick={handleSyncAll}
            disabled={!connected || isSyncing}
            className="h-9 px-4 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isSyncing && "animate-spin")} />
            <span>Đồng bộ tất cả vào My Tasks ({totalAllTasks})</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
