import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { staffLinks, hodLinks, adminLinks } from '../links'

function AccountProfile({ portalType }) {
  const isAdmin = portalType === 'admin'
  const isHod = portalType === 'hod'
  const storageKey = isAdmin ? 'admin' : 'staff'
  const loginPath = isAdmin ? '/admin/login' : '/staff/login'
  const links = isAdmin ? adminLinks : isHod ? hodLinks : staffLinks
  const navbarRole = isAdmin ? 'admin' : isHod ? 'hod' : 'staff'

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey))
    } catch {
      return null
    }
  })
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) {
      navigate(loginPath)
    }
  }, [navigate, user, loginPath])

  if (!user) return null

  const fields = isAdmin
    ? [
        { label: 'Full Name', value: user.full_name },
        { label: 'Admin ID', value: user.admin_id },
        { label: 'Office', value: user.office || '—' },
        { label: 'Access Level', value: user.access_level || '—' },
        { label: 'Role', value: user.role },
        { label: 'Member Since', value: user.created_at ? new Date(user.created_at).toLocaleDateString() : '—' }
      ]
    : [
        { label: 'Full Name', value: user.full_name },
        { label: 'Staff ID', value: user.staff_id },
        { label: 'Faculty', value: user.faculty || '—' },
        { label: 'Department', value: user.department || '—' },
        { label: 'Rank', value: user.rank || '—' },
        { label: 'Qualification', value: user.qualification || '—' },
        { label: 'Role', value: user.role },
        { label: 'Member Since', value: user.created_at ? new Date(user.created_at).toLocaleDateString() : '—' }
      ]

  const accentBg = isAdmin ? 'bg-gray-900' : isHod ? 'bg-orange-700' : 'bg-green-700'

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar role={navbarRole} user={user.full_name} links={links} />

      <div className="p-6 max-w-3xl mx-auto">
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className={`${accentBg} text-white p-6 flex items-center gap-4`}>
            <div className="text-5xl">{isAdmin ? '🛡️' : isHod ? '👨‍💼' : '👨‍🏫'}</div>
            <div>
              <h1 className="text-2xl font-bold">{user.full_name}</h1>
              <p className="text-sm opacity-80 capitalize">
                {isAdmin ? user.admin_id : user.staff_id} • {user.role}
              </p>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {fields.map((field) => (
                <div key={field.label} className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {field.label}
                  </p>
                  <p className="text-sm font-semibold text-gray-800 mt-1 capitalize">
                    {field.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex justify-end border-t pt-4">
              <button
                onClick={() => navigate('/change-password')}
                className={`${accentBg} text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:opacity-90 transition`}
              >
                Change Password
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AccountProfile
