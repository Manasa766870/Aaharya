import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import Loader from '../../components/common/Loader'
import { userService } from '../../services/userService'
import { useToast } from '../../context/ToastContext'
import { formatDateTime } from '../../utils/format'

export default function NotificationsPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  const load = () => {
    setLoading(true)
    userService.notifications()
      .then((res) => setItems(res.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const markRead = async (id) => {
    await userService.markNotificationRead(id)
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  const markAll = async () => {
    await userService.markAllNotificationsRead()
    setItems((prev) => prev.map((n) => ({ ...n, read: true })))
    toast.success('All notifications marked as read')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Notifications</h1>
          <p className="text-sm text-[#788078]">Real-time updates for requests, assignments, and verifications.</p>
        </div>
        {items.some((n) => !n.read) && (
          <button onClick={markAll} className="btn-secondary text-xs py-2">
            <CheckCheck size={15} /> Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <Loader />
      ) : items.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell size={28} className="mx-auto text-[#A9BFA5] mb-2" />
          <p className="text-sm text-[#788078]">You have no notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.read ? 'opacity-75' : 'border-l-4 border-l-[#4F7957] bg-white'
              }`}
            >
              <div className="space-y-1">
                <p className="font-display font-bold text-sm text-[#234B36]">{n.title}</p>
                <p className="text-sm text-[#29332C]">{n.message}</p>
                <p className="text-xs text-[#788078]">{formatDateTime(n.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link && (
                  <Link to={n.link} className="btn-secondary text-xs py-1.5 px-3">View</Link>
                )}
                {!n.read && (
                  <button onClick={() => markRead(n.id)} className="text-xs font-semibold text-[#4F7957] hover:underline cursor-pointer">
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
