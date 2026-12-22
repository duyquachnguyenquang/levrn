"use client";

import { useState, useEffect, useCallback } from "react";
import { getLocalDateKey } from "@/lib/checkinUtils";

const STORAGE_KEY = "levrn_daily_usage_seconds_v1";
const USAGE_EVENT = "levrn_daily_usage_updated";
const IDLE_THRESHOLD_MS = 2 * 60 * 1000; // Tạm dừng đếm nếu không tương tác quá 2 phút

export type DailyUsageMap = Record<string, number>; // YYYY-MM-DD -> tổng số giây sử dụng

function readUsageMap(): DailyUsageMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return parsed as DailyUsageMap;
    }
  } catch {}
  return {};
}

function writeUsageMap(map: DailyUsageMap) {
  if (typeof window === "undefined") return;
  try {
    // Giữ tối đa 730 ngày (~2 năm) để hỗ trợ Calendar Heatmap dài hạn
    const keys = Object.keys(map).sort();
    const trimmed: DailyUsageMap = {};
    keys.slice(-730).forEach((k) => {
      trimmed[k] = map[k];
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new Event(USAGE_EVENT));
  } catch {}
}

/**
 * Component chạy ngầm trong DashboardLayout để tự động đếm thời gian sử dụng ứng dụng hằng ngày.
 * Chỉ đếm khi tab đang mở (visible) và người dùng có hoạt động trong 2 phút gần nhất.
 */
export function UsageTimeTracker() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    let lastActivityAt = Date.now();
    let pendingSeconds = 0;

    const markActive = () => {
      lastActivityAt = Date.now();
    };

    const flush = () => {
      if (pendingSeconds <= 0) return;
      const todayKey = getLocalDateKey(new Date());
      const current = readUsageMap();
      current[todayKey] = (current[todayKey] || 0) + pendingSeconds;
      pendingSeconds = 0;
      writeUsageMap(current);
    };

    const tick = setInterval(() => {
      const isVisible = document.visibilityState === "visible";
      const isRecentlyActive = Date.now() - lastActivityAt < IDLE_THRESHOLD_MS;
      if (isVisible && isRecentlyActive) {
        pendingSeconds += 5;
        // Lưu & cập nhật UI mỗi 15 giây
        if (pendingSeconds >= 15) {
          flush();
        }
      }
    }, 5000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flush();
      } else {
        markActive();
      }
    };

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "scroll",
      "touchstart",
    ];
    events.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", flush);

    return () => {
      flush();
      clearInterval(tick);
      events.forEach((ev) => window.removeEventListener(ev, markActive));
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", flush);
    };
  }, []);

  return null;
}

/**
 * Hook đọc dữ liệu thời gian sử dụng ứng dụng theo từng ngày (YYYY-MM-DD -> số phút)
 */
export function useDailyUsageTime() {
  const [usageByDate, setUsageByDate] = useState<DailyUsageMap>({});

  const refresh = useCallback(() => {
    setUsageByDate(readUsageMap());
  }, []);

  useEffect(() => {
    refresh();
    if (typeof window === "undefined") return;
    window.addEventListener(USAGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(USAGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  return { usageByDate, refresh };
}
