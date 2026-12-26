import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import { adminService } from '../../services/userService'
import { formatDateTime } from '../../utils/format'

export default function ManageDonations() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminService.donations()
      .then(setItems)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#234B36]">All Platform Donations</h1>
        <p className="text-sm text-[#788078]">Monitor every donation across its full lifecycle.</p>
      </div>
      {loading ? (
        <Loader />
      ) : items.length === 0 ? (
        <div className="card p-10 text-center text-sm text-[#788078]">No donations yet.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e4e1d5] bg-[#F8F6EF] text-left text-xs text-[#788078]">
                <th className="p-3.5">Food</th>
                <th className="p-3.5">Donor</th>
                <th className="p-3.5">Qty</th>
                <th className="p-3.5">City</th>
                <th className="p-3.5">Deadline</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id} className="border-b border-[#f0ede4] last:border-0">
                  <td className="p-3.5 font-semibold text-[#234B36]">
                    <Link to={`/donations/${d.id}`} className="hover:underline">{d.title}</Link>
                  </td>
                  <td className="p-3.5 text-[#788078]">{d.donorName}</td>
                  <td className="p-3.5">{d.availableQuantity} / {d.quantity} {d.unit}</td>
                  <td className="p-3.5 text-[#788078]">{d.city || '—'}</td>
                  <td className="p-3.5 text-[#788078]">{formatDateTime(d.collectionDeadline)}</td>
                  <td className="p-3.5"><StatusBadge status={d.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
