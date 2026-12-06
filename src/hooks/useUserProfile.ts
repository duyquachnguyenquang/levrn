"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";

export interface UserProfile {
  id?: string;
  fullName: string;
  studentId: string;
  email: string;
  phone: string;
  university: string;
  major: string;
  academicYear: string;
  bio: string;
  avatarColor: string;
  avatarUrl?: string;
}

const EMPTY_PROFILE: UserProfile = {
  fullName: "",
  studentId: "",
  email: "",
  phone: "",
  university: "",
  major: "",
  academicYear: "",
  bio: "",
  avatarColor: "#7D39EB",
  avatarUrl: "",
};

const PROFILE_UPDATE_EVENT = "levrn-profile-updated";

function getProfileStorageKey(userId?: string) {
  return userId ? `levrn_user_profile_${userId}` : "levrn_user_profile";
}

export function useUserProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile>(EMPTY_PROFILE);
  const [isLoading, setIsLoading] = useState(true);

  // Nạp thông tin từ cache theo user.id + đồng bộ từ bảng public.user_profiles trên Supabase
  const loadProfile = useCallback(async () => {
    if (!user) {
      setProfile(EMPTY_PROFILE);
      setIsLoading(false);
      return;
    }

    const storageKey = getProfileStorageKey(user.id);
    const meta = user.user_metadata || {};

    // 1. Đọc cache local của đúng user hiện tại để hiển thị ngay lập tức
    let localData: Partial<UserProfile> = {};
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        localData = JSON.parse(saved);
      }
    } catch {
      // ignore parse error
    }

    const fallbackProfile: UserProfile = {
      id: user.id,
      fullName: localData.fullName || meta.full_name || meta.name || user.email?.split("@")[0] || "",
      studentId: localData.studentId || meta.student_id || "",
      email: user.email || localData.email || "",
      phone: localData.phone || meta.phone || "",
      university: localData.university || meta.university || "",
      major: localData.major || meta.major || "",
      academicYear: localData.academicYear || meta.academic_year || "",
      bio: localData.bio || meta.bio || "",
      avatarColor: localData.avatarColor || meta.avatar_color || "#7D39EB",
      avatarUrl: localData.avatarUrl || meta.avatar_url || meta.picture || "",
    };

    setProfile(fallbackProfile);

    // 2. Lấy dữ liệu chính thức từ bảng public.user_profiles trên Supabase
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("user_profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (!error && data) {
          const dbProfile: UserProfile = {
            id: user.id,
            fullName: data.full_name || fallbackProfile.fullName,
            studentId: data.student_id || "",
            email: data.email || user.email || "",
            phone: data.phone || "",
            university: data.university || "",
            major: data.major || "",
            academicYear: data.academic_year || "",
            bio: data.bio || "",
            avatarColor: data.avatar_color || "#7D39EB",
            avatarUrl: data.avatar_url || fallbackProfile.avatarUrl || "",
          };
          setProfile(dbProfile);
          try {
            localStorage.setItem(storageKey, JSON.stringify(dbProfile));
          } catch {
            // ignore storage error
          }
        }
      } catch (e) {
        console.error("Lỗi tải hồ sơ từ Supabase:", e);
      }
    }

    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    loadProfile();

    const handleUpdate = () => {
      loadProfile();
    };

    window.addEventListener(PROFILE_UPDATE_EVENT, handleUpdate);
    window.addEventListener("storage", handleUpdate);

    return () => {
      window.removeEventListener(PROFILE_UPDATE_EVENT, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [loadProfile]);

  // Cập nhật thông tin người dùng
  const updateProfile = async (
    updates: Partial<UserProfile>
  ): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: "Bạn cần đăng nhập để cập nhật hồ sơ." };
    }

    try {
      const storageKey = getProfileStorageKey(user.id);
      const newProfile: UserProfile = {
        ...profile,
        ...updates,
        id: user.id,
        email: updates.email || user.email || profile.email,
      };

      // 1. Lưu ngay vào cache theo user.id để phản hồi tức thì
      localStorage.setItem(storageKey, JSON.stringify(newProfile));
      setProfile(newProfile);

      // Phát sự kiện để Topbar và các view khác cập nhật ngay lập tức
      window.dispatchEvent(new Event(PROFILE_UPDATE_EVENT));

      // 2. Đồng bộ lên Supabase
      if (supabase) {
        await supabase.auth.updateUser({
          data: {
            full_name: newProfile.fullName,
            student_id: newProfile.studentId,
            phone: newProfile.phone,
            university: newProfile.university,
            major: newProfile.major,
            academic_year: newProfile.academicYear,
            bio: newProfile.bio,
            avatar_color: newProfile.avatarColor,
            avatar_url: newProfile.avatarUrl,
          },
        });

        const { error } = await supabase.from("user_profiles").upsert({
          id: user.id,
          full_name: newProfile.fullName,
          student_id: newProfile.studentId,
          email: newProfile.email,
          phone: newProfile.phone,
          university: newProfile.university,
          major: newProfile.major,
          academic_year: newProfile.academicYear,
          bio: newProfile.bio,
          avatar_color: newProfile.avatarColor,
          avatar_url: newProfile.avatarUrl,
          updated_at: new Date().toISOString(),
        });

        if (error) {
          console.error("Lỗi upsert user_profiles:", error);
          return { success: false, error: error.message };
        }
      }

      return { success: true };
    } catch (err: any) {
      console.error("Lỗi cập nhật profile:", err);
      return { success: false, error: err.message || "Không thể cập nhật thông tin." };
    }
  };

  return {
    profile,
    isLoading,
    updateProfile,
    refreshProfile: loadProfile,
  };
}
