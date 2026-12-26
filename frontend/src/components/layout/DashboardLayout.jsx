import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, PlusCircle, Package, Inbox, CheckCircle2, History,
  Bell, User, LogOut, Search, Truck, Users, ShieldCheck, FileWarning,
  Settings, BarChart3, ClipboardList, ChevronDown, ExternalLink,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { userService } from '../../services/userService'

const NAV_BY_ROLE = {
  DONOR: [
    { to: '/dashboard/donor', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/donor/donations', label: 'My Donations', icon: Package },
    { to: '/dashboard/donor/add', label: 'Add Donation', icon: PlusCircle },
    { to: '/dashboard/donor/requests', label: 'Requests', icon: Inbox },
    { to: '/dashboard/donor/history', label: 'History', icon: History },
  ],
  RECIPIENT: [
    { to: '/dashboard/recipient', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/recipient/discover', label: 'Explore Food', icon: Search },
    { to: '/dashboard/recipient/requests', label: 'My Requests', icon: ClipboardList },
    { to: '/dashboard/recipient/collections', label: 'Deliveries', icon: CheckCircle2 },
    { to: '/dashboard/recipient/history', label: 'History', icon: History },
    { to: '/impact', label: 'Impact', icon: BarChart3 },
  ],
  VOLUNTEER: [
    { to: '/dashboard/volunteer', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/volunteer/available', label: 'Available Tasks', icon: Truck },
    { to: '/dashboard/volunteer/assignments', label: 'My Assignments', icon: ClipboardList },
    { to: '/dashboard/volunteer/active', label: 'Active Delivery', icon: CheckCircle2 },
    { to: '/dashboard/volunteer/completed', label: 'History', icon: History },
  ],
  ADMIN: [
    { to: '/dashboard/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/admin/users', label: 'Users', icon: Users },
    { to: '/dashboard/admin/donations', label: 'Donations', icon: Package },
    { to: '/dashboard/admin/verify', label: 'Verifications', icon: ShieldCheck },
    { to: '/dashboard/admin/volunteers', label: 'Volunteers', icon: Truck },
    { to: '/dashboard/admin/reports', label: 'Reports', icon: FileWarning },
    { to: '/dashboard/admin/settings', label: 'Settings', icon: Settings },
  ],
}

const MOBILE_NAV_BY_ROLE = {
  DONOR: [
    { to: '/dashboard/donor', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/dashboard/donor/donations', label: 'Donations', icon: Package },
    { to: '/dashboard/donor/add', label: 'Add', icon: PlusCircle },
    { to: '/dashboard/donor/requests', label: 'Requests', icon: Inbox },
    { to: '/dashboard/donor/profile', label: 'Profile', icon: User },
  ],
  RECIPIENT: [
    { to: '/dashboard/recipient', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/dashboard/recipient/discover', label: 'Explore', icon: Search },
    { to: '/dashboard/recipient/requests', label: 'Requests', icon: ClipboardList },
    { to: '/dashboard/recipient/collections', label: 'Deliveries', icon: CheckCircle2 },
    { to: '/dashboard/recipient/profile', label: 'Profile', icon: User },
  ],
  VOLUNTEER: [
    { to: '/dashboard/volunteer', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/dashboard/volunteer/available', label: 'Tasks', icon: Truck },
    { to: '/dashboard/volunteer/active', label: 'Active', icon: CheckCircle2 },
    { to: '/dashboard/volunteer/completed', label: 'History', icon: History },
    { to: '/dashboard/volunteer/profile', label: 'Profile', icon: User },
  ],
  ADMIN: [
    { to: '/dashboard/admin', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/dashboard/admin/users', label: 'Users', icon: Users },
    { to: '/dashboard/admin/donations', label: 'Donations', icon: Package },
    { to: '/dashboard/admin/reports', label: 'Reports', icon: FileWarning },
    { to: '/dashboard/admin/settings', label: 'More', icon: Settings },
  ],
}

export default function DashboardLayout({ role, children }) {
  const { auth, logout } = useAuth()
  const navigate = useNavigate()
  const [unread, setUnread] = useState(0)
  const [profileOpen, setProfileOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const profileRef = useRef(null)
  const moreRef = useRef(null)
  const navItems = NAV_BY_ROLE[role] || NAV_BY_ROLE.DONOR
  const isVolunteer = role === 'VOLUNTEER'

  useEffect(() => {
    userService.notifications()
      .then((res) => setUnread(res.unreadCount || 0))
      .catch(() => setUnread(0))
  }, [])

  useEffect(() => {
    const closeMenus = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false)
      if (moreRef.current && !moreRef.current.contains(event.target)) setMoreOpen(false)
    }
    document.addEventListener('mousedown', closeMenus)
    return () => document.removeEventListener('mousedown', closeMenus)
  }, [])

  const signOut = () => {
    logout()
    navigate('/login')
  }

  const visibleItems = navItems.slice(0, role === 'ADMIN' ? 6 : 5)
  const overflowItems = navItems.slice(role === 'ADMIN' ? 6 : 5)

  return (
    <div className={`min-h-screen bg-[#F8F6EF]${isVolunteer ? ' volunteer-shell' : ''}`}>
      <header className={`${isVolunteer ? 'volunteer-glass-header' : ''} sticky top-0 z-40 border-b border-[#e4e1d5] bg-white/95 backdrop-blur-md`}>
        <div className={`mx-auto flex h-16 max-w-[1600px] items-center gap-4 px-4 lg:px-6${isVolunteer ? ' volunteer-glass-header__inner' : ''}`}>
          <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="AAHARYA home">
            <img src="/assets/aaharya-logo.jpg" alt="AAHARYA" className="h-9 w-9 rounded-full object-cover border border-[#A9BFA5]/60" />
            <span className="hidden font-display text-lg font-extrabold tracking-wide text-[#234B36] sm:block">AAHARYA</span>
          </Link>

          <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex" aria-label="Dashboard navigation">
            {visibleItems.map((item) => (
              <NavLink
                key={`${item.to}-${item.label}`}
                to={item.to}
                end={item.end}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) => isVolunteer
                  ? `volunteer-glass-navlink${isActive ? ' is-active' : ''}`
                  : `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors xl:px-3 xl:text-sm ${
                    isActive ? 'bg-[#EFEBDD] text-[#234B36]' : 'text-[#788078] hover:bg-[#F8F6EF] hover:text-[#234B36]'
                  }`}
              >
                <item.icon size={15} />
                {item.label}
              </NavLink>
            ))}
            {overflowItems.length > 0 && (
              <div ref={moreRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMoreOpen((open) => !open)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#788078] hover:bg-[#F8F6EF] hover:text-[#234B36] xl:text-sm"
                  aria-expanded={moreOpen}
                >
                  More <ChevronDown size={14} />
                </button>
                {moreOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#e4e1d5] bg-white p-2 shadow-xl">
                    {overflowItems.map((item) => (
                      <NavLink
                        key={`${item.to}-${item.label}`}
                        to={item.to}
                        end={item.end}
                        onClick={() => setMoreOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${
                            isActive ? 'bg-[#EFEBDD] text-[#234B36] font-semibold' : 'text-[#788078] hover:bg-[#F8F6EF]'
                          }`
                        }
                      >
                        <item.icon size={16} /> {item.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              to={`/dashboard/${role.toLowerCase()}/notifications`}
              className="relative rounded-lg p-2 text-[#234B36] hover:bg-[#EFEBDD]"
              aria-label="Notifications"
            >
              <Bell size={19} />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#C97952]" />}
            </Link>
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-[#F8F6EF]"
                aria-expanded={profileOpen}
              >
                <span className="dashboard-avatar">
                  {(auth?.name || role || 'U')[0].toUpperCase()}
                  {auth?.profilePhotoUrl && (
                    <img src={auth.profilePhotoUrl} alt="" onError={(event) => { event.currentTarget.hidden = true }} />
                  )}
                </span>
                <ChevronDown size={14} className="hidden text-[#788078] sm:block" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#e4e1d5] bg-white p-2 shadow-xl">
                  <div className="border-b border-[#efece2] px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-[#234B36]">{auth?.organizationName || auth?.name}</p>
                    <p className="text-xs text-[#788078]">{auth?.email}</p>
                  </div>
                  <Link
                    to={`/dashboard/${role.toLowerCase()}/profile`}
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-[#788078] hover:bg-[#F8F6EF] hover:text-[#234B36]"
                  >
                    <User size={16} /> Profile
                  </Link>
                  <Link
                    to="/explore"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-[#788078] hover:bg-[#F8F6EF] hover:text-[#234B36]"
                  >
                    <ExternalLink size={16} /> Public Site
                  </Link>
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-[#9a3f2b] hover:bg-[#fbeae6]"
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="dashboard-enter mx-auto w-full max-w-7xl px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-7">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 grid grid-cols-5 border-t border-[#dfe4da] bg-white/95 px-1 pt-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Mobile dashboard navigation">
        {(MOBILE_NAV_BY_ROLE[role] || MOBILE_NAV_BY_ROLE.DONOR).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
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
    </div>
  )
}
