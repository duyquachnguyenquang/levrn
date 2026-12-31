"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { Subject } from "@/lib/types";
import {
  SubjectReviewConfig,
  SubjectReviewContent,
  SubjectReviewProgress,
  SubjectReviewSet,
  createEmptyReviewContent,
  createEmptyReviewProgress,
  createEmptyReviewSet,
} from "@/lib/reviewTypes";
import {
  buildRmaReviewSeedForSubject,
  isRiskManagementSubject,
  RMA_SEED_KEY,
} from "@/data/rmaReviewSeed";

const LOCAL_STORAGE_KEY = "levrn_subject_reviews_v1";
const SEED_SUPPRESS_KEY = "levrn_subject_reviews_suppressed_seeds";
const SYNC_EVENT = "levrn_subject_reviews_updated";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRowToReviewSet(row: any): SubjectReviewSet {
  const emptyContent = createEmptyReviewContent();
  const emptyProgress = createEmptyReviewProgress();
  return {
    id: String(row.id),
    subjectId: String(row.subject_id || row.subjectId || ""),
    subjectCode: String(row.subject_code || row.subjectCode || "MON").toUpperCase(),
    subjectName: String(row.subject_name || row.subjectName || ""),
    seedKey: row.seed_key || row.seedKey || undefined,
    config: {
      subtitle: row.config?.subtitle || "Bộ ôn tập môn học",
      modules: {
        handbook: true,
        mcq: true,
        essay: true,
        practice: true,
        mock: true,
        ...(row.config?.modules || {}),
      },
      weights: {
        mcq: 40,
        essay: 40,
        practice: 20,
        ...(row.config?.weights || {}),
      },
      decisionFramework: row.config?.decisionFramework,
    },
    content: {
      ...emptyContent,
      ...(row.content || {}),
    },
    progress: {
      ...emptyProgress,
      ...(row.progress || {}),
    },
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    updatedAt: row.updated_at || row.updatedAt || new Date().toISOString(),
  };
}

function mapReviewSetToRow(set: SubjectReviewSet) {
  return {
    id: set.id,
    subject_id: set.subjectId,
    subject_code: set.subjectCode.trim().toUpperCase(),
    subject_name: set.subjectName.trim(),
    seed_key: set.seedKey || null,
    config: set.config,
    content: set.content,
    progress: set.progress,
    created_at: set.createdAt,
    updated_at: new Date().toISOString(),
  };
}

function getSuppressedSeeds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SEED_SUPPRESS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function suppressSeed(key: string) {
  if (typeof window === "undefined") return;
  try {
    const list = getSuppressedSeeds();
    if (!list.includes(key)) {
      localStorage.setItem(SEED_SUPPRESS_KEY, JSON.stringify([...list, key]));
    }
  } catch {}
}

