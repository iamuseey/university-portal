const express = require('express')
const router = express.Router()

const { auth, requireRole, HOD_ROLES } = require('../middleware/authMiddleware')
const {
  getDepartmentStudents,
  getDepartmentLecturers
} = require('../controllers/hodController')

router.use(auth, requireRole(...HOD_ROLES))

router.get('/students', getDepartmentStudents)
router.get('/lecturers', getDepartmentLecturers)

module.exports = router
