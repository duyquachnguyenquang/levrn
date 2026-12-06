"use client";

import React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useAuth } from "@/contexts/AuthContext";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckSquare,
  GraduationCap,
  Timer,
  Users,
  Sun,
  Moon,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Clock,
  TrendingUp,
} from "lucide-react";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Môn học & Lịch học",
    detail: "Quản lý học kỳ, lịch học theo tuần, liên kết LMS, Google Drive và bản đồ phòng học.",
    accent: "text-[#7D39EB] bg-[#7D39EB]/10 border-[#7D39EB]/25",
  },
  {
    icon: CalendarClock,
    title: "Kế hoạch & Timeblock",
    detail: "Tổ chức bài tập dạng danh sách, Kanban và phân bổ khung giờ tự học trực quan.",
    accent: "text-emerald-600 dark:text-[#C6FF33] bg-emerald-500/10 dark:bg-[#C6FF33]/10 border-emerald-500/25 dark:border-[#C6FF33]/30",
  },
  {
    icon: CheckSquare,
    title: "Điểm danh chuyên cần",
    detail: "Check-in nhanh từng buổi học, tự động tính tỷ lệ chuyên cần và cảnh báo giới hạn vắng.",
    accent: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/25",
  },
  {
    icon: GraduationCap,
    title: "Bảng điểm & GPA 4.0",
    detail: "Tính điểm theo trọng số thành phần, theo dõi GPA từng học kỳ và tích lũy toàn khóa.",
    accent: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25",
  },
  {
    icon: Timer,
    title: "Pomodoro & Ôn tập",
    detail: "Đồng hồ tập trung theo môn, tạo bộ Flashcard và câu hỏi trắc nghiệm kiểm tra nhanh.",
    accent: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25",
  },
  {
    icon: Users,
    title: "Đồ án & Làm việc nhóm",
    detail: "Theo dõi tiến độ thành viên, deadline nộp bài, liên kết tài liệu và trọng số điểm nhóm.",
    accent: "text-[#7D39EB] bg-[#7D39EB]/10 border-[#7D39EB]/25",
  },
];

