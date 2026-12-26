import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { authService } from '../../services/authService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { apiError, DASHBOARD_HOME } from '../../utils/format'

export default function Register() {
  const [params] = useSearchParams()
  const initialRole = ['DONOR', 'RECIPIENT', 'VOLUNTEER'].includes((params.get('role') || '').toUpperCase())
    ? params.get('role').toUpperCase()
    : 'DONOR'

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: initialRole,
    organizationName: '',
    organizationType: initialRole === 'DONOR' ? 'Restaurant' : 'NGO',
    registrationNumber: '',
    phone: '',
    city: '',
    address: '',
    capacityMeals: '',
    serviceArea: '',
    vehicleType: 'Two-Wheeler',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = {
        ...form,
        capacityMeals: form.capacityMeals ? Number(form.capacityMeals) : null,
      }
      const data = await authService.register(payload)
      login(data)
      toast.success('Account created successfully!')
      navigate(DASHBOARD_HOME[data.role] || '/dashboard')
    } catch (err) {
      setError(apiError(err, 'Unable to create account'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F6EF] flex flex-col items-center justify-center p-4 sm:p-6 py-12">
      <Link to="/" className="flex items-center gap-2.5 mb-6">
        <img src="/assets/aaharya-logo.jpg" alt="AAHARYA" className="h-11 w-11 rounded-full object-cover border border-[#A9BFA5]" />
        <span className="font-display text-xl font-extrabold tracking-wide text-[#234B36]">AAHARYA</span>
      </Link>

      <form onSubmit={submit} className="card w-full max-w-2xl p-7 sm:p-9 space-y-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C97952]">Join the network</span>
          <h1 className="font-display text-2xl font-extrabold text-[#234B36] mt-1">Create your AAHARYA account</h1>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-[#e8bfb6] bg-[#fbeae6] p-3 text-sm text-[#9a3f2b]">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          {[
            { value: 'DONOR', label: 'Food Donor' },
            { value: 'RECIPIENT', label: 'Recipient Org' },
            { value: 'VOLUNTEER', label: 'Volunteer' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                set('role', opt.value)
                set('organizationType', opt.value === 'DONOR' ? 'Restaurant' : 'NGO')
              }}
              className={`rounded-xl border py-2.5 px-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                form.role === opt.value
                  ? 'bg-[#234B36] text-white border-[#234B36]'
                  : 'bg-[#F8F6EF] text-[#29332C] border-[#d5d9ce] hover:bg-[#EFEBDD]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#29332C] mb-1">Full name *</label>
            <input required className="input-field" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#29332C] mb-1">Email address *</label>
            <input type="email" required className="input-field" value={form.email} onChange={(e) => set('email', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#29332C] mb-1">Password (min 8 chars) *</label>
            <input type="password" minLength={8} required className="input-field" value={form.password} onChange={(e) => set('password', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#29332C] mb-1">Phone number</label>
            <input className="input-field" placeholder="+91 98765 43210" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#29332C] mb-1">City</label>
            <input className="input-field" placeholder="e.g. Bengaluru" value={form.city} onChange={(e) => set('city', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#29332C] mb-1">Address</label>
            <input className="input-field" value={form.address} onChange={(e) => set('address', e.target.value)} />
          </div>

          {form.role !== 'VOLUNTEER' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#29332C] mb-1">
                  {form.role === 'DONOR' ? 'Business name *' : 'Organization name *'}
                </label>
                <input required className="input-field" value={form.organizationName} onChange={(e) => set('organizationName', e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#29332C] mb-1">
                  {form.role === 'DONOR' ? 'Business type' : 'Organization type'}
                </label>
                <select className="input-field" value={form.organizationType} onChange={(e) => set('organizationType', e.target.value)}>
                  {form.role === 'DONOR' ? (
                    <>
                      <option>Restaurant</option>
                      <option>Hotel</option>
                      <option>Supermarket</option>
                      <option>Bakery</option>
                      <option>Caterer</option>
                      <option>Event Organizer</option>
                    </>
                  ) : (
                    <>
                      <option>NGO</option>
                      <option>Orphanage</option>
                      <option>Shelter</option>
                      <option>Old-Age Home</option>
                      <option>Community Kitchen</option>
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#29332C] mb-1">
                  {form.role === 'DONOR' ? 'FSSAI / License no. (optional)' : 'NGO / Reg. number (optional)'}
                </label>
                <input className="input-field" value={form.registrationNumber} onChange={(e) => set('registrationNumber', e.target.value)} />
              </div>
            </>
          )}

          {form.role === 'RECIPIENT' && (
            <div>
              <label className="block text-xs font-semibold text-[#29332C] mb-1">Daily meal capacity</label>
              <input type="number" min="1" className="input-field" placeholder="e.g. 120" value={form.capacityMeals} onChange={(e) => set('capacityMeals', e.target.value)} />
            </div>
          )}

          {form.role === 'VOLUNTEER' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#29332C] mb-1">Service area</label>
                <input className="input-field" placeholder="e.g. Indiranagar / South City" value={form.serviceArea} onChange={(e) => set('serviceArea', e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#29332C] mb-1">Vehicle type</label>
                <select className="input-field" value={form.vehicleType} onChange={(e) => set('vehicleType', e.target.value)}>
                  <option>Two-Wheeler</option>
                  <option>Car / Hatchback</option>
                  <option>Van / Tempo</option>
                  <option>Bicycle</option>
                  <option>On Foot</option>
                </select>
              </div>
            </>
          )}
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading ? 'Creating account…' : 'Create account'}
        </button>

        <p className="text-center text-sm text-[#788078]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#C97952] hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </main>
  )
}
