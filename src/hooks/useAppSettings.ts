"use client";

import { useState, useEffect, useCallback } from "react";
import { CURRENT_SEMESTER } from "@/lib/semesterUtils";

export interface AppSettings {
  currentSemester: string;
  targetGpa: number;
  maxAbsencePercent: number;
  enableConfetti: boolean;
  reduceMotion: boolean;
}

const STORAGE_KEY = "levrn_app_settings_v1";
const SETTINGS_EVENT = "levrn_app_settings_updated";

export const DEFAULT_APP_SETTINGS: AppSettings = {
  currentSemester: CURRENT_SEMESTER,
  targetGpa: 3.6,
  maxAbsencePercent: 20,
  enableConfetti: true,
  reduceMotion: false,
};

export function readAppSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_APP_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_APP_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export function writeAppSettings(next: AppSettings) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  } catch {}
}

export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);

  useEffect(() => {
    const sync = () => setSettings(readAppSettings());
    sync();
    window.addEventListener(SETTINGS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    const next = { ...readAppSettings(), ...patch };
    writeAppSettings(next);
    setSettings(next);
  }, []);

  const resetSettings = useCallback(() => {
    writeAppSettings(DEFAULT_APP_SETTINGS);
    setSettings(DEFAULT_APP_SETTINGS);
  }, []);

  return { settings, updateSettings, resetSettings };
}
