-- University Portal PostgreSQL Schema
-- Run with: psql "$DATABASE_URL" -f backend/db/schema.sql

CREATE TABLE IF NOT EXISTS faculties (
  id SERIAL PRIMARY KEY,
  faculty_name VARCHAR(150) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  faculty_id INTEGER NOT NULL REFERENCES faculties(id) ON DELETE RESTRICT,
  department_name VARCHAR(150) NOT NULL,
  department_code VARCHAR(20) NOT NULL UNIQUE,
  UNIQUE (faculty_id, department_name)
);

CREATE TABLE IF NOT EXISTS programs (
  id SERIAL PRIMARY KEY,
  department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  program_name VARCHAR(150) NOT NULL,
  degree VARCHAR(50) NOT NULL DEFAULT 'B.Sc.',
  duration INTEGER NOT NULL DEFAULT 4 CHECK (duration BETWEEN 1 AND 7),
  UNIQUE (department_id, program_name)
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(30),
  password_hash TEXT NOT NULL,
  role VARCHAR(30) NOT NULL CHECK (role IN ('student', 'staff', 'lecturer', 'hod', 'dean', 'bursar', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  first_login BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  matric_no VARCHAR(50) NOT NULL UNIQUE,
  faculty_id INTEGER NOT NULL REFERENCES faculties(id) ON DELETE RESTRICT,
  department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE RESTRICT,
  level INTEGER NOT NULL CHECK (level IN (100, 200, 300, 400, 500, 600)),
  cgpa NUMERIC(3, 2) NOT NULL DEFAULT 0.00 CHECK (cgpa BETWEEN 0.00 AND 5.00),
  academic_status VARCHAR(50) NOT NULL DEFAULT 'Good Standing',
  state VARCHAR(100),
  lga VARCHAR(100),
  address TEXT,
  admission_session VARCHAR(20) NOT NULL
);

CREATE TABLE IF NOT EXISTS staff (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  staff_id VARCHAR(50) NOT NULL UNIQUE,
  department VARCHAR(150) NOT NULL,
  faculty VARCHAR(150) NOT NULL,
  rank VARCHAR(100),
  qualification VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  admin_id VARCHAR(50) NOT NULL UNIQUE,
  office VARCHAR(150),
  access_level VARCHAR(50) NOT NULL DEFAULT 'standard'
);

CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  credit_units INTEGER NOT NULL CHECK (credit_units BETWEEN 1 AND 12),
  level INTEGER NOT NULL CHECK (level IN (100, 200, 300, 400, 500, 600)),
  department VARCHAR(150) NOT NULL,
  is_compulsory BOOLEAN NOT NULL DEFAULT TRUE,
  semester INTEGER CHECK (semester IN (1, 2))
);

CREATE TABLE IF NOT EXISTS course_registrations (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  session VARCHAR(20) NOT NULL,
  semester INTEGER NOT NULL CHECK (semester IN (1, 2)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, course_id, session)
);

CREATE TABLE IF NOT EXISTS registration_status (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  session VARCHAR(20) NOT NULL,
  semester INTEGER NOT NULL CHECK (semester IN (1, 2)),
  total_units INTEGER NOT NULL DEFAULT 0,
  is_submitted BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_at TIMESTAMPTZ,
  UNIQUE (student_id, session, semester)
);

CREATE TABLE IF NOT EXISTS fee_structures (
  id SERIAL PRIMARY KEY,
  level INTEGER NOT NULL CHECK (level IN (100, 200, 300, 400, 500, 600)),
  session VARCHAR(20) NOT NULL,
  department VARCHAR(150),
  fee_type VARCHAR(120) NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  is_compulsory BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_fee_structures_unique
  ON fee_structures (level, session, COALESCE(department, ''), fee_type);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  session VARCHAR(20) NOT NULL,
  fee_type VARCHAR(120) NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  remita_rrr VARCHAR(50) NOT NULL UNIQUE,
  payment_method VARCHAR(50),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS results (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  session VARCHAR(20) NOT NULL,
  semester INTEGER NOT NULL CHECK (semester IN (1, 2)),
  ca_score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (ca_score BETWEEN 0 AND 30),
  exam_score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (exam_score BETWEEN 0 AND 70),
  total_score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (total_score BETWEEN 0 AND 100),
  grade CHAR(1) NOT NULL CHECK (grade IN ('A', 'B', 'C', 'D', 'F')),
  grade_point NUMERIC(2, 1) NOT NULL CHECK (grade_point BETWEEN 0.0 AND 5.0),
  submitted_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, course_id, session, semester)
);

CREATE TABLE IF NOT EXISTS siwes (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
  company_name VARCHAR(200),
  company_address TEXT,
  supervisor_name VARCHAR(150),
  supervisor_phone VARCHAR(30),
  supervisor_email VARCHAR(150),
  start_date DATE,
  end_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS siwes_weekly_logs (
  id SERIAL PRIMARY KEY,
  siwes_id INTEGER NOT NULL REFERENCES siwes(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL CHECK (week_number BETWEEN 1 AND 52),
  activities TEXT NOT NULL,
  skills_learned TEXT,
  challenges TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (siwes_id, week_number)
);

CREATE TABLE IF NOT EXISTS system_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  current_session VARCHAR(20) NOT NULL DEFAULT '2025/2026',
  current_semester INTEGER NOT NULL DEFAULT 1 CHECK (current_semester IN (1, 2)),
  admission_session VARCHAR(20) NOT NULL DEFAULT '2026/2027',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO system_settings (id, current_session, current_semester, admission_session)
VALUES (1, '2025/2026', 1, '2026/2027')
ON CONFLICT (id) DO NOTHING;

-- Helpful indexes for common queries
CREATE INDEX IF NOT EXISTS idx_students_department ON students(department_id);
CREATE INDEX IF NOT EXISTS idx_students_level ON students(level);
CREATE INDEX IF NOT EXISTS idx_courses_level_dept ON courses(level, department);
CREATE INDEX IF NOT EXISTS idx_course_regs_student_session ON course_registrations(student_id, session, semester);
CREATE INDEX IF NOT EXISTS idx_payments_student_session ON payments(student_id, session);
CREATE INDEX IF NOT EXISTS idx_results_course_session ON results(course_id, session, semester);
CREATE INDEX IF NOT EXISTS idx_results_student_session ON results(student_id, session, semester);
