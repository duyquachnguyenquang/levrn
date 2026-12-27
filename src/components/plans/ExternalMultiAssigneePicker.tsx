"use client";

import React, { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ExternalActivityMember } from "@/lib/types";
import { formatAssigneesCompact } from "@/lib/externalActivityUtils";
import { Users, Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Popover chọn 1 hoặc nhiều thành viên cho Hoạt động ngoài (1 chạm, có sẵn "Cả nhóm" / "Bỏ hết")
 */
export function ExternalMultiAssigneePicker({
  members,
  selectedIds,
  onChange,
  emptyLabel = "Giao việc",
  size = "md",
  fullWidth = false,
  title = "Chọn người phụ trách",
}: {
  members: ExternalActivityMember[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  emptyLabel?: string;
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const compactText = formatAssigneesCompact(selectedIds, members);
  const allSelected = members.length > 0 && selectedIds.length === members.length;

  const toggleMember = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border transition-colors shrink-0 cursor-pointer",
            fullWidth ? "w-full justify-between px-3" : "max-w-[140px]",
            size === "sm"
              ? "h-6 px-1.5 text-[10px]"
              : size === "lg"
              ? "h-10 px-3 text-xs"
              : "h-8 px-2 text-[11px]",
            selectedIds.length > 0
              ? "border-primary/45 bg-primary/10 text-foreground font-medium hover:border-primary"
              : "border-border/80 bg-background text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
          title={
            selectedIds.length > 0
              ? `${title}: ${members
                  .filter((m) => selectedIds.includes(m.id))
                  .map((m) => m.name)
                  .join(", ")}`
              : title
          }
          aria-label={title}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
            <Users
              className={cn(
                "shrink-0",
                size === "sm" ? "h-2.5 w-2.5" : size === "lg" ? "h-3.5 w-3.5" : "h-3 w-3",
                selectedIds.length > 0 ? "text-primary" : "text-muted-foreground"
              )}
            />
            <span className="truncate">{compactText || emptyLabel}</span>
          </span>
          {fullWidth && selectedIds.length > 0 && (
            <span className="text-[10px] font-mono tabular-nums text-muted-foreground shrink-0">
              {selectedIds.length}/{members.length}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-60 p-2 rounded-lg border border-border/80 bg-card shadow-lg space-y-1.5 z-50"
      >
        <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-border/60">
          <span className="text-[11px] font-semibold text-muted-foreground">
            Phân công ({selectedIds.length}/{members.length})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChange(allSelected ? [] : members.map((m) => m.id))}
              className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted hover:bg-primary/15 hover:text-primary text-foreground transition-colors cursor-pointer"
            >
              {allSelected ? "Bỏ hết" : "Cả nhóm"}
            </button>
            {selectedIds.length > 0 && !allSelected && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="px-1.5 py-0.5 rounded text-[10px] font-medium text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer"
              >
                Xóa
              </button>
            )}
          </div>
        </div>

        <div className="max-h-48 overflow-y-auto space-y-0.5">
          {members.map((m) => {
            const checked = selectedIds.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleMember(m.id)}
                className={cn(
                  "w-full px-2 py-1.5 rounded-md text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer text-left",
                  checked
                    ? "bg-primary/12 text-foreground font-semibold"
                    : "hover:bg-muted text-foreground/85"
                )}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="truncate">{m.name}</span>
                  {m.isCurrentUser && (
                    <span className="px-1 py-0.2 rounded-xs bg-[#C6FF33] text-[#7D39EB] text-[9.5px] font-semibold shrink-0">
                      Tôi
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    "h-4 w-4 rounded-xs border flex items-center justify-center shrink-0",
                    checked
                      ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB]"
                      : "border-border/80 bg-background"
                  )}
                >
                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
