-- ====================================================================
-- LEVRN SUPABASE DATABASE SCHEMA (MULTI-TENANT PRODUCTION READY)
-- Hướng dẫn: Copy toàn bộ nội dung file này và dán vào:
-- Supabase Dashboard -> Project của bạn -> SQL Editor -> Nhấn "Run"
-- ====================================================================

-- 1. Tạo bảng subjects (môn học)
CREATE TABLE IF NOT EXISTS public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    code VARCHAR(10) NOT NULL,
    name TEXT NOT NULL,
    semester TEXT NOT NULL,
    academic_year TEXT,
    term TEXT,
    credits INTEGER,
    category TEXT NOT NULL DEFAULT 'Môn chuyên ngành',
    color VARCHAR(30) NOT NULL DEFAULT '#7D39EB',
    course_url TEXT,
    drive_url TEXT,
    image_url TEXT,
    start_date DATE,
    end_date DATE,
    total_weeks INTEGER DEFAULT 15,
    instructor TEXT,
    target_hours INTEGER,
    note TEXT,
    schedule_days INTEGER[],
    start_time VARCHAR(20),
    end_time VARCHAR(20),
    room VARCHAR(50),
    campus TEXT,
    map_url TEXT,
    weekly_slots JSONB DEFAULT '[]'::jsonb,
    schedule_exceptions JSONB DEFAULT '[]'::jsonb,
    is_completed BOOLEAN DEFAULT false,
    google_event_id TEXT,
    sync_to_google BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Migration nếu bảng đã tồn tại: Bổ sung các cột mới
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS academic_year TEXT;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS term TEXT;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Môn chuyên ngành';
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS course_url TEXT;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS drive_url TEXT;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS total_weeks INTEGER DEFAULT 15;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS schedule_days INTEGER[];
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS start_time VARCHAR(20);
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS end_time VARCHAR(20);
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS room VARCHAR(50);
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS campus TEXT;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS map_url TEXT;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS weekly_slots JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS schedule_exceptions JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT false;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS google_event_id TEXT;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS sync_to_google BOOLEAN DEFAULT true;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_subjects_user_id ON public.subjects (user_id);

