"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, MotionConfig } from "motion/react";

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
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
    >
      {children}
    </MotionConfig>
  );
}

/**
 * Chuyển cảnh nhẹ nhàng khi đổi trang trong Dashboard (6px rise + fade, 200ms)
 */
export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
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
 * Tween số mượt (tabular-nums) khi dữ liệu thay đổi hoặc tải lên lần đầu
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  duration = 380,
  formatter,
  className,
}: {
  value: number;
  decimals?: number;
  duration?: number;
  formatter?: (n: number) => string;
  className?: string;
}) {
  const [display, setDisplay] = useState<number>(value);
  const fromRef = useRef<number>(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const target = Number.isFinite(value) ? value : 0;
    const startVal = Number.isFinite(fromRef.current) ? fromRef.current : 0;

    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      Math.abs(target - startVal) < 0.0001
    ) {
      fromRef.current = target;
      setDisplay(target);
      return;
    }

    const startTime = performance.now();
    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (target - startVal) * eased;
      setDisplay(current);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        fromRef.current = target;
        setDisplay(target);
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      fromRef.current = target;
    };
  }, [value, duration]);

  const text = formatter
    ? formatter(display)
    : decimals > 0
    ? display.toFixed(decimals)
    : String(Math.round(display));

  return <span className={className}>{text}</span>;
}
