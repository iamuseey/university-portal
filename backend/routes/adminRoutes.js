const express = require('express')
const router = express.Router()

const { auth, requireRole } = require('../middleware/authMiddleware')
const {
  getAllDepartments,
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getFees,
  createFee,
  updateFee,
  deleteFee,
  getStaff,
  createStaff,
  updateStaff,
  toggleStaffStatus
} = require('../controllers/adminController')

// All /api/admin endpoints require an authenticated admin
router.use(auth, requireRole('admin'))

router.get('/departments', getAllDepartments)

router.get('/courses', getCourses)
router.post('/courses', createCourse)
router.put('/courses/:id', updateCourse)
router.delete('/courses/:id', deleteCourse)

router.get('/fees', getFees)
router.post('/fees', createFee)
router.put('/fees/:id', updateFee)
router.delete('/fees/:id', deleteFee)

router.get('/staff', getStaff)
router.post('/staff', createStaff)
router.put('/staff/:id', updateStaff)
router.post('/staff/toggle', toggleStaffStatus)

module.exports = router
