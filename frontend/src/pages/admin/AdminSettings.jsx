import { useEffect, useState } from 'react'
import Loader from '../../components/common/Loader'
import { adminService } from '../../services/userService'
import { useToast } from '../../context/ToastContext'
import { apiError, formatDateTime } from '../../utils/format'

export default function AdminSettings() {
  const [settings, setSettings] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  const load = () => {
    setLoading(true)
    Promise.all([adminService.settings(), adminService.auditLogs()])
      .then(([s, l]) => { setSettings(s); setLogs(l) })
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const save = async (setting) => {
    try {
      await adminService.updateSetting(setting)
      toast.success(`Updated ${setting.key}`)
    } catch (err) {
      toast.error(apiError(err))
    }
  }

  if (loading) return <Loader />

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Platform Settings & Audit Logs</h1>
        <p className="text-sm text-[#788078]">Configure platform rules and review security-relevant actions.</p>
      </div>

      <div className="card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#234B36]">Platform Settings</h2>
        {settings.map((s, idx) => (
          <div key={s.key} className="flex flex-col sm:flex-row sm:items-center gap-3 pb-4 border-b border-[#f0ede4] last:border-0 last:pb-0">
            <div className="flex-1">
              <p className="font-mono text-xs font-bold text-[#234B36]">{s.key}</p>
              <p className="text-xs text-[#788078]">{s.description}</p>
            </div>
            <input
              className="input-field w-full sm:w-44"
              value={s.value}
              onChange={(e) => setSettings((prev) => prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item)))}
            />
            <button onClick={() => save(s)} className="btn-secondary text-xs py-2 px-4 shrink-0">Save</button>
          </div>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <div className="px-5 py-4 border-b border-[#e4e1d5]">
          <h2 className="font-display text-lg font-bold text-[#234B36]">Recent Audit Logs</h2>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#e4e1d5] bg-[#F8F6EF] text-left text-[#788078]">
              <th className="p-3">Time</th>
              <th className="p-3">Actor</th>
              <th className="p-3">Action</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr><td colSpan={4} className="p-6 text-center text-[#788078]">No audit entries recorded yet.</td></tr>
            ) : logs.map((l) => (
              <tr key={l.id} className="border-b border-[#f0ede4] last:border-0">
                <td className="p-3 whitespace-nowrap text-[#788078]">{formatDateTime(l.createdAt)}</td>
                <td className="p-3 font-medium">{l.actorEmail}</td>
                <td className="p-3 font-mono font-semibold text-[#234B36]">{l.action}</td>
                <td className="p-3 text-[#788078]">{l.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
