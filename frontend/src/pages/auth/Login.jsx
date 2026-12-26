import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { authService } from '../../services/authService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { apiError, DASHBOARD_HOME } from '../../utils/format'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await authService.login(form)
      login(data)
      toast.success(`Welcome back, ${data.name}!`)
      navigate(DASHBOARD_HOME[data.role] || '/dashboard')
    } catch (err) {
      setError(apiError(err, 'Invalid email or password'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F6EF] flex flex-col items-center justify-center p-4 sm:p-6">
      <Link to="/" className="flex items-center gap-2.5 mb-8">
        <img src="/assets/aaharya-logo.jpg" alt="AAHARYA" className="h-11 w-11 rounded-full object-cover border border-[#A9BFA5]" />
        <span className="font-display text-xl font-extrabold tracking-wide text-[#234B36]">AAHARYA</span>
      </Link>

      <form onSubmit={submit} className="card w-full max-w-md p-7 sm:p-9 space-y-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C97952]">Welcome back</span>
          <h1 className="font-display text-2xl font-extrabold text-[#234B36] mt-1">Sign in to your account</h1>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-[#e8bfb6] bg-[#fbeae6] p-3 text-sm text-[#9a3f2b]">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#29332C] mb-1.5">Email address</label>
          <input
            type="email"
            required
            className="input-field"
            placeholder="you@organization.org"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#29332C] mb-1.5">Password</label>
          <input
            type="password"
            required
            className="input-field"
            placeholder="Enter your password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="text-center text-sm text-[#788078]">
          New to AAHARYA?{' '}
          <Link to="/register" className="font-semibold text-[#C97952] hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </main>
  )
}
