"use client";

import confetti from "canvas-confetti";
import { readAppSettings } from "@/hooks/useAppSettings";

const LEVRN_CONFETTI_COLORS = ["#7D39EB", "#C6FF33", "#FFFFFF", "#A78BFA"];

/**
 * Hiệu ứng pháo giấy tinh tế chuẩn màu LEVRN cho các cột mốc thật
 * (Điểm danh đủ ca trong ngày, Hoàn thành phiên Pomodoro, Hoàn thành 100% hoạt động)
 */
export function celebrateMilestone() {
  if (typeof window === "undefined") return;
  const settings = readAppSettings();
  if (!settings.enableConfetti || settings.reduceMotion) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  confetti({
    particleCount: 52,
    spread: 64,
    startVelocity: 28,
    ticks: 140,
    gravity: 1.05,
    scalar: 0.85,
    origin: { y: 0.72 },
    colors: LEVRN_CONFETTI_COLORS,
    disableForReducedMotion: true,
  });
}
