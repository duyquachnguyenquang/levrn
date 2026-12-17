import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/contexts/AuthContext";
import { MotionProvider } from "@/components/ui/motion";
import { Toaster } from "sonner";

// Cấu hình font Be Vietnam Pro: Chuẩn học thuật, tối giản, hỗ trợ 100% tiếng Việt không lỗi dấu, cả chữ và số dùng chung font
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LEVRN - Nền tảng quản lý học tập thông minh cho sinh viên",
  description: "Quản lý môn học, lịch học, điểm danh, bảng điểm GPA 4.0, kế hoạch tự học và đồ án nhóm trên một nền tảng duy nhất.",
  icons: {
    icon: [
      { url: "/logo.svg", type: "image/svg+xml" },
      { url: "/brand/levrn-icon.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/brand/levrn-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={`${beVietnamPro.className} ${beVietnamPro.variable} min-h-screen bg-background text-foreground antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <MotionProvider>
              {children}
              <Toaster
                position="bottom-right"
                toastOptions={{
                  className:
                    "!rounded-lg !border !border-border/80 !bg-card !text-foreground !text-xs !font-medium !shadow-sm",
                }}
              />
            </MotionProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
