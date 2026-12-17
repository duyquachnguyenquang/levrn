"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { FadeRise, EASE_OUT_EXPO } from "@/components/ui/motion";

const PREVIEW_DAYS = [
  { label: "T2", mins: 45, pct: 38, isToday: false },
  { label: "T3", mins: 90, pct: 75, isToday: false },
  { label: "T4", mins: 60, pct: 50, isToday: false },
  { label: "T5", mins: 120, pct: 100, isToday: false },
  { label: "T6", mins: 30, pct: 25, isToday: false },
  { label: "T7", mins: 75, pct: 62, isToday: false },
  { label: "CN", mins: 95, pct: 79, isToday: true },
];

const PREVIEW_SUBJECTS = [
  { code: "CS102", name: "Cấu trúc dữ liệu", color: "#7D39EB", attended: 12, total: 15, pct: 80 },
  { code: "MAT101", name: "Giải tích & Đại số", color: "#3B82F6", attended: 11, total: 15, pct: 73 },
  { code: "ENG201", name: "Tiếng Anh chuyên ngành", color: "#06B6D4", attended: 14, total: 15, pct: 93 },
];

const FEATURES = [
  {
    index: "01",
    title: "Lịch học & Điểm danh",
    desc: "Điều chỉnh đổi lịch, học bù, báo nghỉ ngay trên lịch và đồng bộ Google Calendar",
  },
  {
    index: "02",
    title: "Bảng điểm & GPA hệ 4",
    desc: "Tính điểm thành phần theo trọng số, tách môn điều kiện và theo dõi tín chỉ tích lũy",
  },
  {
    index: "03",
    title: "Kế hoạch & Tập trung",
    desc: "Quản lý nhiệm vụ cá nhân, đồ án nhóm, Pomodoro và bộ câu hỏi trắc nghiệm ôn thi",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#090A0E] text-[#F2F3F7] flex flex-col">
      {/* Top Navigation */}
      <header className="h-14 border-b border-white/[0.08] sticky top-0 z-30 bg-[#090A0E]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <BrandLogo variant="wordmark" asLink href="/" priority className="h-8 px-2 py-1" alt="LEVRN" />

          <div className="flex items-center gap-4">
            <Link
              href="/login?mode=signin"
              className="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
            >
              Đăng nhập
            </Link>
            <Link
              href="/login?mode=signup"
              className="h-8 px-3.5 rounded-md bg-[#7D39EB] hover:bg-[#6826d4] text-white text-xs font-semibold inline-flex items-center transition-colors"
            >
              Bắt đầu
            </Link>
          </div>
        </div>
      </header>

      {/* Main Swiss Tech Split Hero */}
      <main className="flex-1 flex flex-col justify-center">
        <section className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy Block (5/12) */}
            <div className="lg:col-span-5 space-y-6">
              <FadeRise delay={0}>
                <div className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C6FF33]" />
                  <span>LEVRN · HK1 2026-2027</span>
                </div>
              </FadeRise>

              <FadeRise delay={0.04}>
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight leading-[1.1] text-white">
                  Quản lý đại học trên một màn hình
                </h1>
              </FadeRise>

              <FadeRise delay={0.08}>
                <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
                  Lịch học, điểm danh, GPA hệ 4, nhiệm vụ nhóm và phiên tập trung — đồng bộ trực tiếp với Google Calendar và Google Tasks.
                </p>
              </FadeRise>

              <FadeRise delay={0.12}>
                <div className="flex items-center gap-3 pt-1">
                  <Link
                    href="/login?mode=signup"
                    className="h-10 px-5 rounded-md bg-[#7D39EB] hover:bg-[#6826d4] active:scale-[0.97] text-white text-xs font-semibold inline-flex items-center gap-2 transition-[background-color,transform] duration-150"
                  >
                    <span>Bắt đầu sử dụng</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/login?mode=signin"
                    className="h-10 px-4 rounded-md border border-white/[0.12] hover:border-white/[0.24] hover:bg-white/[0.04] active:scale-[0.97] text-zinc-200 text-xs font-medium inline-flex items-center transition-[border-color,background-color,transform] duration-150"
                  >
                    Đăng nhập
                  </Link>
                </div>
              </FadeRise>
            </div>

            {/* Right Real Product Preview (7/12) */}
            <FadeRise delay={0.1} y={10} className="lg:col-span-7">
              <div className="rounded-lg border border-white/[0.1] bg-[#14151B] overflow-hidden">
                {/* Preview Window Bar */}
                <div className="h-9 px-4 border-b border-white/[0.08] flex items-center justify-between text-[11px] font-mono text-zinc-400">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#C6FF33]" />
                    <span className="text-zinc-200 font-medium">Tổng quan</span>
                  </div>
                  <span className="tabular-nums">HK1 2026-2027</span>
                </div>

                <div className="p-4 space-y-4">
                  {/* Hairline KPI Strip */}
                  <div className="rounded-md border border-white/[0.08] bg-[#0F1015] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
                    {[
                      { label: "GPA", val: "3.68", meta: "8.5/10 · 48 TC" },
                      { label: "Chuyên cần", val: "94%", meta: "Đủ buổi" },
                      { label: "Nhiệm vụ", val: "5/8", meta: "Tuần này" },
                      { label: "Tập trung", val: "8h 35m", meta: "+1h 35m hôm nay", accent: true },
                    ].map((k) => (
                      <div key={k.label} className="px-3 py-2.5">
                        <div className="text-[10px] text-zinc-400">{k.label}</div>
                        <div className="mt-1 flex items-baseline justify-between gap-1">
                          <span
                            className={`text-base font-mono font-semibold tabular-nums ${
                              k.accent ? "text-[#7D39EB]" : "text-white"
                            }`}
                          >
                            {k.val}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] font-mono tabular-nums text-zinc-500 truncate">
                          {k.meta}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Asymmetric 7/5 Preview Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    {/* 7-day Focus Chart */}
                    <div className="sm:col-span-7 rounded-md border border-white/[0.08] bg-[#0F1015] p-3.5">
                      <div className="flex items-baseline justify-between pb-2.5 border-b border-white/[0.06]">
                        <span className="text-xs font-medium text-zinc-200">Tập trung 7 ngày</span>
                        <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                          8h 35m · 14 phiên
                        </span>
                      </div>

                      <div className="pt-4 grid grid-cols-7 gap-2 items-end h-[112px]">
                        {PREVIEW_DAYS.map((d, i) => (
                          <div key={d.label} className="flex flex-col items-center justify-end h-full">
                            <div className="w-full max-w-[22px] flex-1 flex items-end">
                              <motion.div
                                initial={{ scaleY: 0 }}
                                animate={{ scaleY: 1 }}
                                transition={{
                                  duration: 0.36,
                                  delay: 0.18 + i * 0.04,
                                  ease: EASE_OUT_EXPO,
                                }}
                                className={`w-full rounded-t-xs ${
                                  d.isToday ? "bg-[#7D39EB]" : "bg-white/15"
                                }`}
                                style={{ height: `${d.pct}%`, transformOrigin: "bottom" }}
                              />
                            </div>
                            <span
                              className={`mt-2 text-[10px] font-mono flex items-center gap-0.5 ${
                                d.isToday ? "text-white font-semibold" : "text-zinc-500"
                              }`}
                            >
                              {d.label}
                              {d.isToday && <span className="h-1 w-1 rounded-full bg-[#C6FF33]" />}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Subject Attendance Progress */}
                    <div className="sm:col-span-5 rounded-md border border-white/[0.08] bg-[#0F1015] p-3.5">
                      <div className="flex items-baseline justify-between pb-2.5 border-b border-white/[0.06]">
                        <span className="text-xs font-medium text-zinc-200">Chuyên cần môn</span>
                        <span className="text-[11px] font-mono tabular-nums text-zinc-400">3</span>
                      </div>

                      <div className="pt-2.5 space-y-2.5">
                        {PREVIEW_SUBJECTS.map((s, i) => (
                          <div key={s.code} className="flex items-center gap-2">
                            <span
                              className="w-12 h-4 inline-flex items-center justify-center rounded-xs font-mono font-bold text-[9px] text-white shrink-0"
                              style={{ backgroundColor: s.color }}
                            >
                              {s.code}
                            </span>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-1 text-[10px]">
                                <span className="text-zinc-200 truncate">{s.name}</span>
                                <span className="font-mono tabular-nums text-zinc-400 shrink-0">
                                  {s.attended}/{s.total}
                                </span>
                              </div>
                              <div className="h-1 w-full rounded-xs bg-white/[0.08] overflow-hidden">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{
                                    duration: 0.38,
                                    delay: 0.24 + i * 0.05,
                                    ease: EASE_OUT_EXPO,
                                  }}
                                  className="h-full bg-[#7D39EB]"
                                  style={{ width: `${s.pct}%`, transformOrigin: "left" }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </FadeRise>
          </div>

          {/* 3-Column Hairline Feature Strip */}
          <FadeRise delay={0.18}>
            <div className="mt-12 sm:mt-16 rounded-lg border border-white/[0.08] bg-[#14151B]/60 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
              {FEATURES.map((f) => (
                <div key={f.index} className="p-5 space-y-1.5">
                  <div className="text-[11px] font-mono tabular-nums text-zinc-500">
                    {f.index}
                  </div>
                  <h2 className="text-sm font-semibold text-white">{f.title}</h2>
                  <p className="text-xs text-zinc-400 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </FadeRise>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.06] py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between text-xs text-zinc-500">
          <span className="font-mono">LEVRN</span>
          <span>Không gian học tập đại học</span>
        </div>
      </footer>
    </div>
  );
}
