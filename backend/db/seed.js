const bcrypt = require('bcryptjs')
const pool = require('../config/db')

async function seed() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    // 1. System settings
    await client.query(
      `INSERT INTO system_settings (id, current_session, current_semester, admission_session)
       VALUES (1, '2025/2026', 1, '2026/2027')
       ON CONFLICT (id) DO NOTHING`
    )

    // 2. Faculties
    const facultiesData = ['Faculty of Computing', 'Faculty of Engineering']
    const facultyIds = {}
    for (const name of facultiesData) {
      const res = await client.query(
        `INSERT INTO faculties (faculty_name)
         VALUES ($1)
         ON CONFLICT (faculty_name) DO UPDATE SET faculty_name = EXCLUDED.faculty_name
         RETURNING id`,
        [name]
      )
      facultyIds[name] = res.rows[0].id
    }

    // 3. Departments
    const departmentsData = [
      { faculty: 'Faculty of Computing', name: 'Computer Science', code: 'CSC' },
      { faculty: 'Faculty of Computing', name: 'Software Engineering', code: 'SWE' },
      { faculty: 'Faculty of Engineering', name: 'Electrical Engineering', code: 'EEE' }
    ]
    const deptIds = {}
    for (const d of departmentsData) {
      const res = await client.query(
        `INSERT INTO departments (faculty_id, department_name, department_code)
         VALUES ($1, $2, $3)
         ON CONFLICT (department_code) DO UPDATE SET department_name = EXCLUDED.department_name
         RETURNING id`,
        [facultyIds[d.faculty], d.name, d.code]
      )
      deptIds[d.code] = res.rows[0].id
    }

    // 4. Programs
    const programsData = [
      { dept: 'CSC', name: 'B.Sc. Computer Science', degree: 'B.Sc.', duration: 4 },
      { dept: 'SWE', name: 'B.Sc. Software Engineering', degree: 'B.Sc.', duration: 4 },
      { dept: 'EEE', name: 'B.Eng. Electrical Engineering', degree: 'B.Eng.', duration: 5 }
    ]
    const programIds = {}
    for (const p of programsData) {
      const res = await client.query(
        `INSERT INTO programs (department_id, program_name, degree, duration)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (department_id, program_name) DO UPDATE SET degree = EXCLUDED.degree
         RETURNING id`,
        [deptIds[p.dept], p.name, p.degree, p.duration]
      )
      programIds[p.dept] = res.rows[0].id
    }

    // 5. Helper to upsert demo user
    const upsertUser = async ({ full_name, email, phone, password, role, first_login = false }) => {
      const existing = await client.query('SELECT id FROM users WHERE email = $1', [email])
      if (existing.rows.length > 0) return existing.rows[0].id

      const passwordHash = await bcrypt.hash(password, 10)
      const inserted = await client.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role, is_active, first_login)
         VALUES ($1, $2, $3, $4, $5, true, $6)
         RETURNING id`,
        [full_name, email, phone, passwordHash, role, first_login]
      )
      return inserted.rows[0].id
    }

    // Demo Admin
    const adminUserId = await upsertUser({
      full_name: 'Portal Administrator',
      email: 'admin@university.edu.ng',
      phone: '08000000001',
      password: 'Password123!',
      role: 'admin'
    })
    await client.query(
      `INSERT INTO admins (user_id, admin_id, office, access_level)
       VALUES ($1, 'ADMIN/2026/001', 'MIS Directorate', 'super')
       ON CONFLICT (admin_id) DO NOTHING`,
      [adminUserId]
    )

    // Demo HOD
    const hodUserId = await upsertUser({
      full_name: 'Dr. Amina Bello',
      email: 'hod.csc@university.edu.ng',
      phone: '08000000002',
      password: 'Password123!',
      role: 'hod'
    })
    await client.query(
      `INSERT INTO staff (user_id, staff_id, department, faculty, rank, qualification)
       VALUES ($1, 'STAFF/2020/001', 'Computer Science', 'Faculty of Computing', 'Associate Professor', 'Ph.D.')
       ON CONFLICT (staff_id) DO NOTHING`,
      [hodUserId]
    )

    // Demo Lecturer
    const lecturerUserId = await upsertUser({
      full_name: 'Mr. Chinedu Okafor',
      email: 'lecturer.csc@university.edu.ng',
      phone: '08000000003',
      password: 'Password123!',
      role: 'lecturer'
    })
    await client.query(
      `INSERT INTO staff (user_id, staff_id, department, faculty, rank, qualification)
       VALUES ($1, 'STAFF/2022/042', 'Computer Science', 'Faculty of Computing', 'Lecturer I', 'M.Sc.')
       ON CONFLICT (staff_id) DO NOTHING`,
      [lecturerUserId]
    )

    // Demo Student (300L Computer Science)
    const studentUserId = await upsertUser({
      full_name: 'Usman Ibrahim',
      email: 'student.csc@university.edu.ng',
      phone: '08000000004',
      password: 'Password123!',
      role: 'student'
    })
    const studentRes = await client.query(
      `INSERT INTO students (
         user_id, matric_no, faculty_id, department_id, program_id,
         level, cgpa, academic_status, state, lga, address, admission_session
       )
       VALUES ($1, 'CSC/2023/001', $2, $3, $4, 300, 4.25, 'Good Standing', 'Kano', 'Nassarawa', 'Campus Hostel B', '2023/2024')
       ON CONFLICT (matric_no) DO UPDATE SET level = EXCLUDED.level
       RETURNING id`,
      [
        studentUserId,
        facultyIds['Faculty of Computing'],
        deptIds.CSC,
        programIds.CSC
      ]
    )
    const studentId = studentRes.rows[0].id

    // 6. Courses (300L CSC + General Studies)
    const coursesData = [
      { code: 'CSC301', title: 'Data Structures & Algorithms', units: 3, level: 300, dept: 'Computer Science', compulsory: true, semester: 1 },
      { code: 'CSC303', title: 'Database Management Systems', units: 3, level: 300, dept: 'Computer Science', compulsory: true, semester: 1 },
      { code: 'CSC305', title: 'Operating Systems', units: 3, level: 300, dept: 'Computer Science', compulsory: true, semester: 1 },
      { code: 'CSC307', title: 'Computer Architecture', units: 3, level: 300, dept: 'Computer Science', compulsory: true, semester: 1 },
      { code: 'CSC309', title: 'Software Engineering Principles', units: 3, level: 300, dept: 'Computer Science', compulsory: true, semester: 1 },
      { code: 'CSC311', title: 'Object-Oriented Programming', units: 3, level: 300, dept: 'Computer Science', compulsory: true, semester: 1 },
      { code: 'CSC313', title: 'Web Application Development', units: 3, level: 300, dept: 'Computer Science', compulsory: false, semester: 1 },
      { code: 'CSC315', title: 'Discrete Mathematics II', units: 3, level: 300, dept: 'Computer Science', compulsory: false, semester: 1 },
      { code: 'GST301', title: 'Entrepreneurship Studies', units: 2, level: 300, dept: 'General Studies', compulsory: true, semester: 1 },
      { code: 'CSC201', title: 'Introduction to Programming II', units: 3, level: 200, dept: 'Computer Science', compulsory: true, semester: 1 },
      { code: 'CSC101', title: 'Introduction to Computer Science', units: 3, level: 100, dept: 'Computer Science', compulsory: true, semester: 1 }
    ]

    const courseIds = {}
    for (const c of coursesData) {
      const res = await client.query(
        `INSERT INTO courses (code, title, credit_units, level, department, is_compulsory, semester)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title
         RETURNING id`,
        [c.code, c.title, c.units, c.level, c.dept, c.compulsory, c.semester]
      )
      courseIds[c.code] = res.rows[0].id
    }

    // 7. Sample Course Registrations for Demo Student (2025/2026 Sem 1)
    for (const code of ['CSC301', 'CSC303', 'CSC305', 'CSC307', 'CSC309', 'CSC311', 'CSC313', 'GST301']) {
      await client.query(
        `INSERT INTO course_registrations (student_id, course_id, session, semester)
         VALUES ($1, $2, '2025/2026', 1)
         ON CONFLICT (student_id, course_id, session) DO NOTHING`,
        [studentId, courseIds[code]]
      )
    }

    // 8. Fee Structures (2025/2026)
    const feesData = [
      { level: 300, session: '2025/2026', dept: null, type: 'Tuition Fee', amount: 85000, compulsory: true },
      { level: 300, session: '2025/2026', dept: null, type: 'Portal & ICT Fee', amount: 15000, compulsory: true },
      { level: 300, session: '2025/2026', dept: null, type: 'Library Fee', amount: 5000, compulsory: true },
      { level: 300, session: '2025/2026', dept: 'Computer Science', type: 'Laboratory Fee', amount: 10000, compulsory: true }
    ]

    for (const f of feesData) {
      await client.query(
        `INSERT INTO fee_structures (level, session, department, fee_type, amount, is_compulsory)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (level, session, COALESCE(department, ''), fee_type) DO NOTHING`,
        [f.level, f.session, f.dept, f.type, f.amount, f.compulsory]
      )
    }

    // 9. Sample Approved Result (2024/2025 Sem 1) so ResultsPage shows data right away
    await client.query(
      `INSERT INTO results (
         student_id, course_id, session, semester, ca_score, exam_score, total_score,
         grade, grade_point, submitted_by, approved_by, status
       )
       VALUES ($1, $2, '2024/2025', 1, 25, 55, 80, 'A', 5.0, $3, $4, 'approved')
       ON CONFLICT (student_id, course_id, session, semester) DO NOTHING`,
      [studentId, courseIds.CSC201, lecturerUserId, hodUserId]
    )

    await client.query('COMMIT')
    console.log('Seed completed successfully!')
    console.log('Demo logins (password: Password123!):')
    console.log('  Student:  CSC/2023/001')
    console.log('  Lecturer: STAFF/2022/042')
    console.log('  HOD:      STAFF/2020/001')
    console.log('  Admin:    ADMIN/2026/001')
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Seed failed:', err)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

seed()
