import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom'
import StudentLogin from './pages/StudentLogin'
import StaffLogin from './pages/StaffLogin'
import AdminLogin from './pages/AdminLogin'
import StudentDashboard from './pages/StudentDashboard'
import StaffDashboard from './pages/StaffDashboard'
import AdminDashboard from './pages/AdminDashboard'
import HODDashboard from './pages/HODDashboard'
import HODResultsApproval from './pages/HODResultsApproval'
import HODStudents from './pages/HODStudents'
import HODLecturers from './pages/HODLecturers'
import CourseRegistration from './pages/CourseRegistration'
import FeePayment from './pages/FeePayment'
import ResultsPage from './pages/ResultsPage'
import ExamCard from './pages/ExamCard'
import ScoreEntry from './pages/ScoreEntry'
import ClassList from './pages/ClassList'
import StaffResultsStatus from './pages/StaffResultsStatus'
import StudentManagement from './pages/StudentManagement'
import SIWESPage from './pages/SIWESPage'
import StudentProfile from './pages/StudentProfile'
import AccountProfile from './pages/AccountProfile'
import AddStudent from './pages/AddStudent'
import AdminSettings from './pages/AdminSettings'
import AdminCourses from './pages/AdminCourses'
import AdminFees from './pages/AdminFees'
import AdminStaff from './pages/AdminStaff'
import ChangePassword from './pages/ChangePassword'
import ProtectedRoute from './ProtectedRoute'
import { STAFF_ROLES, HOD_ROLES } from './api'

function NotFound() {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="bg-white rounded-xl shadow p-8 text-center max-w-md w-full">
        <p className="text-5xl mb-3">404</p>
        <h1 className="text-xl font-bold text-gray-800 mb-2">Page Not Found</h1>
        <p className="text-sm text-gray-500 mb-6">
          This page does not exist or has not been implemented yet.
        </p>
        <Link
          to="/login"
          className="inline-block bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-800 transition"
        >
          Back to Portal
        </Link>
      </div>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<StudentLogin />} />
        <Route path="/staff/login" element={<StaffLogin />} />
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Change Password (any authenticated user) */}
        <Route path="/change-password" element={
          <ProtectedRoute>
            <ChangePassword />
          </ProtectedRoute>
        } />

        {/* Student Routes */}
        <Route path="/student/dashboard" element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentDashboard />
          </ProtectedRoute>
        } />
        <Route path="/student/profile" element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentProfile />
          </ProtectedRoute>
        } />
        <Route path="/student/courses" element={
          <ProtectedRoute allowedRoles={['student']}>
            <CourseRegistration />
          </ProtectedRoute>
        } />
        <Route path="/student/courses/add" element={
          <ProtectedRoute allowedRoles={['student']}>
            <CourseRegistration />
          </ProtectedRoute>
        } />
        <Route path="/student/courses/drop" element={
          <ProtectedRoute allowedRoles={['student']}>
            <CourseRegistration />
          </ProtectedRoute>
        } />
        <Route path="/student/fees" element={
          <ProtectedRoute allowedRoles={['student']}>
            <FeePayment />
          </ProtectedRoute>
        } />
        <Route path="/student/results" element={
          <ProtectedRoute allowedRoles={['student']}>
            <ResultsPage />
          </ProtectedRoute>
        } />
        <Route path="/student/examcard" element={
          <ProtectedRoute allowedRoles={['student']}>
            <ExamCard />
          </ProtectedRoute>
        } />
        <Route path="/student/siwes" element={
          <ProtectedRoute allowedRoles={['student']}>
            <SIWESPage />
          </ProtectedRoute>
        } />

        {/* Staff Routes */}
        <Route path="/staff/dashboard" element={
          <ProtectedRoute allowedRoles={STAFF_ROLES}>
            <StaffDashboard />
          </ProtectedRoute>
        } />
        <Route path="/staff/scores" element={
          <ProtectedRoute allowedRoles={STAFF_ROLES}>
            <ScoreEntry />
          </ProtectedRoute>
        } />
        <Route path="/staff/classlist" element={
          <ProtectedRoute allowedRoles={STAFF_ROLES}>
            <ClassList />
          </ProtectedRoute>
        } />
        <Route path="/staff/results" element={
          <ProtectedRoute allowedRoles={STAFF_ROLES}>
            <StaffResultsStatus />
          </ProtectedRoute>
        } />
        <Route path="/staff/profile" element={
          <ProtectedRoute allowedRoles={STAFF_ROLES}>
            <AccountProfile portalType="staff" />
          </ProtectedRoute>
        } />

        {/* HOD Routes */}
        <Route path="/hod/dashboard" element={
          <ProtectedRoute allowedRoles={HOD_ROLES}>
            <HODDashboard />
          </ProtectedRoute>
        } />
        <Route path="/hod/results" element={
          <ProtectedRoute allowedRoles={HOD_ROLES}>
            <HODResultsApproval />
          </ProtectedRoute>
        } />
        <Route path="/hod/students" element={
          <ProtectedRoute allowedRoles={HOD_ROLES}>
            <HODStudents />
          </ProtectedRoute>
        } />
        <Route path="/hod/lecturers" element={
          <ProtectedRoute allowedRoles={HOD_ROLES}>
            <HODLecturers />
          </ProtectedRoute>
        } />
        <Route path="/hod/profile" element={
          <ProtectedRoute allowedRoles={HOD_ROLES}>
            <AccountProfile portalType="hod" />
          </ProtectedRoute>
        } />

        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/admin/students" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <StudentManagement />
          </ProtectedRoute>
        } />
        <Route path="/admin/staff" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminStaff />
          </ProtectedRoute>
        } />
        <Route path="/admin/add-student" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AddStudent />
          </ProtectedRoute>
        } />
        <Route path="/admin/courses" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminCourses />
          </ProtectedRoute>
        } />
        <Route path="/admin/results" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <HODResultsApproval isAdminPortal />
          </ProtectedRoute>
        } />
        <Route path="/admin/fees" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminFees />
          </ProtectedRoute>
        } />
        <Route path="/admin/settings" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminSettings />
          </ProtectedRoute>
        } />
        <Route path="/admin/profile" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AccountProfile portalType="admin" />
          </ProtectedRoute>
        } />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App