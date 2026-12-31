"use client";

import React from "react";
import {
  ReviewDecisionFramework,
  resolveMatrixZone,
} from "@/lib/reviewTypes";
import { cn } from "@/lib/utils";

interface ReviewMatrix2DProps {
  framework: ReviewDecisionFramework;
  selectedY: number;
  selectedX: number;
  expectedY?: number;
  expectedX?: number;
  showExpected?: boolean;
  disabled?: boolean;
  onSelect: (y: number, x: number) => void;
}

/**
 * Ma trận chấm điểm tương tác đa môn (VD: Ma trận rủi ro 5×5 P×I của RMA)
 * Responsive mobile-first: vừa khít màn hình 390px với vùng chạm tối thiểu 40px.
 */
export function ReviewMatrix2D({
  framework,
  selectedY,
  selectedX,
  expectedY,
  expectedX,
  showExpected = false,
  disabled = false,
  onSelect,
}: ReviewMatrix2DProps) {
  const matrix = framework.matrix;
  if (!matrix || !matrix.enabled) return null;

  const yCount = matrix.yLevels.length;
  const xCount = matrix.xLevels.length;
  const yRowsDesc = Array.from({ length: yCount }, (_, i) => yCount - i); // 5 -> 1
  const xColsAsc = Array.from({ length: xCount }, (_, i) => i + 1); // 1 -> 5

  const selectedScore = selectedY > 0 && selectedX > 0 ? selectedY * selectedX : 0;
  const selectedZone = selectedScore > 0 ? resolveMatrixZone(framework, selectedScore) : null;

  const zoneCellClass = (tone: string, isSelected: boolean) => {
    if (isSelected) {
      return "bg-[#7D39EB] text-white border-[#7D39EB] ring-2 ring-[#C6FF33]";
    }
    if (tone === "low") {
      return "bg-emerald-500/12 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20";
    }
    if (tone === "medium") {
      return "bg-amber-500/14 border-amber-500/35 text-amber-800 dark:text-amber-300 hover:bg-amber-500/22";
    }
    if (tone === "high") {
      return "bg-orange-500/16 border-orange-500/40 text-orange-800 dark:text-orange-300 hover:bg-orange-500/25";
    }
    return "bg-rose-500/16 border-rose-500/40 text-rose-800 dark:text-rose-300 hover:bg-rose-500/25";
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium text-muted-foreground">
          {matrix.yAxisLabel} × {matrix.xAxisLabel}
        </span>
        {selectedZone && (
          <span className="font-mono tabular-nums text-xs text-foreground">
            Đã chọn ({selectedY}×{selectedX} = <strong>{selectedScore}</strong>) ·{" "}
            <span className="font-semibold">{selectedZone.label}</span>
          </span>
        )}
      </div>

      <div className="w-full">
        <div
          className="grid gap-1 sm:gap-1.5 items-center"
          style={{
            gridTemplateColumns: `28px repeat(${xCount}, minmax(0, 1fr))`,
          }}
        >
          <div className="text-[10px] font-mono text-muted-foreground text-center">P\I</div>
          {xColsAsc.map((x) => (
            <div
              key={x}
              className="text-[11px] font-mono text-muted-foreground text-center pb-0.5 truncate"
              title={matrix.xLevels[x - 1]}
            >
              I{x}
            </div>
          ))}

          {yRowsDesc.map((y) => (
            <React.Fragment key={y}>
              <div
                className="text-[11px] font-mono text-muted-foreground text-center"
                title={matrix.yLevels[y - 1]}
              >
                P{y}
              </div>
              {xColsAsc.map((x) => {
                const score = y * x;
                const zone = resolveMatrixZone(framework, score);
                const isSelected = selectedY === y && selectedX === x;
                const isExpected = showExpected && expectedY === y && expectedX === x;

                return (
                  <button
                    key={`${y}-${x}`}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelect(y, x)}
                    className={cn(
                      "min-h-[40px] sm:min-h-[42px] rounded-md border font-mono tabular-nums text-xs font-semibold transition-colors cursor-pointer relative flex items-center justify-center disabled:cursor-default",
                      zoneCellClass(zone?.tone || "low", isSelected),
                      isExpected && !isSelected && "ring-2 ring-emerald-500 border-emerald-500"
                    )}
                    title={`${matrix.yLevels[y - 1]} × ${matrix.xLevels[x - 1]} = ${score}`}
                  >
                    <span>{score}</span>
                    {isExpected && (
                      <span
                        className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {selectedZone?.hint && (
        <p className="text-[11px] text-muted-foreground">{selectedZone.hint}</p>
      )}
    </div>
  );
}
