const express = require('express')
const router = express.Router()

const { auth, requireRole } = require('../middleware/authMiddleware')

const {
  getFaculties,
  getDepartments,
  getPrograms,
  generateMatricNumber
} = require('../controllers/setupController')

router.get('/faculties', auth, getFaculties)

router.get('/departments/:facultyId', auth, getDepartments)

router.get('/programs/:departmentId', auth, getPrograms)

router.get('/generate-matric', auth, requireRole('admin'), generateMatricNumber)

module.exports = router