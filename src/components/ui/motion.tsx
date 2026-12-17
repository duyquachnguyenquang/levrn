"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, MotionConfig } from "motion/react";
import NumberFlow from "@number-flow/react";
import { cn } from "@/lib/utils";
import { useAppSettings } from "@/hooks/useAppSettings";
import { PageSkeleton } from "@/components/ui/page-skeleton";

/**
 * LEVRN Instrument Motion Tokens (Unslop × Swiss Tech)
 * - 1 đường cong ease-out sắc gọn, không nảy quá đà
 * - Chỉ animate transform & opacity (60fps GPU)
 */
export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export const LAYOUT_SPRING = {
  type: "spring" as const,
  stiffness: 520,
  damping: 38,
  mass: 0.8,
};

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useAppSettings();
  return (
    <MotionConfig
      reducedMotion={settings.reduceMotion ? "always" : "user"}
      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
    >
      {children}
    </MotionConfig>
  );
}

/**
 * Chuyển cảnh kèm Skeleton Loading (~240ms) khi đổi trang trong Dashboard
 * - Tự động bỏ qua skeleton khi người dùng bật Giảm chuyển động (reduceMotion)
 * - Sau khi skeleton kết thúc mới mount trang thật để mọi animation vào trang chạy trọn vẹn
 */
export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const { settings } = useAppSettings();
  const prevPathRef = useRef<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    // Bỏ qua lần mount đầu tiên và khi người dùng bật Giảm chuyển động
    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      return;
    }
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    if (settings.reduceMotion) {
      setIsTransitioning(false);
      return;
    }

    setIsTransitioning(true);
    const timer = window.setTimeout(() => {
      setIsTransitioning(false);
    }, 240);

    return () => window.clearTimeout(timer);
  }, [pathname, settings.reduceMotion]);

  if (isTransitioning) {
    return (
      <div key={`skeleton-${pathname}`} className={className}>
        <PageSkeleton pathname={pathname} />
      </div>
    );
  }

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Khối vào nhẹ 1 lần (single entrance, stagger gọn)
 */
export function FadeRise({
  children,
  delay = 0,
  y = 6,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Hiển thị số liệu cuộn từng chữ số mượt kiểu đồng hồ cơ (@number-flow/react)
 * Tự động fallback rAF tween khi truyền custom formatter (VD: "4h 30m")
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  suffix,
  prefix,
  duration = 380,
  formatter,
  className,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  formatter?: (n: number) => string;
  className?: string;
}) {
  const safeVal = Number.isFinite(value) ? value : 0;

  // Nếu không có custom formatter -> dùng NumberFlow cuộn từng chữ số cực mượt
  if (!formatter) {
    return (
      <NumberFlow
        value={safeVal}
        prefix={prefix}
        suffix={suffix}
        format={
          decimals > 0
            ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
            : { maximumFractionDigits: 0 }
        }
        transformTiming={{ duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}
        spinTiming={{ duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}
        opacityTiming={{ duration: 220, easing: "ease-out" }}
        className={className}
      />
    );
  }

  return (
    <CustomFormattedTween
      value={safeVal}
      duration={duration}
      formatter={formatter}
      className={className}
    />
  );
}

function CustomFormattedTween({
  value,
  duration,
  formatter,
  className,
}: {
  value: number;
  duration: number;
  formatter: (n: number) => string;
  className?: string;
}) {
  const [display, setDisplay] = useState<number>(value);
  const fromRef = useRef<number>(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startVal = Number.isFinite(fromRef.current) ? fromRef.current : 0;
    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      Math.abs(value - startVal) < 0.0001
    ) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }

    const startTime = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startVal + (value - startVal) * eased);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        fromRef.current = value;
        setDisplay(value);
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      fromRef.current = value;
    };
  }, [value, duration]);

  return <span className={className}>{formatter(display)}</span>;
}

/**
 * Checkbox vẽ nét dấu tick SVG mượt mà + phản hồi xúc giác (Swiss Tech)
 */
export function AnimatedCheckbox({
  checked,
  onClick,
  tone = "emerald",
  title,
  ariaLabel,
  className,
}: {
  checked: boolean;
  onClick: () => void;
  tone?: "emerald" | "amber" | "violet";
  title?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const checkedBg =
    tone === "amber"
      ? "bg-amber-500 border-amber-500 text-black"
      : tone === "violet"
      ? "bg-[#7D39EB] border-[#7D39EB] text-white"
      : "bg-emerald-500 border-emerald-500 text-white";

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.88 }}
      title={title}
      aria-label={ariaLabel || title}
      aria-pressed={checked}
      className={cn(
        "h-7 w-7 rounded-md flex items-center justify-center cursor-pointer transition-colors hover:bg-muted shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]",
        className
      )}
    >
      <motion.span
        animate={{ scale: checked ? [1, 1.14, 1] : 1 }}
        transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
        className={cn(
          "h-4 w-4 rounded-xs border flex items-center justify-center transition-colors duration-150",
          checked ? checkedBg : "border-muted-foreground/50 bg-transparent"
        )}
      >
        <svg viewBox="0 0 14 14" className="h-3 w-3 overflow-visible" fill="none">
          <motion.path
            d="M2.5 7.2L5.5 10.2L11.5 3.8"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{
              pathLength: checked ? 1 : 0,
              opacity: checked ? 1 : 0,
            }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          />
        </svg>
      </motion.span>
    </motion.button>
  );
}
