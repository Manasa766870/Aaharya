import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  KeyRound, CheckCircle2, RotateCcw, Route, MapPin, AlertTriangle,
  Square, Phone, Clock, ShieldAlert, Radio, RefreshCw, AlertCircle, Truck,
} from 'lucide-react'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import ActionModal from '../../components/common/ActionModal'
import { assignmentService } from '../../services/requestService'
import { useToast } from '../../context/ToastContext'
import { apiError, formatDateTime, formatDistance, formatDuration, formatRelativeTime } from '../../utils/format'
import GoogleMapCanvas from '../../components/maps/GoogleMapCanvas'
import LiveDeliveryMap from '../../components/maps/LiveDeliveryMap'

const DELIVERY_STEPS = [
  { key: 'ASSIGNED', label: 'Accepted' },
  { key: 'PICKED_UP', label: 'Picked Up' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'COMPLETED', label: 'Confirmed' },
]

function stepIndexFor(status) {
  const idx = DELIVERY_STEPS.findIndex((s) => s.key === status)
  return idx >= 0 ? idx : 0
}

export default function MyAssignments({ completedOnly = false, activeOnly = false }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [otps, setOtps] = useState({})
  const [otpSubmitting, setOtpSubmitting] = useState(null)
  const [routes, setRoutes] = useState({})
  const [routeLoading, setRouteLoading] = useState(null)
  const [trackingState, setTrackingState] = useState({})
  const [modal, setModal] = useState(null)
  const [modalSubmitting, setModalSubmitting] = useState(false)
  const watchIds = useRef({})
  const toast = useToast()

  const load = () => {
    setLoading(true)
    setError('')
    assignmentService.mine()
      .then((data) => {
        const list = Array.isArray(data) ? data : []
        setItems(
          completedOnly
            ? list.filter((a) => a.status === 'COMPLETED')
            : activeOnly
              ? list.filter((a) => ['ASSIGNED', 'PICKED_UP'].includes(a.status))
              : list.filter((a) => a.status !== 'COMPLETED')
        )
      })
      .catch((err) => {
        setItems([])
        setError(apiError(err, 'Unable to load your delivery assignments.'))
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [completedOnly, activeOnly])

  useEffect(() => () => {
    Object.values(watchIds.current).forEach((watchId) => {
      if (navigator.geolocation) navigator.geolocation.clearWatch(watchId)
    })
    watchIds.current = {}
  }, [])

  const stopWatchFor = async (id, notifyServer = true) => {
    if (watchIds.current[id] != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIds.current[id])
      delete watchIds.current[id]
    }
    setTrackingState((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), active: false },
    }))
    if (notifyServer) {
      await assignmentService.stopLocation(id).catch(() => {})
    }
  }

  const verifyPickup = async (id) => {
    const code = (otps[id] || '').trim()
    if (code.length < 4) {
      toast.error('Enter the 6-digit pickup OTP provided by the donor')
      return
    }
    setOtpSubmitting(id)
    try {
      await assignmentService.confirmPickup(id, code)
      toast.success('Pickup confirmed! Safe travels to the recipient organization.')
      setOtps((prev) => ({ ...prev, [id]: '' }))
      load()
    } catch (err) {
      toast.error(apiError(err, 'Invalid pickup OTP'))
    } finally {
      setOtpSubmitting(null)
    }
  }

  const verifyDelivery = async (id) => {
    const code = (otps[id] || '').trim()
    if (code.length < 4) {
      toast.error('Enter the 6-digit delivery OTP provided by the recipient')
      return
    }
    setOtpSubmitting(id)
    try {
      await assignmentService.confirmDelivery(id, code)
      await stopWatchFor(id, true)
      toast.success('Delivery confirmed! Live GPS tracking has been stopped.')
      setOtps((prev) => ({ ...prev, [id]: '' }))
      load()
    } catch (err) {
      toast.error(apiError(err, 'Invalid delivery OTP'))
    } finally {
      setOtpSubmitting(null)
    }
  }

  const pushCoords = async (assignmentId, position) => {
    try {
      const res = await assignmentService.shareLocation(assignmentId, {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracyMeters: position.coords.accuracy,
      })
      setTrackingState((prev) => ({
        ...prev,
        [assignmentId]: {
          active: true,
          lastSentAt: res?.recordedAt || new Date().toISOString(),
          accuracy: Math.round(position.coords.accuracy || 0),
        },
      }))
    } catch (err) {
      toast.error(apiError(err, 'Unable to update live location'))
    }
  }

  const startTracking = (assignment) => {
    if (watchIds.current[assignment.id] != null) return
    if (!navigator.geolocation) {
      toast.error('Browser geolocation is not supported on this device')
      return
    }
    assignmentService.startLocation(assignment.id)
      .then(() => {
        let lastUpload = 0
        const watchId = navigator.geolocation.watchPosition(
          (position) => {
            if (position.coords.accuracy > 5000) {
              toast.error('GPS accuracy is too low. Move to an open area and try again.')
              return
            }
            const now = Date.now()
            if (now - lastUpload >= 12000) {
              lastUpload = now
              pushCoords(assignment.id, position)
            }
          },
          (geoError) => {
            toast.error(
              geoError.code === 1
                ? 'Location permission was denied. Enable GPS access to share live location.'
                : 'Unable to read GPS signal right now.'
            )
            stopWatchFor(assignment.id, false)
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
        )
        watchIds.current[assignment.id] = watchId
        setTrackingState((prev) => ({
          ...prev,
          [assignment.id]: { ...(prev[assignment.id] || {}), active: true },
        }))
        toast.success('Live GPS location sharing started')
      })
      .catch((err) => toast.error(apiError(err, 'Could not start live GPS sharing')))
  }

  const stopTracking = async (assignment) => {
    await stopWatchFor(assignment.id, true)
    toast.info('Live location sharing stopped')
  }

  const estimateRoute = async (assignment) => {
    setRouteLoading(assignment.id)
    try {
      const estimate = await assignmentService.route(assignment.id)
      setRoutes((current) => ({ ...current, [assignment.id]: estimate }))
    } catch (err) {
      toast.error(apiError(err, 'Unable to calculate route. Check Google Routes configuration.'))
    } finally {
      setRouteLoading(null)
    }
  }

  const handleModalConfirm = async ({ text, selected }) => {
    if (!modal) return
    setModalSubmitting(true)
    try {
      if (modal.type === 'release') {
        await stopWatchFor(modal.assignment.id, true)
        await assignmentService.release(modal.assignment.id)
        toast.info('Assignment released back to the available pool')
        load()
      } else if (modal.type === 'cancel') {
        await stopWatchFor(modal.assignment.id, true)
        await assignmentService.cancel(modal.assignment.id, text)
        toast.info('Delivery cancelled. Donor and recipient have been notified.')
        load()
      } else if (modal.type === 'incident') {
        await assignmentService.reportIncident(modal.assignment.id, {
          incidentType: selected || 'Interruption',
          description: text,
        })
        toast.success('Incident reported to the coordination team')
      }
      setModal(null)
    } catch (err) {
      toast.error(apiError(err, 'Action failed. Please try again.'))
    } finally {
      setModalSubmitting(false)
    }
  }

  const heading = completedOnly
    ? 'Delivery History'
    : activeOnly
      ? 'Active Delivery'
      : 'My Assignments'
  const subtitle = completedOnly
    ? 'Completed food rescue deliveries confirmed by recipient organizations.'
    : 'Track your route in real time and verify pickups and deliveries with 6-digit OTP codes.'

  return (
    <div className="volunteer-page volunteer-assignments space-y-6">
      <div className="volunteer-page-heading flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#234B36]">{heading}</h1>
          <p className="text-sm text-[#788078]">{subtitle}</p>
        </div>
        <button type="button" onClick={load} disabled={loading} className="btn-secondary text-xs py-2 px-3.5">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-[#e8bfb6] bg-[#fbeae6] px-4 py-3 text-sm text-[#9a3f2b]">
          <span className="flex items-center gap-2"><AlertCircle size={17} /> {error}</span>
          <button type="button" onClick={load} className="font-semibold underline cursor-pointer">Retry</button>
        </div>
      )}

      {loading ? (
        <Loader label="Loading assignments…" />
      ) : items.length === 0 ? (
        <div className="card p-12 text-center space-y-3">
          <Truck size={32} className="mx-auto text-[#A9BFA5]" />
          <p className="font-display text-base font-bold text-[#234B36]">
            {completedOnly ? 'No completed deliveries yet' : 'No active assignments'}
          </p>
          <p className="text-sm text-[#788078] max-w-md mx-auto">
            {completedOnly
              ? 'Once a recipient confirms inspection of your delivered food, it will appear in your history.'
              : 'Browse available food rescue opportunities to accept your next delivery.'}
          </p>
          {!completedOnly && (
            <Link to="/dashboard/volunteer/available" className="btn-primary text-sm inline-flex">
              Browse Available Tasks
            </Link>
          )}
        </div>
      ) : (
        <div className="volunteer-assignment-list space-y-6">
          {items.map((a) => {
            const isActive = ['ASSIGNED', 'PICKED_UP'].includes(a.status)
            const hasCoords = a.pickupLatitude != null && a.pickupLongitude != null
              && a.recipientLatitude != null && a.recipientLongitude != null
            const liveState = trackingState[a.id] || {}
            const activeStep = stepIndexFor(a.status)
            const route = routes[a.id]

            return (
              <article key={a.id} className="volunteer-assignment card p-5 sm:p-6 space-y-5">
                {/* Top Row */}
                <div className="volunteer-assignment__heading flex flex-wrap items-start justify-between gap-3">
                  <div className="volunteer-assignment__summary">
                    <div className="volunteer-assignment__photo">
                      <div className="volunteer-assignment__photo-art"><Truck size={28} /></div>
                      {a.imageUrl && <img src={a.imageUrl} alt={a.donationTitle || 'Food donation'} loading="lazy" onError={(event) => { event.currentTarget.hidden = true }} />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <StatusBadge status={a.status} />
                        <span className="text-xs font-semibold text-[#4F7957]">{a.quantity} {a.unit}</span>
                        {a.category && <span className="text-xs text-[#788078]">· {a.category}</span>}
                      </div>
                      <h2 className="font-display text-xl font-bold text-[#234B36]">{a.donationTitle}</h2>
                      {a.collectionDeadline && (
                        <p className="mt-1 text-xs text-[#788078] inline-flex items-center gap-1">
                          <Clock size={12} /> Deadline: {formatDateTime(a.collectionDeadline)}
                        </p>
                      )}
                    </div>
                  </div>

                  {isActive && (
                    <div className="flex flex-wrap items-center gap-2">
                      {liveState.active ? (
                        <button type="button" onClick={() => stopTracking(a)} className="btn-secondary text-xs py-2 px-3">
                          <Square size={13} className="fill-current" /> Stop GPS
                        </button>
                      ) : (
                        <button type="button" onClick={() => startTracking(a)} className="btn-primary text-xs py-2 px-3">
                          <Radio size={13} /> Share Live GPS
                        </button>
                      )}
                      {a.status === 'ASSIGNED' && (
                        <button
                          type="button"
                          onClick={() => setModal({ type: 'release', assignment: a })}
                          className="btn-secondary text-xs py-2 px-3 text-[#9a3f2b]"
                        >
                          <RotateCcw size={13} /> Release
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setModal({ type: 'incident', assignment: a })}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#9a5526] hover:bg-[#fef3e6] cursor-pointer"
                      >
                        <AlertTriangle size={13} /> Report issue
                      </button>
                      <button
                        type="button"
                        onClick={() => setModal({ type: 'cancel', assignment: a })}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#9a3f2b] hover:bg-[#fbeae6] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                {/* Progress Stepper */}
                <div className="volunteer-assignment__steps grid grid-cols-4 gap-2">
                  {DELIVERY_STEPS.map((step, index) => {
                    const done = index <= activeStep
                    return (
                      <div key={step.key} className="space-y-1.5">
                        <div className={`h-1.5 rounded-full transition-colors ${done ? 'bg-[#234B36]' : 'bg-[#e4e1d5]'}`} />
                        <p className={`text-[11px] font-semibold ${done ? 'text-[#234B36]' : 'text-[#788078]'}`}>
                          {step.label}
                        </p>
                      </div>
                    )
                  })}
                </div>

                {/* Live GPS Status Banner */}
                {isActive && liveState.active && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A9BFA5] bg-[#e7f1e8] px-3.5 py-2 text-xs text-[#234B36]">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <span className="h-2 w-2 rounded-full bg-[#4F7957] animate-pulse" />
                      Sharing live GPS with donor & recipient
                    </span>
                    <span className="text-[#4F7957]">
                      {liveState.lastSentAt ? `Last update ${formatRelativeTime(liveState.lastSentAt)}` : 'Waiting for GPS fix…'}
                      {liveState.accuracy ? ` (±${liveState.accuracy}m)` : ''}
                    </span>
                  </div>
                )}

                {/* Contact & Location Cards */}
                <div className="volunteer-assignment__locations grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[#F8F6EF] p-4 space-y-1">
                    <p className="font-bold text-[#234B36] flex items-center gap-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#C97952] text-[10px] font-bold text-white">P</span>
                      Pickup · {a.donorName}
                    </p>
                    <p className="text-[#788078]">{a.pickupAddress}{a.donorCity ? ` · ${a.donorCity}` : ''}</p>
                    {a.donorPhone && (
                      <a href={`tel:${a.donorPhone}`} className="inline-flex items-center gap-1.5 font-semibold text-[#4F7957] hover:underline pt-1">
                        <Phone size={12} /> {a.donorPhone}
                      </a>
                    )}
                  </div>
                  <div className="rounded-xl bg-[#F8F6EF] p-4 space-y-1">
                    <p className="font-bold text-[#234B36] flex items-center gap-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#234B36] text-[10px] font-bold text-white">D</span>
                      Drop-off · {a.recipientName}
                    </p>
                    <p className="text-[#788078]">{a.deliveryAddress || 'Confirm exact address with recipient'}{a.recipientCity ? ` · ${a.recipientCity}` : ''}</p>
                    {a.recipientPhone && (
                      <a href={`tel:${a.recipientPhone}`} className="inline-flex items-center gap-1.5 font-semibold text-[#4F7957] hover:underline pt-1">
                        <Phone size={12} /> {a.recipientPhone}
                      </a>
                    )}
                  </div>
                </div>

                {/* Food Safety Notes */}
                {(a.storageConditions || a.allergens || a.dietaryInformation || a.additionalInstructions) && (
                  <div className="rounded-xl border border-[#dfe8d8] bg-white p-3.5 text-xs space-y-1 text-[#29332C]">
                    <p className="font-bold text-[#234B36] flex items-center gap-1.5">
                      <ShieldAlert size={13} className="text-[#4F7957]" /> Handling & Special Instructions
                    </p>
                    {a.storageConditions && <p><strong>Storage:</strong> {a.storageConditions}</p>}
                    {a.allergens && <p><strong>Allergens:</strong> {a.allergens}</p>}
                    {a.dietaryInformation && <p><strong>Food details:</strong> {a.dietaryInformation}</p>}
                    {a.additionalInstructions && <p><strong>Notes:</strong> {a.additionalInstructions}</p>}
                  </div>
                )}

                {/* Single Map: LiveDeliveryMap for active tasks, static map for completed/other */}
                {isActive ? (
                  <div className="volunteer-assignment__map space-y-2.5">
                    <LiveDeliveryMap assignmentId={a.id} height="360px" />
                    {hasCoords && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => estimateRoute(a)}
                          disabled={routeLoading === a.id}
                          className="btn-secondary text-xs py-1.5 px-3"
                        >
                          <Route size={13} /> {routeLoading === a.id ? 'Calculating…' : 'Calculate road route'}
                        </button>
                        {route && (
                          <span className="text-xs font-semibold text-[#234B36]">
                            {formatDistance(route.distanceMeters)} · {formatDuration(route.duration)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ) : hasCoords ? (
                  <div className="space-y-2">
                    <GoogleMapCanvas
                      center={{
                        lat: (Number(a.pickupLatitude) + Number(a.recipientLatitude)) / 2,
                        lng: (Number(a.pickupLongitude) + Number(a.recipientLongitude)) / 2,
                      }}
                      markers={[
                        { latitude: a.pickupLatitude, longitude: a.pickupLongitude, title: `Pickup: ${a.donorName}` },
                        { latitude: a.recipientLatitude, longitude: a.recipientLongitude, title: `Drop-off: ${a.recipientName}` },
                      ]}
                      height="240px"
                    />
                    {a.completedAt && (
                      <p className="text-xs text-[#788078]">Completed on {formatDateTime(a.completedAt)}</p>
                    )}
                  </div>
                ) : null}

                {/* OTP Verification */}
                {isActive && (
                  <div className="volunteer-assignment__otp rounded-xl border border-[#e4e1d5] bg-[#F8F6EF] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#234B36]">
                        {a.status === 'ASSIGNED' ? 'Pickup OTP Verification' : 'Delivery OTP Verification'}
                      </p>
                      <p className="text-[11px] text-[#788078] mt-0.5">
                        {a.status === 'ASSIGNED'
                          ? 'Ask the donor for their 6-digit pickup code when collecting the food.'
                          : 'Ask the recipient organization for their 6-digit delivery code upon handoff.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <KeyRound size={15} className="absolute left-3 top-3 text-[#788078]" />
                        <input
                          className="input-field w-44 pl-9 font-mono text-sm tracking-widest"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder={a.status === 'ASSIGNED' ? 'Pickup OTP' : 'Delivery OTP'}
                          value={otps[a.id] || ''}
                          onChange={(e) => setOtps((prev) => ({ ...prev, [a.id]: e.target.value.replace(/\D/g, '') }))}
                        />
                      </div>
                      {a.status === 'ASSIGNED' ? (
                        <button
                          type="button"
                          disabled={otpSubmitting === a.id}
                          onClick={() => verifyPickup(a.id)}
                          className="btn-primary text-xs py-2.5 px-4"
                        >
                          <CheckCircle2 size={15} /> {otpSubmitting === a.id ? 'Verifying…' : 'Confirm Pickup'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={otpSubmitting === a.id}
                          onClick={() => verifyDelivery(a.id)}
                          className="btn-accent text-xs py-2.5 px-4"
                        >
                          <CheckCircle2 size={15} /> {otpSubmitting === a.id ? 'Verifying…' : 'Confirm Delivery'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      {/* Action Modals */}
      <ActionModal
        open={modal?.type === 'release'}
        title="Release assignment?"
        description="This will return the delivery to the available pool and switch your status back to Available."
        confirmLabel="Release Assignment"
        variant="danger"
        loading={modalSubmitting}
        onConfirm={handleModalConfirm}
        onClose={() => !modalSubmitting && setModal(null)}
      />

      <ActionModal
        open={modal?.type === 'cancel'}
        title="Cancel active delivery"
        description="Please provide a brief reason. The donor and recipient will be notified immediately so an alternative can be arranged."
        confirmLabel="Confirm Cancellation"
        variant="danger"
        showInput
        inputRequired
        inputLabel="Cancellation reason"
        inputPlaceholder="e.g., Vehicle breakdown, traffic blockage, emergency…"
        loading={modalSubmitting}
        onConfirm={handleModalConfirm}
        onClose={() => !modalSubmitting && setModal(null)}
      />

      <ActionModal
        open={modal?.type === 'incident'}
        title="Report a delivery issue"
        description="Log any traffic delay, food safety concern, address mismatch, or interruption for this assignment."
        confirmLabel="Submit Report"
        selectLabel="Issue category"
        selectOptions={['Traffic Delay', 'Address / Access Issue', 'Food Safety Concern', 'Vehicle Breakdown', 'Safety Concern', 'Other']}
        showInput
        inputRequired
        inputLabel="Describe the issue"
        inputPlaceholder="Share relevant details so the team can assist…"
        loading={modalSubmitting}
        onConfirm={handleModalConfirm}
        onClose={() => !modalSubmitting && setModal(null)}
      />
    </div>
  )
}
