"use client";

import React, { useState } from "react";
import { Search, ArrowUpDown, Filter, X, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface ListToolbarSortOption {
  value: string;
  label: string;
}

export interface ListToolbarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  // Sắp xếp (icon-only ArrowUpDown + Popover)
  sortOptions: ListToolbarSortOption[];
  sortValue: string;
  defaultSortValue?: string;
  onSortChange: (val: string) => void;
  sortTitle?: string;
  // Bộ lọc (icon-only Filter + Popover)
  filterContent: React.ReactNode;
  activeFilterCount?: number;
  onResetFilters?: () => void;
  filterTitle?: string;
  filterPopoverClassName?: string;
  className?: string;
}

/**
 * Bộ 3 công cụ chuẩn LEVRN: Tìm kiếm (flex-1) · Sắp xếp (icon) · Bộ lọc (icon)
 * - Không có box xám bao quanh
 * - Trải dài 100% chiều ngang ngay bên dưới KpiStrip
 */
export function ListToolbar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Tìm kiếm",
  sortOptions,
  sortValue,
  defaultSortValue,
  onSortChange,
  sortTitle = "Sắp xếp",
  filterContent,
  activeFilterCount = 0,
  onResetFilters,
  filterTitle = "Bộ lọc",
  filterPopoverClassName,
  className,
}: ListToolbarProps) {
  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  const isSortActive =
    defaultSortValue !== undefined
      ? sortValue !== defaultSortValue
      : sortOptions.length > 0 && sortValue !== sortOptions[0].value;
  const isFilterActive = activeFilterCount > 0;

  return (
    <div className={cn("w-full shrink-0 flex flex-row items-center gap-2", className)}>
      {/* 1. Thanh tìm kiếm trải dài toàn bộ khoảng trống còn lại */}
      <div className="relative flex-1 min-w-0">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full min-h-[40px] h-10 sm:h-9 pl-8 pr-8 text-xs bg-card rounded-md border-border/80 focus-visible:ring-[#7D39EB] focus-visible:border-[#7D39EB] transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
            title="Xóa tìm kiếm"
            aria-label="Xóa tìm kiếm"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 2. Nút Sắp xếp (Icon-only ArrowUpDown) */}
      <Popover open={sortOpen} onOpenChange={setSortOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className={cn(
              "min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-9 sm:w-9 rounded-md border bg-card shrink-0 cursor-pointer transition-colors",
              isSortActive
                ? "border-[#7D39EB] text-[#7D39EB] bg-[#7D39EB]/10"
                : "border-border/80 text-muted-foreground hover:text-foreground hover:border-border"
            )}
            title={sortTitle}
            aria-label={sortTitle}
          >
            <ArrowUpDown className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-56 p-2 rounded-lg border border-border/80 bg-card text-foreground shadow-sm space-y-1 z-50"
        >
          <div className="px-2 py-1 text-[11px] font-medium text-muted-foreground border-b border-border/60 mb-1">
            {sortTitle}
          </div>
          {sortOptions.map((opt) => {
            const selected = sortValue === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onSortChange(opt.value);
                  setSortOpen(false);
                }}
                className={cn(
                  "w-full px-2.5 py-2 rounded-md text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors text-left",
                  selected
                    ? "bg-[#7D39EB]/15 text-[#7D39EB] font-semibold"
                    : "text-foreground/85 hover:bg-muted"
                )}
              >
                <span className="truncate">{opt.label}</span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </PopoverContent>
      </Popover>

      {/* 3. Nút Bộ lọc (Icon-only Filter) */}
      <Popover open={filterOpen} onOpenChange={setFilterOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className={cn(
              "relative min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-9 sm:w-9 rounded-md border bg-card shrink-0 cursor-pointer transition-colors",
              isFilterActive
                ? "border-[#7D39EB] text-[#7D39EB] bg-[#7D39EB]/10"
                : "border-border/80 text-muted-foreground hover:text-foreground hover:border-border"
            )}
            title={filterTitle}
            aria-label={filterTitle}
          >
            <Filter className="h-4 w-4" />
            {isFilterActive && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-xs bg-[#7D39EB] text-white text-[10px] font-mono tabular-nums font-semibold flex items-center justify-center pointer-events-none">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className={cn(
            "w-72 p-3.5 rounded-lg border border-border/80 bg-card text-foreground shadow-sm space-y-3 z-50",
            filterPopoverClassName
          )}
        >
          <div className="flex items-center justify-between pb-2 border-b border-border/60">
            <span className="text-xs font-semibold text-foreground">{filterTitle}</span>
            {isFilterActive && onResetFilters && (
              <button
                type="button"
                onClick={() => {
                  onResetFilters();
                }}
                className="text-[11px] text-muted-foreground hover:text-rose-600 transition-colors font-medium cursor-pointer"
              >
                Đặt lại
              </button>
            )}
          </div>
          {filterContent}
        </PopoverContent>
      </Popover>
    </div>
  );
}
