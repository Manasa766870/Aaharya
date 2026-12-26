import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Truck, PackageCheck, Clock, MapPin, ArrowRight, ShieldCheck,
  AlertCircle, Utensils, Scale, Star, Navigation, CheckCircle2,
  Calendar, RefreshCw, Settings,
} from 'lucide-react'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import AnimatedNumber from '../../components/common/AnimatedNumber'
import RecentDonations from '../../components/dashboard/RecentDonations'
import { userService } from '../../services/userService'
import { assignmentService } from '../../services/requestService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { apiError, formatDateTime, formatNumber } from '../../utils/format'

const AVAILABILITY_META = {
  AVAILABLE: {
    label: 'Available for deliveries',
    badge: 'bg-[#e7f1e8] text-[#234B36] border-[#A9BFA5]',
    dot: 'bg-[#4F7957]',
  },
  BUSY: {
    label: 'Busy / On delivery',
    badge: 'bg-[#fef3e6] text-[#9a5526] border-[#e7c5a1]',
    dot: 'bg-[#C97952]',
  },
  OFFLINE: {
    label: 'Offline',
    badge: 'bg-[#efefef] text-[#666] border-[#d6d6d6]',
    dot: 'bg-[#8c8c8c]',
  },
}

export default function VolunteerDashboard() {
  const { auth } = useAuth()
  const toast = useToast()
  const [profileData, setProfileData] = useState(null)
  const [stats, setStats] = useState(null)
  const [mine, setMine] = useState([])
  const [availablePreview, setAvailablePreview] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingAvailability, setUpdatingAvailability] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [s, m, p, avail] = await Promise.all([
        userService.volunteerStats(),
        assignmentService.mine(),
        userService.getProfile(),
        assignmentService.available().catch(() => []),
      ])
      const visibleAvailable = Array.isArray(avail) ? avail : []
      setStats(s ? { ...s, availableTasks: visibleAvailable.length } : s)
      setMine(Array.isArray(m) ? m : [])
      setProfileData(p)
      setAvailablePreview(visibleAvailable.slice(0, 3))
    } catch (err) {
      setError(apiError(err, 'Unable to load your volunteer dashboard. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const volunteerProfile = profileData?.volunteerProfile || {}
  const userInfo = profileData?.user || {}
  const profilePhotoUrl = profileData?.profilePhotoUrl ?? volunteerProfile.profilePhotoUrl ?? auth?.profilePhotoUrl ?? ''
  const availability = (volunteerProfile.availabilityStatus || 'AVAILABLE').toUpperCase()
  const availabilityMeta = AVAILABILITY_META[availability] || AVAILABILITY_META.OFFLINE

  const activeAssignment = useMemo(
    () => mine.find((a) => ['ASSIGNED', 'PICKED_UP'].includes(a.status)),
    [mine]
  )
  const recentCompleted = useMemo(
    () => mine.filter((a) => a.status === 'COMPLETED').slice(0, 3),
    [mine]
  )

  const handleAvailabilityChange = async (nextStatus) => {
    if (nextStatus === availability || updatingAvailability) return
    setUpdatingAvailability(true)
    try {
      await userService.updateProfile({
        name: userInfo.name || auth?.name || '',
        phone: userInfo.phone || volunteerProfile.phone || '',
        city: userInfo.city || volunteerProfile.city || '',
        address: userInfo.address || '',
        latitude: userInfo.latitude ?? null,
        longitude: userInfo.longitude ?? null,
        serviceArea: volunteerProfile.serviceArea || '',
        vehicleType: volunteerProfile.vehicleType || '',
        availabilityStatus: nextStatus,
        maxDeliveryDistanceKm: volunteerProfile.maxDeliveryDistanceKm ?? null,
        maxCarryingCapacityKg: volunteerProfile.maxCarryingCapacityKg ?? null,
        emergencyContact: volunteerProfile.emergencyContact || '',
        availableDays: volunteerProfile.availableDays || '',
        availableTimes: volunteerProfile.availableTimes || '',
        profilePhotoUrl,
      })
      toast.success(`Availability updated to ${nextStatus.toLowerCase()}`)
      await load()
    } catch (err) {
      toast.error(apiError(err, 'Could not update availability status'))
    } finally {
      setUpdatingAvailability(false)
    }
  }

  if (loading) return <Loader label="Loading volunteer workspace…" />

  return (
    <div className="volunteer-dashboard space-y-6 sm:space-y-7">
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8bfb6] bg-[#fbeae6] px-4 py-3 text-sm text-[#9a3f2b]">
          <span className="flex items-center gap-2"><AlertCircle size={17} /> {error}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1.5 font-semibold underline cursor-pointer">
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* Welcome & Availability Header */}
      <section className="volunteer-welcome card overflow-hidden border-[#dce2d6] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${availabilityMeta.badge}`}>
                <span className={`h-2 w-2 rounded-full ${availabilityMeta.dot}`} />
                {availabilityMeta.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#A9BFA5] bg-[#e7f1e8] px-2.5 py-1 text-xs font-semibold text-[#234B36]">
                <ShieldCheck size={13} /> Active Volunteer
              </span>
            </div>

            <div>
              <div className="volunteer-welcome__identity">
                <span className="volunteer-welcome__avatar">
                  {(userInfo.name || auth?.name || 'V')[0].toUpperCase()}
                  {profilePhotoUrl && <img src={profilePhotoUrl} alt="" onError={(event) => { event.currentTarget.hidden = true }} />}
                </span>
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#234B36]">
                    Welcome back, {auth?.name?.split(' ')[0] || 'Volunteer'} <span aria-hidden="true">👋</span>
                  </h1>
                  <p className="mt-1 text-sm text-[#788078] max-w-2xl">
                    Together, we can feed more people and reduce food waste.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#29332C]">
              {(userInfo.city || volunteerProfile.serviceArea) && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} className="text-[#4F7957]" />
                  {volunteerProfile.serviceArea || userInfo.city}
                </span>
              )}
              {volunteerProfile.vehicleType && (
                <span className="inline-flex items-center gap-1.5">
                  <Truck size={14} className="text-[#4F7957]" />
                  {volunteerProfile.vehicleType}
                </span>
              )}
              {(volunteerProfile.availableDays || volunteerProfile.availableTimes) && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={14} className="text-[#4F7957]" />
                  {[volunteerProfile.availableDays, volunteerProfile.availableTimes].filter(Boolean).join(' · ')}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link to="/dashboard/volunteer/available" className="btn-primary text-sm py-2.5 px-4">
                <Truck size={16} /> Browse Opportunities
                {stats?.availableTasks > 0 && (
                  <span className="ml-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold">
                    {stats.availableTasks}
                  </span>
                )}
              </Link>
              {activeAssignment && (
                <Link to="/dashboard/volunteer/active" className="btn-accent text-sm py-2.5 px-4">
                  <Navigation size={16} /> Open Active Delivery
                </Link>
              )}
              <Link to="/dashboard/volunteer/profile" className="btn-secondary text-sm py-2.5 px-4">
                <Settings size={15} /> Availability & Profile
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#efece2] bg-[#F8F6EF] p-6 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#4F7957]">Quick Availability</p>
              <p className="mt-1 text-xs text-[#788078]">
                Set your status to Available to view and claim open rescue deliveries.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {['AVAILABLE', 'BUSY', 'OFFLINE'].map((status) => {
                  const active = availability === status
                  return (
                    <button
                      key={status}
                      type="button"
                      disabled={updatingAvailability || (Boolean(activeAssignment) && status === 'AVAILABLE')}
                      onClick={() => handleAvailabilityChange(status)}
                      className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                        active
                          ? 'border-[#234B36] bg-[#234B36] text-white'
                          : 'border-[#d8d3c1] bg-white text-[#29332C] hover:bg-[#EFEBDD]'
                      }`}
                    >
                      {status.charAt(0) + status.slice(1).toLowerCase()}
                    </button>
                  )
                })}
              </div>
              {activeAssignment && (
                <p className="mt-2 text-[11px] text-[#9a5526]">
                  Complete or release your active delivery before setting status to Available.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#e4e1d5] bg-white px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-[#788078]">Volunteer Rating</p>
                <p className="font-display text-lg font-extrabold text-[#234B36] flex items-center gap-1.5">
                  <Star size={16} className="text-[#C97952] fill-[#C97952]" />
                  {stats?.averageRating > 0 ? Number(stats.averageRating).toFixed(1) : 'New'}
                </p>
              </div>
              <span className="text-[11px] text-[#788078]">
                {stats?.ratingCount > 0 ? `${stats.ratingCount} review${stats.ratingCount === 1 ? '' : 's'}` : 'No reviews yet'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Impact & Operational Metrics */}
      <section className="volunteer-metrics grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Available Tasks',
            value: stats?.availableTasks ?? 0,
            icon: Truck,
            hint: 'Open rescue deliveries',
            accent: 'text-[#234B36] bg-[#e7f1e8]',
          },
          {
            label: 'Completed Deliveries',
            value: stats?.completedDeliveries ?? 0,
            icon: PackageCheck,
            hint: `${formatNumber(stats?.deliveredAwaitingConfirm ?? 0)} awaiting confirmation`,
            accent: 'text-[#234B36] bg-[#EFEBDD]',
          },
          {
            label: 'Quantity Delivered',
            value: stats?.totalQuantityDelivered ?? 0,
            decimals: 1,
            icon: Scale,
            hint: 'From completed tasks',
            accent: 'text-[#4F7957] bg-[#e7f1e8]',
          },
          {
            label: 'Est. Meals Delivered*',
            value: stats?.estimatedMealsDelivered ?? 0,
            icon: Utensils,
            hint: 'Using platform meal ratio',
            accent: 'text-[#C97952] bg-[#fef3e6]',
          },
        ].map((metric) => (
          <div key={metric.label} className="volunteer-metric card p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#788078]">{metric.label}</p>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${metric.accent}`}>
                <metric.icon size={18} />
              </span>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#234B36]">
                <AnimatedNumber value={metric.value} decimals={metric.decimals || 0} />
              </p>
              <p className="mt-1 text-[11px] text-[#788078]">{metric.hint}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Active Delivery Spotlight */}
      {activeAssignment ? (
        <section className="volunteer-active-card rounded-2xl border border-[#234B36]/20 bg-[#234B36] p-6 text-white shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#EFEBDD]">
                  <span className="h-2 w-2 rounded-full bg-[#A9BFA5] animate-pulse" />
                  Active Delivery
                </span>
                <span className="text-xs text-[#A9BFA5]">{activeAssignment.quantity} {activeAssignment.unit}</span>
              </div>
              <h2 className="font-display text-xl font-bold text-white">{activeAssignment.donationTitle}</h2>
              <p className="text-sm text-[#A9BFA5]">
                {activeAssignment.donorName} <ArrowRight size={13} className="inline mx-1" /> {activeAssignment.recipientName}
              </p>
            </div>
            <Link
              to="/dashboard/volunteer/active"
              className="btn-accent text-sm py-2.5 px-5 shrink-0"
            >
              <Navigation size={15} /> Track & Verify OTP
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-white/10 border border-white/10 p-3.5">
              <p className="text-[#A9BFA5] font-medium">Current Stage</p>
              <p className="mt-1 font-bold text-white">
                {activeAssignment.status === 'ASSIGNED' ? 'Head to pickup location' : 'En route to recipient'}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 p-3.5">
              <p className="text-[#A9BFA5] font-medium">Next Action</p>
              <p className="mt-1 font-bold text-white">
                {activeAssignment.status === 'ASSIGNED' ? 'Collect 6-digit Pickup OTP' : 'Collect 6-digit Delivery OTP'}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 p-3.5">
              <p className="text-[#A9BFA5] font-medium">Collection Deadline</p>
              <p className="mt-1 font-bold text-white">{formatDateTime(activeAssignment.collectionDeadline)}</p>
            </div>
          </div>
        </section>
      ) : (
        <section className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-dashed border-[#c9cbbd] bg-[#F8F6EF]">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#234B36]">No active delivery right now</h2>
            <p className="text-sm text-[#788078]">
              {availability === 'AVAILABLE'
                ? 'Explore open rescue opportunities in your area and independently accept a delivery that fits your schedule.'
                : 'Switch your availability status to Available to see and accept open food rescue tasks.'}
            </p>
          </div>
          <Link to="/dashboard/volunteer/available" className="btn-primary shrink-0">
            Find a Delivery <ArrowRight size={16} />
          </Link>
        </section>
      )}

      {/* Open Opportunities Preview & Recent Completed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="volunteer-panel lg:col-span-7 card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#234B36]">Open Opportunities</h2>
              <p className="text-xs text-[#788078]">Unassigned deliveries awaiting a volunteer</p>
            </div>
            <Link to="/dashboard/volunteer/available" className="text-xs font-semibold text-[#4F7957] hover:underline inline-flex items-center gap-1">
              View all <ArrowRight size={13} />
            </Link>
          </div>

          {availability !== 'AVAILABLE' ? (
            <div className="rounded-xl bg-[#F8F6EF] p-6 text-center text-sm text-[#788078]">
              Set your status to <strong>Available</strong> above to browse open opportunities.
            </div>
          ) : availablePreview.length === 0 ? (
            <div className="rounded-xl bg-[#F8F6EF] p-8 text-center">
              <Truck size={26} className="mx-auto text-[#A9BFA5] mb-2" />
              <p className="text-sm font-medium text-[#234B36]">All caught up!</p>
              <p className="text-xs text-[#788078] mt-1">There are no unassigned delivery tasks matching your profile right now.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {availablePreview.map((task) => (
                <div key={task.id} className="volunteer-preview-task">
                  <div className="volunteer-preview-task__image">
                    <div className="volunteer-preview-task__art"><Utensils size={24} /></div>
                    {task.imageUrl && <img src={task.imageUrl} alt={task.donationTitle || 'Food donation'} loading="lazy" onError={(event) => { event.currentTarget.hidden = true }} />}
                  </div>
                  <div className="volunteer-preview-task__content">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-[#234B36]">{task.donationTitle}</p>
                        <p className="text-xs text-[#4F7957] font-medium mt-0.5">
                          {task.quantity} {task.unit} · {task.category || 'Food Rescue'}
                        </p>
                      </div>
                      <span className="text-[11px] text-[#788078] inline-flex items-center gap-1">
                        <Clock size={12} /> {formatDateTime(task.collectionDeadline)}
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#788078]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} className="text-[#4F7957]" /> {task.donorCity || task.pickupAddress}
                      </span>
                      <ArrowRight size={11} className="text-[#A9BFA5]" />
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} className="text-[#C97952]" /> {task.recipientCity || task.deliveryAddress || 'Recipient location'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="volunteer-panel lg:col-span-5 card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#234B36]">Recent Activity</h2>
              <p className="text-xs text-[#788078]">Your latest claimed and completed tasks</p>
            </div>
            <Link to="/dashboard/volunteer/assignments" className="text-xs font-semibold text-[#4F7957] hover:underline">
              History
            </Link>
          </div>
          {mine.length === 0 ? (
            <div className="rounded-xl bg-[#F8F6EF] p-8 text-center">
              <CheckCircle2 size={26} className="mx-auto text-[#A9BFA5] mb-2" />
              <p className="text-sm font-medium text-[#234B36]">No assignments yet</p>
              <p className="text-xs text-[#788078] mt-1">Once you accept a delivery, your history and stats appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {mine.slice(0, 4).map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-3 rounded-xl border border-[#efece2] p-3.5">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#234B36] truncate">{a.donationTitle}</p>
                    <p className="text-xs text-[#788078] mt-0.5 truncate">
                      {a.donorName} → {a.recipientName}
                    </p>
                    <p className="text-[11px] text-[#788078] mt-1">{a.quantity} {a.unit}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
              {recentCompleted.length > 0 && (
                <p className="text-[11px] text-[#788078] pt-1">
                  *Estimated meals are derived from completed delivered quantities using the platform’s configured ratio.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <RecentDonations />
    </div>
  )
}
