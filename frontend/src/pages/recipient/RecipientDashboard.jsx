import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import RecentDonations from '../../components/dashboard/RecentDonations'
import { userService } from '../../services/userService'
import { requestService } from '../../services/requestService'
import { formatDateTime, formatNumber } from '../../utils/format'

export default function RecipientDashboard() {
  const [stats, setStats] = useState(null)
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      userService.recipientStats().catch(() => null),
      requestService.mine().catch(() => []),
    ])
      .then(([s, r]) => {
        setStats(s)
        setRequests(r)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loader label="Loading organization dashboard…" />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Recipient Overview</h1>
          <p className="text-sm text-[#788078]">Discover nearby surplus food and track deliveries to your organization.</p>
        </div>
        <Link to="/dashboard/recipient/discover" className="btn-primary">
          <Search size={16} /> Explore Available Food
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Available Listings', value: formatNumber(stats?.availableDonations ?? 0) },
          { label: 'Active Requests', value: formatNumber(stats?.activeRequests ?? 0) },
          { label: 'Approved Requests', value: formatNumber(stats?.approvedRequests ?? 0) },
          { label: 'Incoming Deliveries', value: formatNumber(stats?.incomingDeliveries ?? 0) },
          { label: 'Completed Collections', value: formatNumber(stats?.completedCollections ?? 0) },
        ].map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-xs font-medium text-[#788078]">{c.label}</p>
            <p className="font-display text-2xl font-extrabold text-[#234B36] mt-1">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-[#234B36]">Recent Requests</h2>
          <Link to="/dashboard/recipient/requests" className="text-xs font-semibold text-[#4F7957] hover:underline">View all</Link>
        </div>
        {requests.length === 0 ? (
          <div className="text-center py-10 text-sm text-[#788078]">No requests submitted yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#efece2] text-left text-xs text-[#788078]">
                  <th className="py-2.5 pr-4">Food</th>
                  <th className="py-2.5 pr-4">Quantity</th>
                  <th className="py-2.5 pr-4">Donor</th>
                  <th className="py-2.5 pr-4">Requested</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {requests.slice(0, 6).map((r) => (
                  <tr key={r.id} className="border-b border-[#f4f1e8] last:border-0">
                    <td className="py-3 pr-4 font-semibold text-[#234B36]">{r.donationTitle}</td>
                    <td className="py-3 pr-4">{r.quantity} {r.unit}</td>
                    <td className="py-3 pr-4 text-[#788078]">{r.donorName}</td>
                    <td className="py-3 pr-4 text-[#788078]">{formatDateTime(r.createdAt)}</td>
                    <td className="py-3"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RecentDonations />
    </div>
  )
}
