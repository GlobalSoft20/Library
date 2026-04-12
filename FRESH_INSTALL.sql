-- Library Management System - Fresh Setup
-- This migration drops all existing tables and creates new ones with proper RLS policies

-- Drop existing tables (in reverse dependency order)
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS book_reservations CASCADE;
DROP TABLE IF EXISTS fines CASCADE;
DROP TABLE IF EXISTS return_records CASCADE;
DROP TABLE IF EXISTS borrowing_records CASCADE;
DROP TABLE IF EXISTS books CASCADE;
DROP TABLE IF EXISTS teachers CASCADE;
DROP TABLE IF EXISTS staff CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS classes CASCADE;
DROP TABLE IF EXISTS levels CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS school_info CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Start fresh with new schema

-- 1. Users table with role-based access
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'librarian', 'assistant')),
  phone TEXT,
  address TEXT,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. School Information table
CREATE TABLE school_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_name TEXT NOT NULL,
  school_code TEXT UNIQUE,
  location TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  principal_name TEXT,
  librarian_name TEXT,
  established_year INTEGER,
  logo_url TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Departments table
CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Levels table
CREATE TABLE levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Classes table
CREATE TABLE classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  level_id UUID NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Students table
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  admission_number TEXT UNIQUE,
  email TEXT,
  phone TEXT,
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  level_id UUID REFERENCES levels(id) ON DELETE SET NULL,
  class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
  class_level TEXT,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('Male', 'Female', 'Other')),
  address TEXT,
  parent_phone TEXT,
  profile_picture TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Staff table
CREATE TABLE staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  position TEXT NOT NULL,
  department TEXT,
  date_of_joining DATE,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('Male', 'Female', 'Other')),
  address TEXT,
  profile_picture TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7b. Teachers table (dedicated table for classroom teachers)
CREATE TABLE teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  subject TEXT,
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  qualification TEXT,
  date_of_joining DATE,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('Male', 'Female', 'Other')),
  address TEXT,
  profile_picture TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Books table with availability tracking
CREATE TABLE books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  isbn TEXT UNIQUE,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  publisher TEXT,
  publication_year INTEGER,
  category TEXT NOT NULL,
  description TEXT,
  total_copies INTEGER NOT NULL CHECK (total_copies > 0),
  available_copies INTEGER NOT NULL DEFAULT 0,
  cover_url TEXT,
  location_shelf TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Borrowing records table
CREATE TABLE borrowing_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
  student_id UUID REFERENCES students(id) ON DELETE SET NULL,
  teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  staff_id UUID REFERENCES staff(id) ON DELETE SET NULL,
  borrowed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  borrow_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  due_date DATE NOT NULL,
  expected_return_date DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'returned', 'overdue', 'lost')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Return records table
