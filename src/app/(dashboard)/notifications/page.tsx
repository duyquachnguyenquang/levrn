"use client";

import React, { useState, useMemo } from "react";
import { useNotifications } from "@/hooks/useNotifications";
import { NotificationCard } from "@/components/notifications/NotificationCard";
import { CreateNotificationModal } from "@/components/notifications/CreateNotificationModal";
import { AppNotificationFormData } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ListToolbar } from "@/components/ui/list-toolbar";
import {
  Bell,
  CheckCheck,
  Trash2,
  Plus,
  Search,
  AlertCircle,
  Inbox,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { LAYOUT_SPRING } from "@/components/ui/motion";

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    isLoading,
    addNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearReadNotifications,
  } = useNotifications();

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "unread_first">("newest");
  const [activeTab, setActiveTab] = useState<
    "all" | "unread" | "alerts" | "attendance" | "groups" | "system"
  >("all");
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Lọc thông báo
  const filteredNotifications = useMemo(() => {
    return notifications.filter((notif) => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        notif.title.toLowerCase().includes(q) ||
        notif.message.toLowerCase().includes(q);

      let matchTab = true;
      if (activeTab === "unread") {
        matchTab = !notif.read;
      } else if (activeTab === "alerts") {
        matchTab = notif.type === "warning" || notif.type === "deadline";
      } else if (activeTab === "attendance") {
        matchTab = notif.category === "attendance";
      } else if (activeTab === "groups") {
        matchTab = notif.category === "groups";
      } else if (activeTab === "system") {
        matchTab = notif.category === "system" || notif.category === "schedule";
      }

      return matchQuery && matchTab;
    });
  }, [notifications, searchQuery, activeTab]);

  const sortedNotifications = useMemo(() => {
    return [...filteredNotifications].sort((a, b) => {
      if (sortBy === "unread_first" && a.read !== b.read) {
        return a.read ? 1 : -1;
      }
      if (sortBy === "oldest") {
        return (a.createdAt || "").localeCompare(b.createdAt || "");
      }
      return (b.createdAt || "").localeCompare(a.createdAt || "");
    });
  }, [filteredNotifications, sortBy]);

  const handleCreateNotification = (data: AppNotificationFormData) => {
    addNotification(data);
  };

  return (
    <div className="flex flex-col gap-3.5 h-[calc(100vh-3rem-1.75rem)] sm:h-[calc(100vh-3rem-2rem)] lg:h-[calc(100vh-2.5rem)] min-h-[480px] overflow-hidden">
      {/* Header trang phẳng chuẩn Swiss Tech */}
      <div className="shrink-0 flex flex-row items-center justify-between gap-2 sm:gap-4 pb-2.5 border-b border-border/60">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight truncate">
            Thông báo
          </h2>
          {unreadCount > 0 && (
            <span className="text-[11px] font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded-xs bg-[#C6FF33] text-[#7D39EB] shrink-0">
              {unreadCount} mới
            </span>
          )}
        </div>

        {/* Nút thao tác nhanh: luôn cùng 1 hàng, căn trái, ưu tiên icon trên mobile */}
        <div className="flex flex-row items-center justify-start gap-1.5 sm:gap-2 shrink-0 flex-nowrap">
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="icon"
              onClick={markAllAsRead}
              className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 rounded-lg border-border/80 text-muted-foreground hover:text-foreground shrink-0 transition-colors active:scale-95"
              title="Đánh dấu tất cả đã đọc"
              aria-label="Đánh dấu tất cả đã đọc"
            >
              <CheckCheck className="h-4 w-4 text-primary" />
            </Button>
          )}

          <Button
            variant="outline"
            size="icon"
            onClick={clearReadNotifications}
            className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 rounded-lg border-border/80 text-muted-foreground hover:text-destructive shrink-0 transition-colors active:scale-95"
            title="Dọn dẹp các thông báo đã đọc"
            aria-label="Dọn dẹp các thông báo đã đọc"
          >
            <Trash2 className="h-4 w-4" />
          </Button>

          <Button
            size="icon"
            onClick={() => setCreateModalOpen(true)}
            className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] shrink-0 flex items-center justify-center transition-colors cursor-pointer"
            title="Tạo nhắc nhở"
            aria-label="Tạo nhắc nhở"
          >
            <Plus className="h-4.5 w-4.5 stroke-[2.75]" />
          </Button>
        </div>
      </div>

      {/* Bộ 3 công cụ chuẩn LEVRN: Tìm kiếm · Sắp xếp · Bộ lọc */}
      <ListToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Tìm thông báo"
        sortValue={sortBy}
        defaultSortValue="newest"
        onSortChange={(v) => setSortBy(v as any)}
        sortTitle="Sắp xếp thông báo"
        sortOptions={[
          { value: "newest", label: "Mới nhất trước" },
          { value: "oldest", label: "Cũ nhất trước" },
          { value: "unread_first", label: "Chưa đọc lên đầu" },
        ]}
        activeFilterCount={activeTab !== "all" ? 1 : 0}
        onResetFilters={() => setActiveTab("all")}
        filterTitle="Lọc thông báo"
        filterContent={
          <div className="space-y-1">
            {[
              { key: "all", label: `Tất cả (${notifications.length})` },
              { key: "unread", label: `Chưa đọc (${unreadCount})` },
              { key: "alerts", label: "Quá hạn & Sắp đến hạn" },
              { key: "attendance", label: "Cảnh báo chuyên cần" },
              { key: "groups", label: "Kế hoạch nhóm" },
              { key: "system", label: "Nhắc nhở cá nhân" },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key as any)}
                className={cn(
                  "w-full px-2.5 py-2 rounded-md text-xs font-medium text-left transition-colors cursor-pointer",
                  activeTab === item.key
                    ? "bg-primary/12 text-primary font-semibold"
                    : "text-foreground/85 hover:bg-muted"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Danh sách thông báo (cuộn nội bộ) */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
        {isLoading ? (
          <div className="py-16 text-center text-xs text-muted-foreground">
            Đang tải...
          </div>
        ) : sortedNotifications.length > 0 ? (
          <div className="space-y-2.5">
            {sortedNotifications.map((notif) => (
              <NotificationCard
                key={notif.id}
                notification={notif}
                onMarkAsRead={markAsRead}
                onDelete={deleteNotification}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-14 border border-dashed border-border/80 rounded-lg">
            <Inbox className="h-7 w-7 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-xs font-medium text-muted-foreground">
              {searchQuery || activeTab !== "all"
                ? "Không có thông báo phù hợp"
                : "Chưa có thông báo mới"}
            </p>
          </div>
        )}
      </div>

      {/* Modal tạo thông báo mới */}
      <CreateNotificationModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onAddNotification={handleCreateNotification}
      />
    </div>
  );
}
