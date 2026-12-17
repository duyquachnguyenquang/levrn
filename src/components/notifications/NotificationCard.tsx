"use client";

import React from "react";
import Link from "next/link";
import {
  AppNotification,
  NotificationType,
  NotificationCategory,
} from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  Clock,
  UserCheck,
  Info,
  CheckCircle2,
  Trash2,
  Check,
  ArrowUpRight,
  Bell,
  Users,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NotificationCardProps {
  notification: AppNotification;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
}

export function NotificationCard({
  notification,
  onMarkAsRead,
  onDelete,
}: NotificationCardProps) {
  // Format relative time
  const getRelativeTime = (isoString: string) => {
    const diffMs = Date.now() - new Date(isoString).getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Vừa xong";
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays === 1) return "Hôm qua";
    return `${diffDays} ngày trước`;
  };

  // Icon đơn sắc theo loại (chỉ giữ đỏ trầm cho deadline / warning)
  const getIcon = (type: NotificationType) => {
    switch (type) {
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-rose-500" />;
      case "deadline":
        return <Clock className="h-4 w-4 text-rose-500" />;
      case "attendance":
        return <UserCheck className="h-4 w-4 text-primary" />;
      case "success":
        return <CheckCircle2 className="h-4 w-4 text-primary" />;
      default:
        return <Info className="h-4 w-4 text-muted-foreground" />;
    }
  };

  // Badge phân loại đơn sắc trung tính (bo góc vuông 5-10%, không pill loè loẹt)
  const getCategoryBadge = (cat: NotificationCategory) => {
    const labelMap: Record<NotificationCategory, string> = {
      attendance: "Chuyên cần",
      groups: "Đồ án nhóm",
      schedule: "Lịch học",
      grades: "Điểm số",
      system: "Hệ thống",
    };
    return (
      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-xs bg-muted/70 text-muted-foreground border border-border/80">
        {labelMap[cat] || "Hệ thống"}
      </span>
    );
  };

  return (
    <Card
      className={cn(
        "border transition-colors duration-200 rounded-lg hover:border-primary/45 group/notif",
        notification.read
          ? "bg-card/70 border-border/70"
          : "bg-card border-primary/40"
      )}
    >
      <CardContent className="p-3.5 sm:p-4 flex items-start gap-3">
        {/* Cột icon trung tính phẳng */}
        <div
          className={cn(
            "h-9 w-9 rounded-md border flex items-center justify-center shrink-0 mt-0.5",
            notification.type === "warning" || notification.type === "deadline"
              ? "bg-rose-500/10 border-rose-500/30"
              : "bg-muted/50 border-border/80"
          )}
        >
          {getIcon(notification.type)}
        </div>

        {/* Cột nội dung */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {getCategoryBadge(notification.category)}
              <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                {getRelativeTime(notification.createdAt)}
              </span>
            </div>

            {/* Chấm tròn chưa đọc */}
            {!notification.read && (
              <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
            )}
          </div>

          <h4
            className={cn(
              "text-xs sm:text-sm mt-1.5 leading-snug",
              notification.read
                ? "font-medium text-foreground/85"
                : "font-semibold text-foreground"
            )}
          >
            {notification.title}
          </h4>

          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
            {notification.message}
          </p>

          {/* Nút điều hướng nhanh nếu có link */}
          <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-border/40">
            {notification.link ? (
              <Link
                href={notification.link}
                onClick={() => onMarkAsRead(notification.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <span>Đi đến trang chi tiết</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span />
            )}

            {/* Các thao tác: Đánh dấu đã đọc / Xoá */}
            <div className="flex items-center gap-1 shrink-0">
              {!notification.read && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => onMarkAsRead(notification.id)}
                  className="h-7 w-7 rounded-md text-muted-foreground hover:text-primary"
                  title="Đánh dấu đã đọc"
                  aria-label="Đánh dấu đã đọc"
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
              )}

              <Button
                size="icon"
                variant="ghost"
                onClick={() => onDelete(notification.id)}
                className="h-7 w-7 rounded-md text-muted-foreground hover:text-destructive"
                title="Xoá thông báo"
                aria-label="Xoá thông báo"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