export function useSubjectReviews(subjects: Subject[] = []) {
  const instanceIdRef = useRef(`rev-hook-${Math.random().toString(36).slice(2, 8)}`);
  const [reviewSets, setReviewSets] = useState<SubjectReviewSet[]>([]);
  const reviewSetsRef = useRef<SubjectReviewSet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSupabaseActive, setIsSupabaseActive] = useState(false);
  const [schemaNotice, setSchemaNotice] = useState<string | null>(null);
  const seededOnceRef = useRef(false);
  const progressTimersRef = useRef<Record<string, number>>({});

  const persistLocal = useCallback((list: SubjectReviewSet[]) => {
    reviewSetsRef.current = list;
    setReviewSets(list);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
      } catch {
        // Bỏ qua nếu vượt hạn mức localStorage
      }
    }
  }, []);

  const broadcast = useCallback(() => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(SYNC_EVENT, { detail: { sourceId: instanceIdRef.current } })
      );
    }
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setSchemaNotice(null);
    let loaded: SubjectReviewSet[] = [];
    let supaOk = false;

    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("subject_review_sets")
          .select("*")
          .order("updated_at", { ascending: false });

        if (!error && data) {
          supaOk = true;
          loaded = data.map(mapRowToReviewSet);
        } else if (error) {
          if (error.message?.includes("subject_review_sets")) {
            setSchemaNotice(
              "Bảng subject_review_sets chưa được tạo trên Supabase — dữ liệu đang lưu cục bộ trên trình duyệt."
            );
          }
        }
      } catch {
        supaOk = false;
      }
    }

    if (!supaOk && typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            loaded = parsed.map(mapRowToReviewSet);
          }
        }
      } catch {}
    }

    setIsSupabaseActive(supaOk);
    reviewSetsRef.current = loaded;
    setReviewSets(loaded);
    if (supaOk && typeof window !== "undefined") {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(loaded));
      } catch {}
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Đồng bộ giữa các component cùng sử dụng hook
  useEffect(() => {
    const onSync = (ev: Event) => {
      const custom = ev as CustomEvent<{ sourceId?: string }>;
      if (custom.detail?.sourceId === instanceIdRef.current) return;
      loadData();
    };
    window.addEventListener(SYNC_EVENT, onSync);
    return () => window.removeEventListener(SYNC_EVENT, onSync);
  }, [loadData]);

  // Tự động nhận diện môn "Quản trị rủi ro" (RMA) của người dùng và gắn trọn bộ dữ liệu ôn tập RMA lên Supabase
  useEffect(() => {
    if (isLoading || seededOnceRef.current || subjects.length === 0) return;

    const rmaSubject = subjects.find((s) => isRiskManagementSubject(s));
    if (!rmaSubject) return;

    const suppressed = getSuppressedSeeds();
    if (suppressed.includes(RMA_SEED_KEY)) {
      seededOnceRef.current = true;
      return;
    }

    const existing = reviewSets.find(
      (r) => r.subjectId === rmaSubject.id || r.seedKey === RMA_SEED_KEY
    );
    if (existing) {
      seededOnceRef.current = true;
      return;
    }

    seededOnceRef.current = true;
    const seeded = buildRmaReviewSeedForSubject(rmaSubject);
    const next = [seeded, ...reviewSets];
    persistLocal(next);

    if (supabase && isSupabaseActive) {
      supabase
        .from("subject_review_sets")
        .upsert([mapReviewSetToRow(seeded)], { onConflict: "id" })
        .then(({ error }) => {
          if (error) {
            console.error("Supabase auto-seed RMA review error:", error);
          } else {
            broadcast();
          }
        });
    } else {
      broadcast();
    }
  }, [isLoading, subjects, reviewSets, isSupabaseActive, persistLocal, broadcast]);

  const upsertRowToSupabase = useCallback(
    async (set: SubjectReviewSet): Promise<boolean> => {
      if (!supabase || !isSupabaseActive) return false;
      try {
        const { error } = await supabase
          .from("subject_review_sets")
          .upsert([mapReviewSetToRow(set)], { onConflict: "id" });
        if (error) {
          console.error("Supabase upsert subject_review_sets error:", error);
          return false;
        }
        return true;
      } catch {
        return false;
      }
    },
    [isSupabaseActive]
  );

  const createReviewSet = useCallback(
    async (params: {
      subject: Pick<Subject, "id" | "code" | "name">;
      config?: Partial<SubjectReviewConfig>;
      content?: SubjectReviewContent;
      progress?: SubjectReviewProgress;
    }): Promise<{ success: boolean; set?: SubjectReviewSet; error?: string }> => {
      const existing = reviewSets.find((r) => r.subjectId === params.subject.id);
      if (existing) {
        return { success: false, error: "Môn học này đã có bộ ôn tập." };
      }

      const base = createEmptyReviewSet({
        subjectId: params.subject.id,
        subjectCode: params.subject.code,
        subjectName: params.subject.name,
        config: params.config,
      });

      const created: SubjectReviewSet = {
        ...base,
        content: params.content || base.content,
        progress: params.progress || base.progress,
      };

      const next = [created, ...reviewSets];
      persistLocal(next);
      await upsertRowToSupabase(created);
      broadcast();
      return { success: true, set: created };
    },
    [reviewSets, persistLocal, upsertRowToSupabase, broadcast]
  );

  const updateReviewSet = useCallback(
    async (
      id: string,
      updater: (prev: SubjectReviewSet) => SubjectReviewSet,
      options?: { debounceMs?: number }
    ): Promise<{ success: boolean }> => {
      const current = reviewSetsRef.current;
      const exists = current.some((r) => r.id === id);
      if (!exists) return { success: false };

      const now = new Date().toISOString();
      const nextList = current.map((item) =>
        item.id === id ? { ...updater(item), updatedAt: now } : item
      );
      persistLocal(nextList);

      const debounceMs = options?.debounceMs ?? 0;
      if (debounceMs > 0 && typeof window !== "undefined") {
        if (progressTimersRef.current[id]) {
          window.clearTimeout(progressTimersRef.current[id]);
        }
        progressTimersRef.current[id] = window.setTimeout(async () => {
          const latest = reviewSetsRef.current.find((r) => r.id === id);
          if (latest) {
            await upsertRowToSupabase(latest);
          }
        }, debounceMs);
      } else {
        const latest = nextList.find((r) => r.id === id);
        if (latest) {
          await upsertRowToSupabase(latest);
          broadcast();
        }
      }

      return { success: true };
    },
    [persistLocal, upsertRowToSupabase, broadcast]
  );

  const updateProgress = useCallback(
    (id: string, updater: (prev: SubjectReviewProgress) => SubjectReviewProgress) => {
      return updateReviewSet(
        id,
        (set) => ({
          ...set,
          progress: {
            ...updater(set.progress),
            updatedAt: new Date().toISOString(),
          },
        }),
        { debounceMs: 700 }
      );
    },
    [updateReviewSet]
  );

  const updateContent = useCallback(
    (id: string, updater: (prev: SubjectReviewContent) => SubjectReviewContent) => {
      return updateReviewSet(id, (set) => ({
        ...set,
        content: updater(set.content),
      }));
    },
    [updateReviewSet]
  );

  const updateConfig = useCallback(
    (id: string, nextConfig: SubjectReviewConfig) => {
      return updateReviewSet(id, (set) => ({
        ...set,
        config: nextConfig,
      }));
    },
    [updateReviewSet]
  );

  const deleteReviewSet = useCallback(
    async (id: string): Promise<{ success: boolean }> => {
      const target = reviewSets.find((r) => r.id === id);
      if (target?.seedKey) {
        suppressSeed(target.seedKey);
      }
      const next = reviewSets.filter((r) => r.id !== id);
      persistLocal(next);

      if (supabase && isSupabaseActive) {
        try {
          await supabase.from("subject_review_sets").delete().eq("id", id);
        } catch {}
      }
      broadcast();
      return { success: true };
    },
    [reviewSets, isSupabaseActive, persistLocal, broadcast]
  );

  const restoreRmaSeedForSubject = useCallback(
    async (subject: Pick<Subject, "id" | "code" | "name">): Promise<{ success: boolean; set: SubjectReviewSet }> => {
      const seeded = buildRmaReviewSeedForSubject(subject);
      const existing = reviewSets.find((r) => r.subjectId === subject.id);
      const finalSet: SubjectReviewSet = existing
        ? { ...seeded, id: existing.id, progress: existing.progress }
        : seeded;

      const next = existing
        ? reviewSets.map((r) => (r.id === existing.id ? finalSet : r))
        : [finalSet, ...reviewSets];

      persistLocal(next);
      await upsertRowToSupabase(finalSet);
      broadcast();
      return { success: true, set: finalSet };
    },
    [reviewSets, persistLocal, upsertRowToSupabase, broadcast]
  );

  return {
    reviewSets,
    isLoading,
    isSupabaseActive,
    schemaNotice,
    refreshReviews: loadData,
    createReviewSet,
    updateReviewSet,
    updateProgress,
    updateContent,
    updateConfig,
    deleteReviewSet,
    restoreRmaSeedForSubject,
  };
}
