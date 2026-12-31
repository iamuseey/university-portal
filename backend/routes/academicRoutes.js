const express = require('express')
const router = express.Router()

const { auth, requireRole } = require('../middleware/authMiddleware')

const {
  getCurrentSettings,
  updateCurrentSettings,
  getFaculties,
  getDepartments,
  getPrograms,
  generateMatricNumber
} = require('../controllers/academicController')

router.get('/current', auth, getCurrentSettings)
router.put('/current', auth, requireRole('admin'), updateCurrentSettings)

router.get('/faculties', auth, getFaculties)
router.get('/departments/:facultyId', auth, getDepartments)
router.get('/programs/:departmentId', auth, getPrograms)

router.get('/generate-matric', auth, requireRole('admin'), generateMatricNumber)

module.exports = router