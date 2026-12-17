"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/ui/motion";
import { cn } from "@/lib/utils";

export type KpiTone = "default" | "accent" | "warn" | "danger" | "success";

export interface KpiStripItem {
  label: string;
  value: React.ReactNode;
  meta?: React.ReactNode;
  href?: string;
  valueTone?: KpiTone;
  metaTone?: KpiTone;
}

interface KpiStripProps {
  items: KpiStripItem[];
  className?: string;
}

const TONE_CLASS: Record<KpiTone, string> = {
  default: "text-foreground",
  accent: "text-[#7D39EB]",
  warn: "text-amber-600 dark:text-amber-400 font-medium",
  danger: "text-rose-600 dark:text-rose-400 font-medium",
  success: "text-emerald-600 dark:text-emerald-400 font-medium",
};

const META_TONE_CLASS: Record<KpiTone, string> = {
  default: "text-muted-foreground",
  accent: "text-[#7D39EB] font-medium",
  warn: "text-amber-600 dark:text-amber-400 font-medium",
  danger: "text-rose-600 dark:text-rose-400 font-medium",
  success: "text-emerald-600 dark:text-emerald-400 font-medium",
};

/**
 * Thanh chỉ số liền mạch chuẩn LEVRN Swiss Tech × Unslop
 * - 1 khung phẳng duy nhất chia ô bằng hairline (divide-x / divide-y)
 * - Không icon màu nền, không sparkline trang trí, toàn bộ số dùng tabular-nums
 */
export function KpiStrip({ items, className }: KpiStripProps) {
  const colsClass =
    items.length === 3
      ? "grid-cols-1 sm:grid-cols-3 sm:divide-y-0 sm:divide-x"
      : "grid-cols-2 lg:grid-cols-4 lg:divide-y-0 lg:divide-x";

  return (
    <div
      className={cn(
        "rounded-lg border border-border/80 bg-card overflow-hidden",
        className
      )}
    >
      <div className={cn("grid divide-y divide-border/60", colsClass)}>
        {items.map((item, idx) => {
          const inner = (
            <>
              <div className="text-[11px] font-medium text-muted-foreground leading-none truncate">
                {item.label}
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 min-w-0">
                <span
                  className={cn(
                    "text-xl sm:text-2xl font-semibold tracking-tight font-mono tabular-nums leading-none truncate",
                    TONE_CLASS[item.valueTone || "default"]
                  )}
                >
                  {item.value}
                </span>
                {item.meta !== undefined && item.meta !== null && (
                  <span
                    className={cn(
                      "text-[11px] font-mono tabular-nums truncate shrink-0",
                      META_TONE_CLASS[item.metaTone || "default"]
                    )}
                  >
                    {item.meta}
                  </span>
                )}
              </div>
            </>
          );

          const cellBorderClass =
            items.length !== 3 && idx % 2 === 0
              ? "border-r lg:border-r-0 border-border/60"
              : "";

          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.035, ease: EASE_OUT_EXPO }}
              className={cellBorderClass}
            >
              {item.href ? (
                <Link
                  href={item.href}
                  className="group block px-3.5 py-2.5 sm:px-4 sm:py-3 transition-colors duration-150 hover:bg-muted/35 active:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7D39EB]"
                >
                  {inner}
                </Link>
              ) : (
                <div className="px-3.5 py-2.5 sm:px-4 sm:py-3">{inner}</div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