export function LandingPage() {
  const { user, isLoading } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <div className="min-h-screen bg-[#F4F5F9] dark:bg-[#0D0E12] text-foreground flex flex-col">
      {/* ================= TOP NAVBAR ================= */}
      <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <Link href="/" className="shrink-0 focus:outline-none">
            <BrandLogo variant="wordmark" className="h-7 sm:h-8" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">
              Tính năng
            </a>
            <a href="#workspace" className="hover:text-foreground transition-colors">
              Không gian học
            </a>
            <a href="#security" className="hover:text-foreground transition-colors">
              Bảo mật
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0 flex-nowrap">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              title="Đổi giao diện Sáng / Tối"
              aria-label="Đổi giao diện Sáng / Tối"
              className="h-10 w-10 sm:h-9 sm:w-9 rounded-md border-border/80 shrink-0"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>

            {!isLoading && user ? (
              <Button
                asChild
                className="h-10 sm:h-9 px-4 rounded-md bg-[#7D39EB] hover:bg-[#6B28D9] text-white font-bold text-xs shadow-sm"
              >
                <Link href="/dashboard" className="flex items-center gap-1.5">
                  <span>Vào Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            ) : (
              <>
                <Button
                  asChild
                  variant="outline"
                  className="h-10 sm:h-9 px-3.5 rounded-md border-border/80 font-bold text-xs"
                >
                  <Link href="/login?mode=signin">Đăng nhập</Link>
                </Button>
                <Button
                  asChild
                  className="h-10 sm:h-9 px-3.5 sm:px-4 rounded-md bg-[#7D39EB] hover:bg-[#6B28D9] text-white font-bold text-xs shadow-sm"
                >
                  <Link href="/login?mode=signup">Đăng ký</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ================= HERO SECTION ================= */}
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border/70">
          {/* Nền lưới công nghệ nhẹ */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.04] dark:opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* CỘT TRÁI: HEADLINE & CTA */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#7D39EB]/30 bg-[#7D39EB]/10 text-[#7D39EB] dark:text-[#C6FF33] dark:border-[#C6FF33]/30 dark:bg-[#C6FF33]/10 text-[11px] font-black uppercase tracking-wider">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>LEVRN Study OS · Dành cho sinh viên</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-black tracking-tight leading-[1.06] text-foreground">
                  Quản lý đại học
                  <span className="block text-[#7D39EB]">trên một màn hình.</span>
                </h1>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {user ? (
                    <Button
                      asChild
                      className="h-11 px-6 rounded-md bg-[#7D39EB] hover:bg-[#6B28D9] text-white font-bold text-sm shadow-md"
                    >
                      <Link href="/dashboard" className="flex items-center gap-2">
                        <span>Mở không gian học tập</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  ) : (
                    <>
                      <Button
                        asChild
                        className="h-11 px-6 rounded-md bg-[#7D39EB] hover:bg-[#6B28D9] text-white font-bold text-sm shadow-md"
                      >
                        <Link href="/login?mode=signup" className="flex items-center gap-2">
                          <span>Bắt đầu miễn phí</span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        className="h-11 px-6 rounded-md border-border/80 bg-card hover:bg-muted font-bold text-sm"
                      >
                        <Link href="/login?mode=signin">Đăng nhập tài khoản</Link>
                      </Button>
                    </>
                  )}
                </div>

                {/* 3 thông số cốt lõi dạng ô vuông vức */}
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-4 max-w-lg">
                  <div className="p-3 rounded-lg bg-card border border-border/80">
                    <div className="text-xl sm:text-2xl font-black text-[#7D39EB] font-mono">06</div>
                    <div className="text-[11px] font-bold text-muted-foreground mt-0.5">Phân hệ học tập</div>
                  </div>
                  <div className="p-3 rounded-lg bg-card border border-border/80">
                    <div className="text-xl sm:text-2xl font-black text-foreground font-mono">4.0</div>
                    <div className="text-[11px] font-bold text-muted-foreground mt-0.5">Tính GPA tự động</div>
                  </div>
                  <div className="p-3 rounded-lg bg-card border border-border/80">
                    <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-[#C6FF33] font-mono">100%</div>
                    <div className="text-[11px] font-bold text-muted-foreground mt-0.5">Dữ liệu riêng tư</div>
                  </div>
                </div>
              </div>

              {/* CỘT PHẢI: MOCKUP GIAO DIỆN DASHBOARD SHARP TECH */}
              <div id="workspace" className="lg:col-span-6">
                <div className="rounded-lg border border-border/90 bg-card shadow-xl overflow-hidden">
                  {/* Thanh tiêu đề cửa sổ */}
                  <div className="px-4 py-3 border-b border-border/80 bg-muted/40 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#7D39EB]" />
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#C6FF33]" />
                      <span className="h-2.5 w-2.5 rounded-xs bg-border" />
                      <span className="ml-2 text-[11px] font-mono font-bold text-muted-foreground">
                        levrn.app / dashboard
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-xs bg-[#C6FF33] text-black text-[10px] font-black uppercase">
                      HK1 2026-2027
                    </span>
                  </div>

                  {/* Nội dung preview */}
                  <div className="p-4 sm:p-5 space-y-4">
                    {/* Hàng chỉ số nhanh */}
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="p-3 rounded-md border border-border/80 bg-background">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span className="text-[10px] font-bold uppercase tracking-wider">GPA Tích lũy</span>
                          <TrendingUp className="h-3.5 w-3.5 text-[#7D39EB]" />
                        </div>
                        <div className="mt-1.5 text-xl font-black font-mono text-foreground">3.72</div>
                      </div>
                      <div className="p-3 rounded-md border border-border/80 bg-background">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span className="text-[10px] font-bold uppercase tracking-wider">Chuyên cần</span>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        </div>
                        <div className="mt-1.5 text-xl font-black font-mono text-foreground">96%</div>
                      </div>
                      <div className="p-3 rounded-md border border-border/80 bg-background">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span className="text-[10px] font-bold uppercase tracking-wider">Tập trung</span>
                          <Clock className="h-3.5 w-3.5 text-[#7D39EB]" />
                        </div>
                        <div className="mt-1.5 text-xl font-black font-mono text-foreground">14.5h</div>
                      </div>
                    </div>

                    {/* Danh sách môn học / lịch học mẫu (gióng cột mã môn chuẩn w-14) */}
                    <div className="rounded-md border border-border/80 bg-background divide-y divide-border/70">
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-14 h-5 inline-flex items-center justify-center rounded-xs bg-[#7D39EB] text-white font-mono font-black text-[10px] shrink-0">
                            PRG201
                          </span>
                          <span className="text-xs font-bold text-foreground truncate">
                            Cấu trúc dữ liệu & Giải thuật
                          </span>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-muted-foreground shrink-0">
                          07:30 - 10:00
                        </span>
                      </div>

                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-14 h-5 inline-flex items-center justify-center rounded-xs bg-[#C6FF33] text-black font-mono font-black text-[10px] shrink-0">
                            LOG302
                          </span>
                          <span className="text-xs font-bold text-foreground truncate">
                            Quản trị Chuỗi cung ứng
                          </span>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-muted-foreground shrink-0">
                          13:00 - 15:30
                        </span>
                      </div>

                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-14 h-5 inline-flex items-center justify-center rounded-xs bg-sky-500 text-white font-mono font-black text-[10px] shrink-0">
                            ENG104
                          </span>
                          <span className="text-xs font-bold text-foreground truncate">
                            Tiếng Anh Chuyên ngành
                          </span>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-[#C6FF33] shrink-0">
                          Đã điểm danh
                        </span>
                      </div>
                    </div>

                    {/* Thanh trạng thái Pomodoro */}
                    <div className="p-3 rounded-md bg-[#7D39EB] text-white flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Timer className="h-4 w-4 text-[#C6FF33] shrink-0" />
                        <span className="text-xs font-bold">Phiên tập trung · 25:00</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-xs bg-black/25 font-mono text-[10px] font-black text-[#C6FF33]">
                        ACTIVE
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= FEATURES GRID ================= */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="flex items-center justify-between gap-4 mb-8">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Tính năng cốt lõi
            </h2>
            <span className="px-2.5 py-1 rounded-md border border-border/80 bg-card font-mono text-[11px] font-bold text-muted-foreground">
              ALL-IN-ONE
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-5 rounded-lg bg-card border border-border/80 hover:border-[#7D39EB]/60 transition-colors flex flex-col gap-3"
                >
                  <div
                    className={`h-10 w-10 rounded-md border flex items-center justify-center shrink-0 ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-black tracking-tight text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================= SECURITY & CTA BAND ================= */}
        <section id="security" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
          <div className="rounded-lg border border-[#7D39EB]/40 bg-[#13151B] text-white p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/10 border border-white/15 text-[11px] font-bold text-[#C6FF33]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Tách biệt dữ liệu theo từng tài khoản</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                Sẵn sàng tổ chức học kỳ mới cùng LEVRN?
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button
                asChild
                className="h-11 px-6 rounded-md bg-[#C6FF33] hover:bg-[#b5ef24] text-black font-black text-sm"
              >
                <Link href={user ? "/dashboard" : "/login?mode=signup"} className="flex items-center gap-2">
                  <span>{user ? "Vào Dashboard" : "Tạo tài khoản ngay"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="border-t border-border/80 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <BrandLogo variant="wordmark" className="h-5" />
            <span className="font-mono">© {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-4 font-semibold">
            <Link href="/login?mode=signin" className="hover:text-foreground transition-colors">
              Đăng nhập
            </Link>
            <Link href="/login?mode=signup" className="hover:text-foreground transition-colors">
              Đăng ký
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
