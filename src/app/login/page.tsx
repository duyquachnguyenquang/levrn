"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  User,
  Mail,
  Phone,
  Lock,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  BookOpen,
  GraduationCap,
} from "lucide-react";

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, signIn, signUp, signInWithGoogle, isLoading } = useAuth();

  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const rawNext = searchParams.get("next") || "/dashboard";
  const safeNextPath =
    rawNext.startsWith("/") && !rawNext.startsWith("//") && rawNext !== "/login"
      ? rawNext
      : "/dashboard";

  const [mode, setMode] = useState<"signup" | "signin">(initialMode);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // Subtle smoked-glass cursor lavender glow synced with Home Page
  const [glowPos, setGlowPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    const qMode = searchParams.get("mode");
    if (qMode === "signup" || qMode === "signin") {
      setMode(qMode);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(safeNextPath);
    }
  }, [user, isLoading, router, safeNextPath]);

  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { score: 0, label: "", color: "" };
    if (pwd.length < 6) return { score: 1, label: "Mật khẩu yếu", color: "text-rose-400" };
    const hasLetter = /[a-zA-Z]/.test(pwd);
    const hasNumber = /[0-9]/.test(pwd);
    const hasSpecial = /[^a-zA-Z0-9]/.test(pwd);

    if (pwd.length >= 8 && hasLetter && hasNumber && hasSpecial) {
      return { score: 3, label: "Mật khẩu rất mạnh", color: "text-[#C6FF33]" };
    }
    if (pwd.length >= 6 && hasLetter && hasNumber) {
      return { score: 2, label: "Mật khẩu tốt", color: "text-emerald-400" };
    }
    return { score: 1, label: "Mật khẩu cơ bản", color: "text-amber-400" };
  };

  const passwordStrength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessNotice(null);

    if (!email.trim() || !password) {
      setErrorMessage("Vui lòng điền đầy đủ Email và Mật khẩu.");
      return;
    }

    if (mode === "signup") {
      if (password.length < 6) {
        setErrorMessage("Mật khẩu phải chứa ít nhất 6 ký tự.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Mật khẩu xác nhận không khớp.");
        return;
      }

      setIsSubmitting(true);
      const fullName = `${lastName.trim()} ${firstName.trim()}`.trim();
      const result = await signUp(email, password, fullName, phone);
      setIsSubmitting(false);

      if (result.success) {
        if (result.requireConfirmation) {
          setSuccessNotice(`Đã gửi email kích hoạt đến "${email}". Vui lòng kiểm tra hộp thư của bạn!`);
        } else {
          router.replace(safeNextPath);
        }
      } else {
        setErrorMessage(result.error || "Đăng ký không thành công.");
      }
    } else {
      setIsSubmitting(true);
      const result = await signIn(email, password);
      setIsSubmitting(false);

      if (result.success) {
        router.replace(safeNextPath);
      } else {
        setErrorMessage(result.error || "Email hoặc mật khẩu không chính xác.");
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setIsGoogleLoading(true);
    const result = await signInWithGoogle();
    if (!result.success) {
      setErrorMessage(result.error || "Không thể kết nối với tài khoản Google.");
      setIsGoogleLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMessage(null);
    setSuccessNotice(null);

    if (!email.trim()) {
      setErrorMessage("Vui lòng nhập Email của bạn trước khi khôi phục mật khẩu.");
      return;
    }
    if (!supabase) {
      setErrorMessage("Chưa cấu hình Supabase Client.");
      return;
    }

    setIsResettingPassword(true);
    try {
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/login?mode=signin` : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setSuccessNotice(
          `Đã gửi liên kết đặt lại mật khẩu đến "${email.trim()}". Vui lòng kiểm tra hộp thư.`
        );
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Không thể gửi email khôi phục mật khẩu.");
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setGlowPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-[#050507] text-[#F2F3F7] overflow-hidden">
      {/* Nền lưới công nghệ & ánh sáng studio đồng bộ Home 3D */}
      <div className="pointer-events-none fixed inset-0 levrn-micro-grid opacity-80" />
      <div
        className="pointer-events-none fixed -top-40 -left-32 h-[520px] w-[520px] opacity-30 blur-[120px]"
        style={{
          background: "radial-gradient(circle, rgba(125,57,235,0.55) 0%, rgba(5,5,7,0) 70%)",
        }}
      />
      <div
        className="pointer-events-none fixed -bottom-40 -right-24 h-[440px] w-[440px] opacity-20 blur-[120px]"
        style={{
          background: "radial-gradient(circle, rgba(185,171,255,0.45) 0%, rgba(5,5,7,0) 70%)",
        }}
      />

      {/* Container Smoked-Glass Slab chuẩn bo góc 5-10% (rounded-lg) */}
      <div
        onPointerMove={handleCardPointerMove}
        onPointerLeave={() => setGlowPos((prev) => ({ ...prev, active: false }))}
        className="relative z-10 w-full max-w-4xl rounded-lg border border-white/[0.1] bg-[#14151B]/92 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_28px_80px_rgba(0,0,0,0.68)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]"
      >
        {/* Cursor Lavender Glow Layer bám chuột trên mặt kính */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: glowPos.active ? 1 : 0,
            background: `radial-gradient(380px circle at ${glowPos.x}px ${glowPos.y}px, rgba(125, 57, 235, 0.14), rgba(185, 171, 255, 0.05) 45%, transparent 72%)`,
          }}
        />

        {/* ================= CỘT TRÁI: SMOKED-GLASS ARCHITECTURAL PANEL ================= */}
        <div className="relative lg:col-span-5 p-7 sm:p-9 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-gradient-to-b from-white/[0.03] to-transparent">
          <div className="space-y-8">
            {/* Thanh trên: Quay lại Trang chủ 3D + Logo */}
            <div className="flex items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] hover:border-[#B9ABFF]/40 text-xs font-medium text-white/80 hover:text-[#C4A7FF] transition-all"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Trang chủ</span>
              </Link>
              <BrandLogo variant="icon" className="h-8 w-8" />
            </div>

            {/* Khối định vị thương hiệu đồng bộ Home 3D */}
            <div className="space-y-3.5 pt-2">
              <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">
                <span className="h-1.5 w-1.5 bg-[#C6FF33]" />
                <span>LEVRN · STUDY OS</span>
              </div>
              <div className="text-3xl sm:text-[34px] font-semibold tracking-[-0.04em] leading-[1.06] bg-gradient-to-b from-[#ECECF2] to-[#B0B0BE] bg-clip-text text-transparent">
                Quản lý đại học
                <br />
                trên một màn hình.
              </div>
            </div>

            {/* 3 mảnh kính cấu trúc gọn gàng */}
            <div className="hidden lg:grid grid-cols-1 gap-2.5 pt-2">
              <div className="px-3.5 py-2.5 rounded-md bg-white/[0.03] border border-white/[0.07] flex items-center gap-3">
                <div className="h-8 w-8 rounded-md bg-[#7D39EB]/15 border border-[#7D39EB]/30 flex items-center justify-center shrink-0">
                  <BookOpen className="h-4 w-4 text-[#C4A7FF]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white/90">Môn học, Lịch học & Điểm danh</div>
                  <div className="text-[11px] text-white/45">Đồng bộ Google Calendar thời gian thực</div>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-md bg-white/[0.03] border border-white/[0.07] flex items-center gap-3">
                <div className="h-8 w-8 rounded-md bg-[#C6FF33]/10 border border-[#C6FF33]/25 flex items-center justify-center shrink-0">
                  <GraduationCap className="h-4 w-4 text-[#C6FF33]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white/90">Bảng điểm & GPA hệ 4.0</div>
                  <div className="text-[11px] text-white/45">Tính điểm thành phần & mô phỏng mục tiêu</div>
                </div>
              </div>
            </div>
          </div>

          {/* Nhãn bảo mật chân cột trái */}
          <div className="relative z-10 pt-6 lg:pt-8 flex items-center justify-between gap-2 text-[11px] text-white/50">
            <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-white/[0.04] border border-white/[0.08] font-medium text-white/75">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C6FF33] shrink-0" />
              <span>Dữ liệu riêng tư theo tài khoản</span>
            </div>
          </div>
        </div>

        {/* ================= CỘT PHẢI: FORM ĐĂNG NHẬP / ĐĂNG KÝ ================= */}
        <div className="relative lg:col-span-7 p-6 sm:p-9 lg:p-11 flex flex-col justify-between">
          <div>
            {/* Header đứng độc lập theo Rule 1.1 */}
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-white mb-6">
              {mode === "signup" ? "Đăng ký" : "Đăng nhập"}
            </h1>

            {errorMessage && (
              <div className="mb-4 p-3 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium flex items-center gap-2 animate-in fade-in-50">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successNotice && (
              <div className="mb-4 p-3.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-start gap-2 animate-in fade-in-50">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{successNotice}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold uppercase tracking-wider text-white/55 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-white/45" />
                        <span>Họ & tên đệm</span>
                      </Label>
                      <Input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Nguyễn Văn"
                        className="rounded-md h-10 bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-[#7D39EB] focus-visible:border-[#7D39EB]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold uppercase tracking-wider text-white/55 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-white/45" />
                        <span>Tên</span>
                      </Label>
                      <Input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="An"
                        required
                        className="rounded-md h-10 bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-[#7D39EB] focus-visible:border-[#7D39EB]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold uppercase tracking-wider text-white/55 flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-white/45" />
                        <span>Số điện thoại</span>
                      </Label>
                      <Input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0912 345 678"
                        className="rounded-md h-10 bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-[#7D39EB] focus-visible:border-[#7D39EB]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold uppercase tracking-wider text-white/55 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-white/45" />
                        <span>Email</span>
                      </Label>
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ban@email.com"
                        required
                        className="rounded-md h-10 bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-[#7D39EB] focus-visible:border-[#7D39EB]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold uppercase tracking-wider text-white/55 flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-white/45" />
                        <span>Mật khẩu</span>
                      </Label>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          required
                          className="rounded-md h-10 pr-9 bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-[#7D39EB] focus-visible:border-[#7D39EB]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                          tabIndex={-1}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      {password && (
                        <div className="pt-1 space-y-1">
                          <div className="h-1 w-full bg-white/10 rounded-xs overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                passwordStrength.score === 3
                                  ? "w-full bg-[#C6FF33]"
                                  : passwordStrength.score === 2
                                  ? "w-2/3 bg-emerald-400"
                                  : "w-1/3 bg-rose-400"
                              }`}
                            />
                          </div>
                          <p className={`text-[10px] font-bold ${passwordStrength.color}`}>
                            {passwordStrength.label}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold uppercase tracking-wider text-white/55 flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-white/45" />
                        <span>Xác nhận mật khẩu</span>
                      </Label>
                      <Input
                        type={showPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="rounded-md h-10 bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-[#7D39EB] focus-visible:border-[#7D39EB]"
                      />
                    </div>
                  </div>
                </>
              )}

              {mode === "signin" && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-bold uppercase tracking-wider text-white/55 flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-white/45" />
                      <span>Email</span>
                    </Label>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ban@email.com"
                      required
                      className="rounded-md h-10 bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-[#7D39EB] focus-visible:border-[#7D39EB]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-[11px] font-bold uppercase tracking-wider text-white/55 flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-white/45" />
                        <span>Mật khẩu</span>
                      </Label>
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        disabled={isResettingPassword}
                        className="text-[11px] font-semibold text-[#C4A7FF] hover:text-[#C6FF33] transition-colors disabled:opacity-50"
                      >
                        {isResettingPassword ? "Đang gửi..." : "Quên mật khẩu?"}
                      </button>
                    </div>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="rounded-md h-10 pr-9 bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/25 focus-visible:ring-[#7D39EB] focus-visible:border-[#7D39EB]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Nút chính đồng bộ 100% Home Page: sáng -> hover Lime #C6FF33 */}
              <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-7 rounded-md bg-[#F0F1F5] hover:bg-[#C6FF33] text-[#0D0E12] font-bold text-xs shadow-md transition-all active:scale-[0.98]"
                >
                  {isSubmitting
                    ? "Đang xử lý..."
                    : mode === "signup"
                    ? "Tạo tài khoản"
                    : "Đăng nhập"}
                </Button>

                <div className="text-xs text-white/55">
                  {mode === "signup" ? (
                    <span>
                      Đã có tài khoản?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("signin");
                          setErrorMessage(null);
                          setSuccessNotice(null);
                        }}
                        className="text-[#C4A7FF] hover:text-[#C6FF33] font-bold transition-colors"
                      >
                        Đăng nhập
                      </button>
                    </span>
                  ) : (
                    <span>
                      Chưa có tài khoản?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("signup");
                          setErrorMessage(null);
                          setSuccessNotice(null);
                        }}
                        className="text-[#C4A7FF] hover:text-[#C6FF33] font-bold transition-colors"
                      >
                        Đăng ký ngay
                      </button>
                    </span>
                  )}
                </div>
              </div>
            </form>
          </div>

          {/* Đăng nhập Google OAuth */}
          <div className="pt-6 border-t border-white/[0.08] mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={isGoogleLoading || isSubmitting}
              onClick={handleGoogleSignIn}
              className="w-full h-10 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.12] hover:border-[#B9ABFF]/40 text-white font-semibold text-xs flex items-center justify-center gap-2.5 transition-all active:scale-[0.98]"
            >
              {isGoogleLoading ? (
                <div className="h-4 w-4 border-2 border-[#C6FF33] border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
              )}
              <span>
                {isGoogleLoading ? "Đang chuyển hướng sang Google..." : "Tiếp tục với Google"}
              </span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center bg-[#050507]">
          <div className="h-5 w-5 border-2 border-[#C6FF33] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}
