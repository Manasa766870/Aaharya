import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PlusCircle, AlertTriangle, Package } from 'lucide-react'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import RecentDonations from '../../components/dashboard/RecentDonations'
import { userService } from '../../services/userService'
import { donationService } from '../../services/donationService'
import { formatDateTime, formatNumber } from '../../utils/format'

export default function DonorDashboard() {
  const [stats, setStats] = useState(null)
  const [donations, setDonations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      userService.donorStats().catch(() => null),
      donationService.mine().catch(() => []),
    ])
      .then(([s, d]) => {
        setStats(s)
        setDonations(d)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loader label="Loading donor dashboard…" />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Donor Overview</h1>
          <p className="text-sm text-[#788078]">Publish surplus food and track every rescue to completion.</p>
        </div>
        <Link to="/dashboard/donor/add" className="btn-primary">
          <PlusCircle size={17} /> Create Donation
        </Link>
      </div>

      {stats?.urgentDonations > 0 && (
        <div className="rounded-xl border border-[#e7c5a1] bg-[#fef3e6] p-4 flex items-center gap-3 text-sm text-[#9a5526]">
          <AlertTriangle size={18} className="shrink-0" />
          <span><strong>{stats.urgentDonations}</strong> active listing(s) are approaching their collection deadline soon.</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Donations', value: formatNumber(stats?.totalDonations ?? donations.length) },
          { label: 'Available Now', value: formatNumber(stats?.availableDonations ?? 0) },
          { label: 'Pending Requests', value: formatNumber(stats?.pendingRequests ?? 0) },
          { label: 'Completed', value: formatNumber(stats?.completedDonations ?? 0) },
          { label: 'Est. Meals Rescued*', value: formatNumber(stats?.estimatedMeals ?? 0) },
        ].map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-xs font-medium text-[#788078]">{c.label}</p>
            <p className="font-display text-2xl font-extrabold text-[#234B36] mt-1">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-[#234B36]">Recent Donations</h2>
          <Link to="/dashboard/donor/donations" className="text-xs font-semibold text-[#4F7957] hover:underline">View all</Link>
        </div>
        {donations.length === 0 ? (
          <div className="text-center py-10 text-sm text-[#788078]">
            <Package size={28} className="mx-auto text-[#A9BFA5] mb-2" />
            No donations published yet. Click <strong>Create Donation</strong> to list surplus food.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#efece2] text-left text-xs text-[#788078]">
                  <th className="py-2.5 pr-4">Food</th>
                  <th className="py-2.5 pr-4">Remaining</th>
                  <th className="py-2.5 pr-4">Deadline</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {donations.slice(0, 6).map((d) => (
                  <tr key={d.id} className="border-b border-[#f4f1e8] last:border-0">
                    <td className="py-3 pr-4 font-semibold text-[#234B36]">
                      <Link to={`/donations/${d.id}`} className="hover:underline">{d.title}</Link>
                    </td>
                    <td className="py-3 pr-4">{d.availableQuantity} / {d.quantity} {d.unit}</td>
                    <td className="py-3 pr-4 text-[#788078]">{formatDateTime(d.collectionDeadline)}</td>
                    <td className="py-3"><StatusBadge status={d.urgent ? 'URGENT' : d.status} /></td>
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
