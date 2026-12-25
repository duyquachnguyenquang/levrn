"use client";

import React from "react";
import {
  Subject,
  StudyPlanClassification,
  StudyPriority,
  STUDY_CLASSIFICATIONS,
  STUDY_PRIORITIES,
} from "@/lib/types";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { BookOpen, Layers, Clock, Flag, Compass } from "lucide-react";

export type PlanSortKey = "deadline_asc" | "deadline_desc" | "priority_desc" | "name_asc";
export type PlanSourceFilter = "ALL" | "personal" | "group" | "external";

interface PlanToolbarProps {
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  sortBy?: PlanSortKey;
  onSortByChange?: (val: PlanSortKey) => void;
  selectedSource?: PlanSourceFilter;
  onSelectSource?: (src: PlanSourceFilter) => void;
  selectedSubjectId: string;
  onSelectSubjectId: (id: string) => void;
  selectedClassification: string;
  onSelectClassification: (cls: string) => void;
  selectedTimeFilter: string;
  onSelectTimeFilter: (time: string) => void;
  selectedPriority: string;
  onSelectPriority: (p: string) => void;
  onResetFilters: () => void;
  subjects: Subject[];
}

export function PlanToolbar({
  searchQuery,
  onSearchQueryChange,
  sortBy = "deadline_asc",
  onSortByChange,
  selectedSource = "ALL",
  onSelectSource,
  selectedSubjectId,
  onSelectSubjectId,
  selectedClassification,
  onSelectClassification,
  selectedTimeFilter,
  onSelectTimeFilter,
  selectedPriority,
  onSelectPriority,
  onResetFilters,
  subjects,
}: PlanToolbarProps) {
  const activeFilterCount =
    (selectedSource !== "ALL" ? 1 : 0) +
    (selectedSubjectId !== "ALL" ? 1 : 0) +
    (selectedClassification !== "ALL" ? 1 : 0) +
    (selectedTimeFilter !== "ALL" ? 1 : 0) +
    (selectedPriority !== "ALL" ? 1 : 0);

  return (
    <ListToolbar
      searchQuery={searchQuery}
      onSearchChange={onSearchQueryChange}
      searchPlaceholder="Tìm nhiệm vụ"
      sortValue={sortBy}
      defaultSortValue="deadline_asc"
      onSortChange={(v) => onSortByChange?.(v as PlanSortKey)}
      sortTitle="Sắp xếp nhiệm vụ"
      sortOptions={[
        { value: "deadline_asc", label: "Hạn chót gần nhất" },
        { value: "deadline_desc", label: "Hạn chót xa nhất" },
        { value: "priority_desc", label: "Ưu tiên cao nhất" },
        { value: "name_asc", label: "Tên nhiệm vụ (A → Z)" },
      ]}
      activeFilterCount={activeFilterCount}
      onResetFilters={onResetFilters}
      filterTitle="Bộ lọc nhiệm vụ"
      filterContent={
        <div className="space-y-3 text-xs">
          {onSelectSource && (
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Nguồn nhiệm vụ</span>
              </label>
              <select
                value={selectedSource}
                onChange={(e) => onSelectSource(e.target.value as PlanSourceFilter)}
                className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
              >
                <option value="ALL">Tất cả nguồn</option>
                <option value="personal">Cá nhân</option>
                <option value="group">Nhóm</option>
                <option value="external">Hoạt động ngoài</option>
              </select>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Môn học</span>
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => onSelectSubjectId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
            >
              <option value="ALL">Tất cả môn học ({subjects.length})</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} - {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Phân loại</span>
            </label>
            <select
              value={selectedClassification}
              onChange={(e) => onSelectClassification(e.target.value)}
              className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
            >
              <option value="ALL">Tất cả phân loại</option>
              {(Object.keys(STUDY_CLASSIFICATIONS) as StudyPlanClassification[]).map((k) => (
                <option key={k} value={k}>
                  {STUDY_CLASSIFICATIONS[k].label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Thời gian</span>
            </label>
            <select
              value={selectedTimeFilter}
              onChange={(e) => onSelectTimeFilter(e.target.value)}
              className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
            >
              <option value="ALL">Tất cả thời gian</option>
              <option value="today">Hôm nay</option>
              <option value="tomorrow">Ngày mai</option>
              <option value="week">Tuần này</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Độ ưu tiên</span>
            </label>
            <select
              value={selectedPriority}
              onChange={(e) => onSelectPriority(e.target.value)}
              className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
            >
              <option value="ALL">Tất cả mức ưu tiên</option>
              {(Object.keys(STUDY_PRIORITIES) as StudyPriority[]).map((p) => (
                <option key={p} value={p}>
                  {STUDY_PRIORITIES[p].label}
                </option>
              ))}
            </select>
          </div>
        </div>
      }
    />
  );
}
