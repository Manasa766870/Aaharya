import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import { donationService } from '../../services/donationService'
import { useToast } from '../../context/ToastContext'
import { apiError, formatDateTime } from '../../utils/format'
import { Inbox } from 'lucide-react'

export default function MyDonations({ historyOnly = false }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  const load = () => {
    setLoading(true)
    donationService.mine()
      .then((data) => {
        setItems(historyOnly ? data.filter((d) => ['COMPLETED', 'CANCELLED', 'EXPIRED'].includes(d.status)) : data)
      })
      .finally(() => setLoading(false))
  }

  useEffect(load, [historyOnly])

  const cancel = async (id) => {
    if (!window.confirm('Cancel this donation listing?')) return
    try {
      await donationService.cancel(id)
      toast.success('Donation cancelled')
      load()
    } catch (err) {
      toast.error(apiError(err, 'Unable to cancel donation'))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#234B36]">
            {historyOnly ? 'Donation History' : 'My Donations'}
          </h1>
          <p className="text-sm text-[#788078]">
            {historyOnly ? 'Completed, expired, and cancelled food donations.' : 'Manage your active and past surplus food listings.'}
          </p>
        </div>
        {!historyOnly && (
          <div className="flex flex-wrap gap-2">
            <Link to="/dashboard/donor/requests" className="btn-secondary">
              <Inbox size={16} /> Review Recipient Requests
            </Link>
            <Link to="/dashboard/donor/add" className="btn-primary">Create Donation</Link>
          </div>
        )}
      </div>

      {loading ? (
        <Loader />
      ) : items.length === 0 ? (
        <div className="card p-12 text-center text-sm text-[#788078]">No donations found.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e4e1d5] bg-[#F8F6EF] text-left text-xs text-[#788078]">
                <th className="p-3.5">Title</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Quantity</th>
                <th className="p-3.5">Deadline</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id} className="border-b border-[#f0ede4] last:border-0">
                  <td className="p-3.5 font-semibold text-[#234B36]">
                    <Link to={`/donations/${d.id}`} className="hover:underline">{d.title}</Link>
                  </td>
                  <td className="p-3.5 text-[#788078]">{d.category}</td>
                  <td className="p-3.5">{d.availableQuantity} / {d.quantity} {d.unit}</td>
                  <td className="p-3.5 text-[#788078]">{formatDateTime(d.collectionDeadline)}</td>
                  <td className="p-3.5"><StatusBadge status={d.urgent && d.status === 'POSTED' ? 'URGENT' : d.status} /></td>
                  <td className="p-3.5 text-right space-x-3 whitespace-nowrap">
                    <Link to={`/donations/${d.id}`} className="text-xs font-semibold text-[#4F7957] hover:underline">Details</Link>
                    {!historyOnly && ['POSTED', 'ACCEPTED'].includes(d.status) && (
                      <Link to={`/dashboard/donor/requests?donationId=${d.id}`} className="text-xs font-semibold text-[#4F7957] hover:underline">
                        Review requests
                      </Link>
                    )}
                    {['POSTED', 'ACCEPTED'].includes(d.status) && (
                      <button onClick={() => cancel(d.id)} className="text-xs font-semibold text-[#9a3f2b] hover:underline cursor-pointer">
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
