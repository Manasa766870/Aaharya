import { useEffect, useState } from 'react'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import { adminService } from '../../services/userService'
import { useToast } from '../../context/ToastContext'
import { apiError, formatDateTime } from '../../utils/format'

export default function Reports() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  const load = () => {
    setLoading(true)
    adminService.reports()
      .then(setItems)
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const resolve = async (id) => {
    const note = window.prompt('Resolution note:', 'Reviewed and resolved')
    if (note === null) return
    try {
      await adminService.resolveReport(id, 'RESOLVED', note)
      toast.success('Report marked as resolved')
      load()
    } catch (err) {
      toast.error(apiError(err))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Reports & Complaints</h1>
        <p className="text-sm text-[#788078]">Review safety concerns, delivery disputes, and user reports.</p>
      </div>
      {loading ? (
        <Loader />
      ) : items.length === 0 ? (
        <div className="card p-10 text-center text-sm text-[#788078]">No reports require attention.</div>
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <div key={r.id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  <span className="text-xs text-[#788078]">{formatDateTime(r.createdAt)}</span>
                </div>
                <h3 className="font-display font-bold text-[#234B36]">{r.subject}</h3>
                <p className="text-sm text-[#29332C]">{r.description}</p>
                <p className="text-xs text-[#788078]">By {r.reporterName}{r.donationTitle ? ` · Donation: ${r.donationTitle}` : ''}</p>
              </div>
              {r.status !== 'RESOLVED' && (
                <button onClick={() => resolve(r.id)} className="btn-primary text-xs py-2 shrink-0">Mark Resolved</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
