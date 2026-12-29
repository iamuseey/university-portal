const express = require('express')
const router = express.Router()

const { auth, requireRole, STAFF_ROLES } = require('../middleware/authMiddleware')
const {
  getStudentDashboard,
  getStaffDashboard,
  getAdminDashboard
} = require('../controllers/dashboardController')

router.get('/student', auth, requireRole('student'), getStudentDashboard)
router.get('/staff', auth, requireRole(...STAFF_ROLES), getStaffDashboard)
router.get('/admin', auth, requireRole('admin'), getAdminDashboard)

module.exports = router