CREATE TABLE return_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  borrowing_id UUID NOT NULL REFERENCES borrowing_records(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
  student_id UUID REFERENCES students(id) ON DELETE SET NULL,
  teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  staff_id UUID REFERENCES staff(id) ON DELETE SET NULL,
  return_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  returned_by UUID REFERENCES users(id) ON DELETE SET NULL,
  book_condition TEXT CHECK (book_condition IN ('good', 'fair', 'damaged', 'lost')),
  fine_amount DECIMAL(10, 2) DEFAULT 0,
  fine_paid BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Activity logs table - tracks all changes
CREATE TABLE activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action_type TEXT NOT NULL CHECK (action_type IN (
    'book_added', 'book_updated', 'book_deleted',
    'borrow_created', 'return_created',
    'student_added', 'student_updated', 'student_deleted',
    'teacher_added', 'teacher_updated', 'teacher_deleted',
    'staff_added', 'staff_updated', 'staff_deleted',
    'user_added', 'user_updated', 'user_deleted',
    'school_info_updated', 'department_added', 'level_added', 'class_added'
  )),
  table_name TEXT NOT NULL,
  record_id UUID,
  old_data JSONB,
  new_data JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. Fine records table
CREATE TABLE fines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  borrowing_id UUID REFERENCES borrowing_records(id) ON DELETE SET NULL,
  student_id UUID REFERENCES students(id) ON DELETE SET NULL,
  staff_id UUID REFERENCES staff(id) ON DELETE SET NULL,
  amount DECIMAL(10, 2) NOT NULL,
  reason TEXT NOT NULL,
  paid BOOLEAN DEFAULT false,
  paid_date TIMESTAMP WITH TIME ZONE,
  paid_by UUID REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 13. Book reservations table
CREATE TABLE book_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE SET NULL,
  staff_id UUID REFERENCES staff(id) ON DELETE SET NULL,
  reserved_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  reservation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'fulfilled', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS (Row Level Security)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
ALTER TABLE borrowing_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE return_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE fines ENABLE ROW LEVEL SECURITY;
ALTER TABLE book_reservations ENABLE ROW LEVEL SECURITY;

-- Create helper functions for RLS policies (avoiding recursion)
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM users WHERE id = auth.uid();
$$;

-- For now, allow authenticated users to manage departments (role checking in app layer)
-- This avoids the RLS recursion issue

-- Create RLS Policies (Allow authenticated users to perform operations)

-- Users table policies
CREATE POLICY "Users can view their own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Authenticated users can manage users" ON users
  FOR ALL USING (auth.role() = 'authenticated');

-- School info policies
CREATE POLICY "Authenticated users can view school info" ON school_info
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage school info" ON school_info
  FOR ALL USING (auth.role() = 'authenticated');

-- Departments policies
CREATE POLICY "Authenticated users can view departments" ON departments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage departments" ON departments
  FOR ALL USING (auth.role() = 'authenticated');

-- Levels policies
CREATE POLICY "Authenticated users can view levels" ON levels
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage levels" ON levels
  FOR ALL USING (auth.role() = 'authenticated');

-- Classes policies
CREATE POLICY "Authenticated users can view classes" ON classes
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage classes" ON classes
  FOR ALL USING (auth.role() = 'authenticated');

-- Students policies
CREATE POLICY "Authenticated users can view students" ON students
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage students" ON students
  FOR ALL USING (auth.role() = 'authenticated');

-- Staff policies
CREATE POLICY "Authenticated users can view staff" ON staff
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage staff" ON staff
  FOR ALL USING (auth.role() = 'authenticated');

-- Teachers policies
CREATE POLICY "Authenticated users can view teachers" ON teachers
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage teachers" ON teachers
  FOR ALL USING (auth.role() = 'authenticated');

-- Books policies
CREATE POLICY "Authenticated users can view books" ON books
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage books" ON books
  FOR ALL USING (auth.role() = 'authenticated');

-- Borrowing records policies
CREATE POLICY "Authenticated users can view borrowing records" ON borrowing_records
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage borrowing records" ON borrowing_records
  FOR ALL USING (auth.role() = 'authenticated');

-- Return records policies
CREATE POLICY "Authenticated users can view return records" ON return_records
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage return records" ON return_records
  FOR ALL USING (auth.role() = 'authenticated');

-- Activity logs policies
CREATE POLICY "Authenticated users can view activity logs" ON activity_logs
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage activity logs" ON activity_logs
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "System can insert activity logs" ON activity_logs
  FOR INSERT WITH CHECK (true);

-- Fines policies
CREATE POLICY "Authenticated users can view fines" ON fines
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage fines" ON fines
  FOR ALL USING (auth.role() = 'authenticated');

-- Book reservations policies
CREATE POLICY "Authenticated users can view book reservations" ON book_reservations
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage book reservations" ON book_reservations
  FOR ALL USING (auth.role() = 'authenticated');

-- Create indexes for better query performance
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_departments_name ON departments(name);
CREATE INDEX idx_levels_department ON levels(department_id);
CREATE INDEX idx_classes_level ON classes(level_id);
CREATE INDEX idx_students_admission ON students(admission_number);
CREATE INDEX idx_students_is_active ON students(is_active);
CREATE INDEX idx_staff_staff_id ON staff(staff_id);
CREATE INDEX idx_staff_is_active ON staff(is_active);
CREATE INDEX idx_teachers_teacher_id ON teachers(teacher_id);
CREATE INDEX idx_teachers_department ON teachers(department_id);
CREATE INDEX idx_teachers_is_active ON teachers(is_active);
CREATE INDEX idx_books_category ON books(category);
CREATE INDEX idx_books_isbn ON books(isbn);
CREATE INDEX idx_books_is_active ON books(is_active);
CREATE INDEX idx_borrowing_student ON borrowing_records(student_id);
CREATE INDEX idx_borrowing_teacher ON borrowing_records(teacher_id);
CREATE INDEX idx_borrowing_staff ON borrowing_records(staff_id);
CREATE INDEX idx_borrowing_book ON borrowing_records(book_id);
CREATE INDEX idx_borrowing_status ON borrowing_records(status);
CREATE INDEX idx_borrowing_due_date ON borrowing_records(due_date);
CREATE INDEX idx_returns_borrowing ON return_records(borrowing_id);
CREATE INDEX idx_activity_user ON activity_logs(user_id);
CREATE INDEX idx_activity_type ON activity_logs(action_type);
CREATE INDEX idx_activity_table ON activity_logs(table_name);
CREATE INDEX idx_activity_date ON activity_logs(created_at DESC);

-- Create a public view for teachers (cacheable)
CREATE OR REPLACE VIEW public.teachers_view AS
SELECT 
  id,
  teacher_id,
  full_name,
  email,
  phone,
  subject,
  department_id,
  qualification,
  date_of_joining,
  date_of_birth,
  gender,
  address,
  profile_picture,
  is_active,
  created_at,
  updated_at
FROM public.teachers
WHERE is_active = true
ORDER BY full_name;

-- Grant permissions on the view
GRANT SELECT ON public.teachers_view TO authenticated;
GRANT SELECT ON public.teachers_view TO anon;
