import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Hàm tiện ích kết hợp classnames và giải quyết xung đột Tailwind CSS
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Tách ngày (YYYY-MM-DD) và giờ (HH:mm) theo giờ địa phương từ cả chuỗi local ("YYYY-MM-DDTHH:mm")
 * lẫn chuỗi UTC ISO cũ ("YYYY-MM-DDTHH:mm:ss.sssZ"), tránh lỗi lệch -7h (23:59 -> 16:59).
 */
export function parseDeadlineParts(val?: string): {
  dateStr?: string;
  timeStr?: string;
  isAllDay: boolean;
} {
  if (!val) return { isAllDay: false };
  const trimmed = val.trim();
  if (!trimmed) return { isAllDay: false };

  // Chỉ có ngày YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return { dateStr: trimmed, timeStr: undefined, isAllDay: true };
  }

  // Chuỗi có kèm múi giờ (Z hoặc +07:00 / -05:00) -> parse theo local Date
  if (/(Z|[+-]\d{2}:\d{2})$/i.test(trimmed)) {
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      const isAllDay = hh === "23" && mm === "59";
      return {
        dateStr: `${y}-${m}-${day}`,
        timeStr: isAllDay ? undefined : `${hh}:${mm}`,
        isAllDay,
      };
    }
  }

  // Chuỗi local YYYY-MM-DDTHH:mm(:ss)
  if (trimmed.includes("T")) {
    const [datePart, rawTime] = trimmed.split("T");
    const timePart = (rawTime || "").slice(0, 5);
    const isAllDay = !timePart || timePart === "23:59";
    return {
      dateStr: datePart,
      timeStr: isAllDay ? undefined : timePart,
      isAllDay,
    };
  }

  return { dateStr: trimmed.slice(0, 10), isAllDay: true };
}

/**
 * Định dạng deadline hiển thị kiểu Việt Nam: "DD/MM/YYYY" (nếu Cả ngày / 23:59) hoặc "DD/MM/YYYY · HH:mm"
 */
export function formatDeadlineVi(val?: string): string {
  if (!val) return "--";
  const { dateStr, timeStr } = parseDeadlineParts(val);
  if (!dateStr) return val;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return val;
  return `${parts[2]}/${parts[1]}/${parts[0]}${timeStr ? ` · ${timeStr}` : ""}`;
}
