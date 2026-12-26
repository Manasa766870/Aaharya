import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, LayoutDashboard, LogOut, Home, Search, Info, BarChart3, CircleUserRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { DASHBOARD_HOME } from '../../utils/format'

const PUBLIC_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/explore', label: 'Explore Donations' },
  { to: '/about', label: 'About Us' },
  { to: '/impact', label: 'Impact' },
]

const MOBILE_PUBLIC_LINKS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/explore', label: 'Explore', icon: Search },
  { to: '/how-it-works', label: 'How It Works', icon: Info },
  { to: '/impact', label: 'Impact', icon: BarChart3 },
  { to: '/login', label: 'Account', icon: CircleUserRound },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { auth, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    setOpen(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#e4e1d5] bg-[#F8F6EF]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/assets/aaharya-logo.jpg"
            alt="AAHARYA logo"
            className="h-10 w-10 rounded-full object-cover border border-[#A9BFA5]"
          />
          <div className="leading-tight">
            <span className="block font-display text-lg font-extrabold tracking-wide text-[#234B36]">
              AAHARYA
            </span>
            <span className="hidden sm:block text-[10px] font-medium tracking-wider text-[#788078] uppercase">
              Food Rescue Network
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-6">
          {PUBLIC_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-[#234B36] font-semibold' : 'text-[#788078] hover:text-[#234B36]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {auth ? (
            <>
              <Link to={DASHBOARD_HOME[auth.role] || '/dashboard'} className="btn-secondary text-sm py-2 px-3.5">
                <LayoutDashboard size={16} /> Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#788078] hover:text-[#C97952] px-2 py-2 cursor-pointer"
              >
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-semibold text-[#234B36] hover:text-[#4F7957] px-2.5 py-2">
                Login
              </Link>
              <Link to="/register" className="btn-secondary text-sm py-2 px-3.5">
                Register
              </Link>
              <Link to="/register?role=DONOR" className="btn-primary text-sm py-2 px-4">
                Become a Partner
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="lg:hidden rounded-lg p-2 text-[#234B36] hover:bg-[#EFEBDD] cursor-pointer"
          aria-label="Toggle menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-[#e4e1d5] bg-[#F8F6EF] px-4 py-4 space-y-2">
          {PUBLIC_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive ? 'bg-[#EFEBDD] text-[#234B36] font-semibold' : 'text-[#29332C] hover:bg-[#EFEBDD]/60'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 mt-2 border-t border-[#e4e1d5] flex flex-col gap-2">
            {auth ? (
              <>
                <Link
                  to={DASHBOARD_HOME[auth.role] || '/dashboard'}
                  onClick={() => setOpen(false)}
                  className="btn-primary w-full"
                >
                  <LayoutDashboard size={16} /> Go to Dashboard
                </Link>
                <button onClick={handleLogout} className="btn-secondary w-full">
                  <LogOut size={16} /> Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="btn-secondary w-full">
                  Login
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="btn-primary w-full">
                  Become a Partner
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-50 grid grid-cols-5 border-t border-[#dfe4da] bg-[#F8F6EF]/95 px-1 pt-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Mobile public navigation">
        {MOBILE_PUBLIC_LINKS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[9px] font-semibold transition-colors ${
                isActive ? 'text-[#234B36]' : 'text-[#788078]'
              }`
            }
          >
            <item.icon size={20} strokeWidth={2} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </header>
  )
}
