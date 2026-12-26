import { useEffect, useState } from 'react'
import { ShieldCheck, Ban, CheckCircle2 } from 'lucide-react'
import Loader from '../../components/common/Loader'
import { adminService } from '../../services/userService'
import { useToast } from '../../context/ToastContext'
import { apiError } from '../../utils/format'

export default function ManageUsers({ initialRole = '' }) {
  const [users, setUsers] = useState([])
  const [roleFilter, setRoleFilter] = useState(initialRole)
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  const load = (role = roleFilter) => {
    setLoading(true)
    adminService.users(role)
      .then(setUsers)
      .finally(() => setLoading(false))
  }

  useEffect(() => load(initialRole), [initialRole])

  const verify = async (id, verified) => {
    try {
      await adminService.verifyUser(id, verified)
      toast.success(verified ? 'User verified' : 'Verification removed')
      load()
    } catch (err) {
      toast.error(apiError(err))
    }
  }

  const toggleActive = async (id, active) => {
    if (!window.confirm(`${active ? 'Activate' : 'Deactivate'} this account?`)) return
    try {
      await adminService.toggleActive(id, active)
      toast.success(active ? 'Account activated' : 'Account deactivated')
      load()
    } catch (err) {
      toast.error(apiError(err))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Users & Organization Verification</h1>
          <p className="text-sm text-[#788078]">Verify donors and recipient organizations or manage account status.</p>
        </div>
        <select
          className="input-field w-44"
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); load(e.target.value) }}
        >
          <option value="">All roles</option>
          <option value="DONOR">Donors</option>
          <option value="RECIPIENT">Recipients</option>
          <option value="VOLUNTEER">Volunteers</option>
          <option value="ADMIN">Admins</option>
        </select>
      </div>

      {loading ? (
        <Loader />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e4e1d5] bg-[#F8F6EF] text-left text-xs text-[#788078]">
                <th className="p-3.5">Name / Org</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Verified</th>
                <th className="p-3.5">Active</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-[#f0ede4] last:border-0">
                  <td className="p-3.5">
                    <p className="font-semibold text-[#234B36]">{u.organizationName || u.name}</p>
                    <p className="text-xs text-[#788078]">{u.city || '—'}</p>
                  </td>
                  <td className="p-3.5 text-[#788078]">{u.email}</td>
                  <td className="p-3.5 font-medium">{u.role}</td>
                  <td className="p-3.5">
                    {u.verified ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F7957]">
                        <ShieldCheck size={14} /> Verified
                      </span>
                    ) : (
                      <span className="text-xs text-[#C97952]">Pending</span>
                    )}
                  </td>
                  <td className="p-3.5 text-xs">{u.active ? 'Active' : 'Suspended'}</td>
                  <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                    {u.role !== 'ADMIN' && (
                      <>
                        <button
                          onClick={() => verify(u.id, !u.verified)}
                          className="text-xs font-semibold text-[#234B36] hover:underline cursor-pointer"
                        >
                          {u.verified ? 'Unverify' : 'Verify'}
                        </button>
                        <button
                          onClick={() => toggleActive(u.id, !u.active)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a3f2b] hover:underline cursor-pointer"
                        >
                          {u.active ? <Ban size={13} /> : <CheckCircle2 size={13} />}
                          {u.active ? 'Suspend' : 'Activate'}
                        </button>
                      </>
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
