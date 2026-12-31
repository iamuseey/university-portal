const express = require('express')
const router = express.Router()

const { auth, requireRole } = require('../middleware/authMiddleware')

const {
  studentLogin,
  staffLogin,
  adminLogin,
  getAllStudents,
  toggleStudentStatus,
  addStudent,
  changePassword
} = require('../controllers/authController')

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