-- Row Level Security (RLS) nghiêm ngặt theo user_id
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access" ON public.subjects;
DROP POLICY IF EXISTS "Users can read own subjects" ON public.subjects;
CREATE POLICY "Users can read own subjects" ON public.subjects
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public insert access" ON public.subjects;
DROP POLICY IF EXISTS "Users can insert own subjects" ON public.subjects;
CREATE POLICY "Users can insert own subjects" ON public.subjects
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public update access" ON public.subjects;
DROP POLICY IF EXISTS "Users can update own subjects" ON public.subjects;
CREATE POLICY "Users can update own subjects" ON public.subjects
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public delete access" ON public.subjects;
DROP POLICY IF EXISTS "Users can delete own subjects" ON public.subjects;
CREATE POLICY "Users can delete own subjects" ON public.subjects
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 2. Bảng study_tasks (Kế hoạch học tập, nhiệm vụ & timeblock)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.study_tasks (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    subject_id TEXT,
    semester TEXT,
    title TEXT NOT NULL,
    classification VARCHAR(30) NOT NULL DEFAULT 'theory',
    status VARCHAR(20) NOT NULL DEFAULT 'todo',
    duration_minutes INTEGER DEFAULT 60,
    subtasks JSONB,
    materials JSONB,
    submission_url TEXT,
    deadline TIMESTAMPTZ,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    description TEXT,
    priority VARCHAR(20) DEFAULT 'medium',
    timeblock JSONB,
    notes TEXT,
    checklist JSONB,
    quiz_questions JSONB,
    quiz_attempts JSONB,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.study_tasks ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE public.study_tasks ADD COLUMN IF NOT EXISTS semester TEXT;
ALTER TABLE public.study_tasks ADD COLUMN IF NOT EXISTS subtasks JSONB;
ALTER TABLE public.study_tasks ADD COLUMN IF NOT EXISTS materials JSONB;
ALTER TABLE public.study_tasks ADD COLUMN IF NOT EXISTS submission_url TEXT;
ALTER TABLE public.study_tasks ADD COLUMN IF NOT EXISTS deadline TIMESTAMPTZ;
ALTER TABLE public.study_tasks ADD COLUMN IF NOT EXISTS quiz_questions JSONB;
ALTER TABLE public.study_tasks ADD COLUMN IF NOT EXISTS quiz_attempts JSONB;
ALTER TABLE public.study_tasks ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_study_tasks_user_id ON public.study_tasks (user_id);

ALTER TABLE public.study_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read study_tasks" ON public.study_tasks;
DROP POLICY IF EXISTS "Users can read own study_tasks" ON public.study_tasks;
CREATE POLICY "Users can read own study_tasks" ON public.study_tasks
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public insert study_tasks" ON public.study_tasks;
DROP POLICY IF EXISTS "Users can insert own study_tasks" ON public.study_tasks;
CREATE POLICY "Users can insert own study_tasks" ON public.study_tasks
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public update study_tasks" ON public.study_tasks;
DROP POLICY IF EXISTS "Users can update own study_tasks" ON public.study_tasks;
CREATE POLICY "Users can update own study_tasks" ON public.study_tasks
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public delete study_tasks" ON public.study_tasks;
DROP POLICY IF EXISTS "Users can delete own study_tasks" ON public.study_tasks;
CREATE POLICY "Users can delete own study_tasks" ON public.study_tasks
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 3. Bảng course_grades (Quản lý điểm số, GPA và thành phần điểm)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.course_grades (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    subject_id TEXT,
    subject_code VARCHAR(20) NOT NULL,
    subject_name TEXT NOT NULL,
    credits INTEGER NOT NULL DEFAULT 3,
    semester TEXT NOT NULL,
    academic_year TEXT,
    term TEXT,
    grading_method VARCHAR(20) NOT NULL DEFAULT 'final_only',
    final_score NUMERIC(4,2),
    components JSONB DEFAULT '[]'::jsonb,
    target_score NUMERIC(4,2),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.course_grades ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE public.course_grades ADD COLUMN IF NOT EXISTS grading_method VARCHAR(20) DEFAULT 'final_only';
ALTER TABLE public.course_grades ADD COLUMN IF NOT EXISTS components JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.course_grades ADD COLUMN IF NOT EXISTS target_score NUMERIC(4,2);

CREATE INDEX IF NOT EXISTS idx_course_grades_user_id ON public.course_grades (user_id);

ALTER TABLE public.course_grades ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read course_grades" ON public.course_grades;
DROP POLICY IF EXISTS "Users can read own course_grades" ON public.course_grades;
CREATE POLICY "Users can read own course_grades" ON public.course_grades
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public insert course_grades" ON public.course_grades;
DROP POLICY IF EXISTS "Users can insert own course_grades" ON public.course_grades;
CREATE POLICY "Users can insert own course_grades" ON public.course_grades
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public update course_grades" ON public.course_grades;
DROP POLICY IF EXISTS "Users can update own course_grades" ON public.course_grades;
CREATE POLICY "Users can update own course_grades" ON public.course_grades
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public delete course_grades" ON public.course_grades;
DROP POLICY IF EXISTS "Users can delete own course_grades" ON public.course_grades;
CREATE POLICY "Users can delete own course_grades" ON public.course_grades
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 4. Bảng study_sessions (Phiên học tập Pomodoro & Lịch sử học)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.study_sessions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    subject_id TEXT,
    duration_minutes INTEGER NOT NULL DEFAULT 25,
    mode VARCHAR(20) NOT NULL DEFAULT 'focus',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_id ON public.study_sessions (user_id);

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read study_sessions" ON public.study_sessions;
DROP POLICY IF EXISTS "Users can read own study_sessions" ON public.study_sessions;
CREATE POLICY "Users can read own study_sessions" ON public.study_sessions
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public insert study_sessions" ON public.study_sessions;
DROP POLICY IF EXISTS "Users can insert own study_sessions" ON public.study_sessions;
CREATE POLICY "Users can insert own study_sessions" ON public.study_sessions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own study_sessions" ON public.study_sessions;
CREATE POLICY "Users can update own study_sessions" ON public.study_sessions
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public delete study_sessions" ON public.study_sessions;
DROP POLICY IF EXISTS "Users can delete own study_sessions" ON public.study_sessions;
CREATE POLICY "Users can delete own study_sessions" ON public.study_sessions
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 5. Bảng flashcards (Thẻ ghi nhớ ôn tập theo môn học)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.flashcards (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    subject_id TEXT,
    deck_name TEXT NOT NULL DEFAULT 'Chung',
    front TEXT NOT NULL,
    back TEXT NOT NULL,
    hint TEXT,
    difficulty VARCHAR(20) DEFAULT 'medium',
    review_count INTEGER DEFAULT 0,
    is_mastered BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_flashcards_user_id ON public.flashcards (user_id);

ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Users can read own flashcards" ON public.flashcards;
CREATE POLICY "Users can read own flashcards" ON public.flashcards
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public insert flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Users can insert own flashcards" ON public.flashcards;
CREATE POLICY "Users can insert own flashcards" ON public.flashcards
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public update flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Users can update own flashcards" ON public.flashcards;
CREATE POLICY "Users can update own flashcards" ON public.flashcards
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public delete flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Users can delete own flashcards" ON public.flashcards;
CREATE POLICY "Users can delete own flashcards" ON public.flashcards
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 6. Bảng quiz_questions (Ngân hàng câu hỏi trắc nghiệm ôn tập)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.quiz_questions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    subject_id TEXT,
    topic TEXT,
    question TEXT NOT NULL,
    options JSONB NOT NULL DEFAULT '[]'::jsonb,
    correct_index INTEGER NOT NULL DEFAULT 0,
    explanation TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.quiz_questions ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_quiz_questions_user_id ON public.quiz_questions (user_id);

ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read quiz_questions" ON public.quiz_questions;
DROP POLICY IF EXISTS "Users can read own quiz_questions" ON public.quiz_questions;
CREATE POLICY "Users can read own quiz_questions" ON public.quiz_questions
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public insert quiz_questions" ON public.quiz_questions;
DROP POLICY IF EXISTS "Users can insert own quiz_questions" ON public.quiz_questions;
CREATE POLICY "Users can insert own quiz_questions" ON public.quiz_questions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public update quiz_questions" ON public.quiz_questions;
DROP POLICY IF EXISTS "Users can update own quiz_questions" ON public.quiz_questions;
CREATE POLICY "Users can update own quiz_questions" ON public.quiz_questions
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public delete quiz_questions" ON public.quiz_questions;
DROP POLICY IF EXISTS "Users can delete own quiz_questions" ON public.quiz_questions;
CREATE POLICY "Users can delete own quiz_questions" ON public.quiz_questions
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 7. Bảng attendance_records (Điểm danh & Quản lý chuyên cần môn học)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.attendance_records (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    subject_id TEXT NOT NULL,
    subject_code VARCHAR(20) NOT NULL,
    subject_name TEXT NOT NULL,
    session_number INTEGER NOT NULL DEFAULT 1,
    date DATE NOT NULL,
    start_time VARCHAR(20),
    end_time VARCHAR(20),
    room VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'upcoming', -- present, late, excused, absent, upcoming
    checked_in_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_attendance_records_user_id ON public.attendance_records (user_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_records_subject_date
ON public.attendance_records (subject_id, date);

ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read attendance_records" ON public.attendance_records;
DROP POLICY IF EXISTS "Users can read own attendance_records" ON public.attendance_records;
CREATE POLICY "Users can read own attendance_records" ON public.attendance_records
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public insert attendance_records" ON public.attendance_records;
DROP POLICY IF EXISTS "Users can insert own attendance_records" ON public.attendance_records;
CREATE POLICY "Users can insert own attendance_records" ON public.attendance_records
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public update attendance_records" ON public.attendance_records;
DROP POLICY IF EXISTS "Users can update own attendance_records" ON public.attendance_records;
CREATE POLICY "Users can update own attendance_records" ON public.attendance_records
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public delete attendance_records" ON public.attendance_records;
DROP POLICY IF EXISTS "Users can delete own attendance_records" ON public.attendance_records;
CREATE POLICY "Users can delete own attendance_records" ON public.attendance_records
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 8. Bảng group_projects (Quản lý nhóm đồ án & bài tập lớn)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.group_projects (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    name TEXT NOT NULL,
    subject_id TEXT,
    subject_code VARCHAR(20) NOT NULL,
    subject_name TEXT NOT NULL,
    topic TEXT NOT NULL,
    description TEXT,
    semester TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'in_progress', -- planning, in_progress, submitted, completed
    deadline TIMESTAMPTZ,
    drive_url TEXT,
    repo_url TEXT,
    meeting_url TEXT,
    chat_url TEXT,
    image_url TEXT,
    grade_component_id TEXT,
    grade_component_name TEXT,
    grade_weight NUMERIC,
    grade_score NUMERIC,
    members JSONB NOT NULL DEFAULT '[]'::jsonb,
    tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.group_projects ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE public.group_projects
ADD COLUMN IF NOT EXISTS image_url TEXT,
ADD COLUMN IF NOT EXISTS grade_component_id TEXT,
ADD COLUMN IF NOT EXISTS grade_component_name TEXT,
ADD COLUMN IF NOT EXISTS grade_weight NUMERIC,
ADD COLUMN IF NOT EXISTS grade_score NUMERIC;

CREATE INDEX IF NOT EXISTS idx_group_projects_user_id ON public.group_projects (user_id);

ALTER TABLE public.group_projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read group_projects" ON public.group_projects;
DROP POLICY IF EXISTS "Users can read own group_projects" ON public.group_projects;
CREATE POLICY "Users can read own group_projects" ON public.group_projects
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public insert group_projects" ON public.group_projects;
DROP POLICY IF EXISTS "Users can insert own group_projects" ON public.group_projects;
CREATE POLICY "Users can insert own group_projects" ON public.group_projects
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public update group_projects" ON public.group_projects;
DROP POLICY IF EXISTS "Users can update own group_projects" ON public.group_projects;
CREATE POLICY "Users can update own group_projects" ON public.group_projects
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public delete group_projects" ON public.group_projects;
DROP POLICY IF EXISTS "Users can delete own group_projects" ON public.group_projects;
CREATE POLICY "Users can delete own group_projects" ON public.group_projects
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 9. Bảng app_notifications (Trung tâm thông báo & Cảnh báo học tập)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.app_notifications (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(30) NOT NULL DEFAULT 'info', -- warning, deadline, attendance, success, info
    category VARCHAR(30) NOT NULL DEFAULT 'system', -- attendance, groups, schedule, grades, system
    read BOOLEAN NOT NULL DEFAULT false,
    link TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.app_notifications ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_app_notifications_user_id ON public.app_notifications (user_id);

ALTER TABLE public.app_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read app_notifications" ON public.app_notifications;
DROP POLICY IF EXISTS "Users can read own app_notifications" ON public.app_notifications;
CREATE POLICY "Users can read own app_notifications" ON public.app_notifications
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public insert app_notifications" ON public.app_notifications;
DROP POLICY IF EXISTS "Users can insert own app_notifications" ON public.app_notifications;
CREATE POLICY "Users can insert own app_notifications" ON public.app_notifications
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public update app_notifications" ON public.app_notifications;
DROP POLICY IF EXISTS "Users can update own app_notifications" ON public.app_notifications;
CREATE POLICY "Users can update own app_notifications" ON public.app_notifications
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public delete app_notifications" ON public.app_notifications;
DROP POLICY IF EXISTS "Users can delete own app_notifications" ON public.app_notifications;
CREATE POLICY "Users can delete own app_notifications" ON public.app_notifications
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 10. Bảng google_calendar_integrations (Đồng bộ Google Calendar 2 chiều)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.google_calendar_integrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    email TEXT,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    token_expiry TIMESTAMPTZ,
    calendar_id TEXT, -- ID của Calendar con "LEVRN - Lịch học"
    is_sync_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.google_calendar_integrations
    ALTER COLUMN user_id SET DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_google_calendar_integrations_user_id
    ON public.google_calendar_integrations (user_id);

ALTER TABLE public.google_calendar_integrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read google_calendar_integrations" ON public.google_calendar_integrations;
DROP POLICY IF EXISTS "Users can read own google_calendar_integrations" ON public.google_calendar_integrations;
CREATE POLICY "Users can read own google_calendar_integrations" ON public.google_calendar_integrations
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public insert google_calendar_integrations" ON public.google_calendar_integrations;
DROP POLICY IF EXISTS "Users can insert own google_calendar_integrations" ON public.google_calendar_integrations;
CREATE POLICY "Users can insert own google_calendar_integrations" ON public.google_calendar_integrations
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public update google_calendar_integrations" ON public.google_calendar_integrations;
DROP POLICY IF EXISTS "Users can update own google_calendar_integrations" ON public.google_calendar_integrations;
CREATE POLICY "Users can update own google_calendar_integrations" ON public.google_calendar_integrations
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public delete google_calendar_integrations" ON public.google_calendar_integrations;
DROP POLICY IF EXISTS "Users can delete own google_calendar_integrations" ON public.google_calendar_integrations;
CREATE POLICY "Users can delete own google_calendar_integrations" ON public.google_calendar_integrations
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 11. Bảng user_profiles (Thông tin cá nhân & Hồ sơ học tập sinh viên)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT '',
    student_id TEXT,
    email TEXT,
    phone TEXT,
    university TEXT,
    major TEXT,
    academic_year TEXT,
    bio TEXT,
    avatar_color VARCHAR(30) DEFAULT '#7D39EB',
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow users to read own profile" ON public.user_profiles;
CREATE POLICY "Allow users to read own profile" ON public.user_profiles
    FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Allow users to insert own profile" ON public.user_profiles;
CREATE POLICY "Allow users to insert own profile" ON public.user_profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Allow users to update own profile" ON public.user_profiles;
CREATE POLICY "Allow users to update own profile" ON public.user_profiles
    FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Allow users to delete own profile" ON public.user_profiles;
CREATE POLICY "Allow users to delete own profile" ON public.user_profiles
    FOR DELETE USING (auth.uid() = id);

-- ====================================================================
-- 12. Trigger tự động khởi tạo hồ sơ (user_profiles) khi có user mới đăng ký
-- ====================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.user_profiles (id, full_name, email, phone, avatar_url)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1), ''),
        NEW.email,
        NEW.raw_user_meta_data ->> 'phone',
        COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', NEW.raw_user_meta_data ->> 'picture', '')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ====================================================================
-- 13. Bảng external_activities (Lập kế hoạch Hoạt động ngoài: NCKH, Cuộc thi, Chứng chỉ...)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.external_activities (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    code VARCHAR(16) NOT NULL,
    name TEXT NOT NULL,
    category VARCHAR(30) NOT NULL DEFAULT 'research',
    participation_mode VARCHAR(20) NOT NULL DEFAULT 'individual',
    status VARCHAR(30) NOT NULL DEFAULT 'active',
    deadline TEXT,
    rounds JSONB NOT NULL DEFAULT '[]'::jsonb,
    organizer TEXT,
    drive_url TEXT,
    reference_url TEXT,
    notes TEXT,
    members JSONB NOT NULL DEFAULT '[]'::jsonb,
    tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.external_activities
    ALTER COLUMN user_id SET DEFAULT auth.uid();
ALTER TABLE public.external_activities
    ADD COLUMN IF NOT EXISTS participation_mode VARCHAR(20) NOT NULL DEFAULT 'individual';
ALTER TABLE public.external_activities
    ADD COLUMN IF NOT EXISTS members JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.external_activities
    ADD COLUMN IF NOT EXISTS rounds JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_external_activities_user_id
    ON public.external_activities (user_id);

ALTER TABLE public.external_activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own external_activities" ON public.external_activities;
CREATE POLICY "Users can read own external_activities" ON public.external_activities
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own external_activities" ON public.external_activities;
CREATE POLICY "Users can insert own external_activities" ON public.external_activities
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own external_activities" ON public.external_activities;
CREATE POLICY "Users can update own external_activities" ON public.external_activities
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own external_activities" ON public.external_activities;
CREATE POLICY "Users can delete own external_activities" ON public.external_activities
    FOR DELETE USING (auth.uid() = user_id);

-- ====================================================================
-- 14. Bảng subject_review_sets (Kho Ôn tập đa môn & tiến độ học tập)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.subject_review_sets (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    subject_id TEXT NOT NULL,
    subject_code VARCHAR(20) NOT NULL,
    subject_name TEXT NOT NULL,
    seed_key TEXT,
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    progress JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.subject_review_sets
    ALTER COLUMN user_id SET DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_subject_review_sets_user_id
    ON public.subject_review_sets (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_subject_review_sets_user_subject
    ON public.subject_review_sets (user_id, subject_id);

ALTER TABLE public.subject_review_sets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own subject_review_sets" ON public.subject_review_sets;
CREATE POLICY "Users can read own subject_review_sets" ON public.subject_review_sets
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own subject_review_sets" ON public.subject_review_sets;
CREATE POLICY "Users can insert own subject_review_sets" ON public.subject_review_sets
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own subject_review_sets" ON public.subject_review_sets;
CREATE POLICY "Users can update own subject_review_sets" ON public.subject_review_sets
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own subject_review_sets" ON public.subject_review_sets;
CREATE POLICY "Users can delete own subject_review_sets" ON public.subject_review_sets
    FOR DELETE USING (auth.uid() = user_id);
