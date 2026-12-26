import { Navigate, Route, Routes } from 'react-router-dom'
import DashboardLayout from '../components/layout/DashboardLayout'
import ProtectedRoute from '../components/common/ProtectedRoute'
import { useAuth } from '../context/AuthContext'
import { DASHBOARD_HOME } from '../utils/format'

// Shared
import NotificationsPage from '../pages/shared/NotificationsPage'
import ProfilePage from '../pages/shared/ProfilePage'

// Donor
import DonorDashboard from '../pages/donor/DonorDashboard'
import AddDonation from '../pages/donor/AddDonation'
import MyDonations from '../pages/donor/MyDonations'
import DonationRequests from '../pages/donor/DonationRequests'

// Recipient
import RecipientDashboard from '../pages/recipient/RecipientDashboard'
import DiscoverFood from '../pages/recipient/DiscoverFood'
import MyRequests from '../pages/recipient/MyRequests'

// Volunteer
import VolunteerDashboard from '../pages/volunteer/VolunteerDashboard'
import AvailableTasks from '../pages/volunteer/AvailableTasks'
import MyAssignments from '../pages/volunteer/MyAssignments'

// Admin
import AdminDashboard from '../pages/admin/AdminDashboard'
import ManageUsers from '../pages/admin/ManageUsers'
import ManageDonations from '../pages/admin/ManageDonations'
import Reports from '../pages/admin/Reports'
import AdminSettings from '../pages/admin/AdminSettings'

export default function AppRoutes() {
  const { auth } = useAuth()
  if (!auth) return <Navigate to="/login" replace />
  const home = DASHBOARD_HOME[auth.role] || '/dashboard/donor'

  return (
    <DashboardLayout role={auth.role}>
      <Routes>
        <Route index element={<Navigate to={home.replace('/dashboard/', '')} replace />} />

        {/* Donor routes */}
        <Route path="donor" element={<ProtectedRoute roles={['DONOR']}><DonorDashboard /></ProtectedRoute>} />
        <Route path="donor/add" element={<ProtectedRoute roles={['DONOR']}><AddDonation /></ProtectedRoute>} />
        <Route path="donor/donations" element={<ProtectedRoute roles={['DONOR']}><MyDonations /></ProtectedRoute>} />
        <Route path="donor/requests" element={<ProtectedRoute roles={['DONOR']}><DonationRequests /></ProtectedRoute>} />
        <Route path="donor/history" element={<ProtectedRoute roles={['DONOR']}><MyDonations historyOnly /></ProtectedRoute>} />
        <Route path="donor/notifications" element={<ProtectedRoute roles={['DONOR']}><NotificationsPage /></ProtectedRoute>} />
        <Route path="donor/profile" element={<ProtectedRoute roles={['DONOR']}><ProfilePage /></ProtectedRoute>} />

        {/* Recipient routes */}
        <Route path="recipient" element={<ProtectedRoute roles={['RECIPIENT']}><RecipientDashboard /></ProtectedRoute>} />
        <Route path="recipient/discover" element={<ProtectedRoute roles={['RECIPIENT']}><DiscoverFood /></ProtectedRoute>} />
        <Route path="recipient/requests" element={<ProtectedRoute roles={['RECIPIENT']}><MyRequests /></ProtectedRoute>} />
        <Route path="recipient/approved" element={<ProtectedRoute roles={['RECIPIENT']}><MyRequests completedOnly /></ProtectedRoute>} />
        <Route path="recipient/tracking" element={<ProtectedRoute roles={['RECIPIENT']}><MyRequests completedOnly /></ProtectedRoute>} />
        <Route path="recipient/collections" element={<ProtectedRoute roles={['RECIPIENT']}><MyRequests completedOnly /></ProtectedRoute>} />
        <Route path="recipient/history" element={<ProtectedRoute roles={['RECIPIENT']}><MyRequests completedOnly /></ProtectedRoute>} />
        <Route path="recipient/notifications" element={<ProtectedRoute roles={['RECIPIENT']}><NotificationsPage /></ProtectedRoute>} />
        <Route path="recipient/profile" element={<ProtectedRoute roles={['RECIPIENT']}><ProfilePage /></ProtectedRoute>} />

        {/* Volunteer routes */}
        <Route path="volunteer" element={<ProtectedRoute roles={['VOLUNTEER']}><VolunteerDashboard /></ProtectedRoute>} />
        <Route path="volunteer/available" element={<ProtectedRoute roles={['VOLUNTEER']}><AvailableTasks /></ProtectedRoute>} />
        <Route path="volunteer/assignments" element={<ProtectedRoute roles={['VOLUNTEER']}><MyAssignments /></ProtectedRoute>} />
        <Route path="volunteer/active" element={<ProtectedRoute roles={['VOLUNTEER']}><MyAssignments activeOnly /></ProtectedRoute>} />
        <Route path="volunteer/completed" element={<ProtectedRoute roles={['VOLUNTEER']}><MyAssignments completedOnly /></ProtectedRoute>} />
        <Route path="volunteer/notifications" element={<ProtectedRoute roles={['VOLUNTEER']}><NotificationsPage /></ProtectedRoute>} />
        <Route path="volunteer/profile" element={<ProtectedRoute roles={['VOLUNTEER']}><ProfilePage /></ProtectedRoute>} />

        {/* Admin routes */}
        <Route path="admin" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="admin/profile" element={<ProtectedRoute roles={['ADMIN']}><ProfilePage /></ProtectedRoute>} />
        <Route path="admin/users" element={<ProtectedRoute roles={['ADMIN']}><ManageUsers /></ProtectedRoute>} />
        <Route path="admin/verify" element={<ProtectedRoute roles={['ADMIN']}><ManageUsers initialRole="DONOR" /></ProtectedRoute>} />
        <Route path="admin/volunteers" element={<ProtectedRoute roles={['ADMIN']}><ManageUsers initialRole="VOLUNTEER" /></ProtectedRoute>} />
        <Route path="admin/donations" element={<ProtectedRoute roles={['ADMIN']}><ManageDonations /></ProtectedRoute>} />
        <Route path="admin/reports" element={<ProtectedRoute roles={['ADMIN']}><Reports /></ProtectedRoute>} />
        <Route path="admin/settings" element={<ProtectedRoute roles={['ADMIN']}><AdminSettings /></ProtectedRoute>} />
        <Route path="admin/notifications" element={<ProtectedRoute roles={['ADMIN']}><NotificationsPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to={home} replace />} />
      </Routes>
    </DashboardLayout>
  )
}
