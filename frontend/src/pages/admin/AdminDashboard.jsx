import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Loader from '../../components/common/Loader'
import RecentDonations from '../../components/dashboard/RecentDonations'
import { adminService } from '../../services/userService'
import { formatNumber } from '../../utils/format'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminService.overview()
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loader label="Loading admin overview…" />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Admin Overview</h1>
        <p className="text-sm text-[#788078]">Live database statistics across users, donations, deliveries, and reports.</p>
      </div>

      {!stats ? (
        <div className="card p-10 text-center text-sm text-[#788078]">Unable to load admin metrics.</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Users', value: formatNumber(stats.totalUsers) },
              { label: 'Pending Verifications', value: formatNumber(stats.pendingVerifications) },
              { label: 'Active Donations', value: formatNumber(stats.activeDonations) },
              { label: 'Completed Donations', value: formatNumber(stats.completedDonations) },
              { label: 'Pending Requests', value: formatNumber(stats.pendingRequests) },
              { label: 'Active Deliveries', value: formatNumber(stats.activeDeliveries) },
              { label: 'Open Reports', value: formatNumber(stats.openReports) },
              { label: 'Rescued Food', value: `${formatNumber(stats.totalRescuedKg, 1)} kg` },
            ].map((c) => (
              <div key={c.label} className="card p-4">
                <p className="text-xs font-medium text-[#788078]">{c.label}</p>
                <p className="font-display text-2xl font-extrabold text-[#234B36] mt-1">{c.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link to="/dashboard/admin/users" className="card p-5 hover:border-[#4F7957] transition-colors">
              <h3 className="font-display font-bold text-[#234B36]">Users & Verification</h3>
              <p className="text-xs text-[#788078] mt-1">
                {stats.donors} donors · {stats.recipients} recipients · {stats.volunteers} volunteers
              </p>
            </Link>
            <Link to="/dashboard/admin/donations" className="card p-5 hover:border-[#4F7957] transition-colors">
              <h3 className="font-display font-bold text-[#234B36]">Monitor Donations</h3>
              <p className="text-xs text-[#788078] mt-1">{stats.totalDonations} total listings · {stats.totalRequests} requests</p>
            </Link>
            <Link to="/dashboard/admin/reports" className="card p-5 hover:border-[#4F7957] transition-colors">
              <h3 className="font-display font-bold text-[#234B36]">Reports & Safety</h3>
              <p className="text-xs text-[#788078] mt-1">{stats.openReports} open complaint(s) awaiting review</p>
            </Link>
          </div>

          <RecentDonations />
        </>
      )}
    </div>
  )
}
