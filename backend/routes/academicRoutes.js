const express = require('express')
const router = express.Router()

const { auth } = require('../middleware/authMiddleware')

const {
  getFaculties,
  getDepartments,
  getPrograms
} = require('../controllers/academicController')

router.get('/faculties', auth, getFaculties)

router.get('/departments/:facultyId', auth, getDepartments)

router.get('/programs/:departmentId', auth, getPrograms)

module.exports = router