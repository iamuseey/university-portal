const express = require('express')
const router = express.Router()

const { auth, requireRole } = require('../middleware/authMiddleware')

const {
  studentLogin,
  staffLogin,
  adminLogin,

  getFaculties,
  getDepartments,
  getPrograms,

  getAllStudents,
  toggleStudentStatus,
  addStudent,
  changePassword
} = require('../controllers/authController')

// Dropdown data routes - authenticated users only
router.get('/faculties', auth, getFaculties)
router.get('/departments/:faculty_id', auth, getDepartments)
router.get('/programs/:department_id', auth, getPrograms)

// Public login routes
router.post('/student/login', studentLogin)
router.post('/staff/login', staffLogin)
router.post('/admin/login', adminLogin)

// Authenticated user routes
router.post('/change-password', auth, changePassword)

// Admin-only student management routes
router.get('/students', auth, requireRole('admin'), getAllStudents)
router.post('/students/create', auth, requireRole('admin'), addStudent)
router.post('/students/toggle', auth, requireRole('admin'), toggleStudentStatus)

module.exports = router