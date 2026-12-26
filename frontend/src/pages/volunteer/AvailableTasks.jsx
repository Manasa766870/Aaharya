import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MapPin, ArrowRight, Truck, Route, Clock, Package, ShieldAlert,
  Navigation, RefreshCw, AlertCircle, CheckCircle2, Info,
} from 'lucide-react'
import Loader from '../../components/common/Loader'
import ActionModal from '../../components/common/ActionModal'
import { assignmentService } from '../../services/requestService'
import { useToast } from '../../context/ToastContext'
import { apiError, formatDateTime, formatDistance, formatDuration } from '../../utils/format'
import GoogleMapCanvas from '../../components/maps/GoogleMapCanvas'

export default function AvailableTasks() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [routes, setRoutes] = useState({})
  const [routeLoading, setRouteLoading] = useState(null)
  const [expandedMapId, setExpandedMapId] = useState(null)
  const [acceptTarget, setAcceptTarget] = useState(null)
  const [declineTarget, setDeclineTarget] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()

  const load = () => {
    setLoading(true)
    setError('')
    assignmentService.available()
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => {
        setItems([])
        setError(apiError(err, 'Unable to load available delivery opportunities.'))
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const confirmAccept = async () => {
    if (!acceptTarget) return
    setSubmitting(true)
    try {
      await assignmentService.accept(acceptTarget.id)
      toast.success('Delivery accepted! Redirecting to your active delivery workspace.')
      setAcceptTarget(null)
      navigate('/dashboard/volunteer/active')
    } catch (err) {
      toast.error(apiError(err, 'Unable to accept assignment. It may have already been claimed.'))
      load()
    } finally {
      setSubmitting(false)
    }
  }

  const confirmDecline = async ({ text }) => {
    if (!declineTarget) return
    setSubmitting(true)
    try {
      await assignmentService.decline(declineTarget.id, text || 'Schedule or transport unavailable')
      toast.info('Opportunity declined')
      setDeclineTarget(null)
      load()
    } catch (err) {
      toast.error(apiError(err, 'Unable to decline assignment'))
    } finally {
      setSubmitting(false)
    }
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Available Delivery Opportunities</h1>
          <p className="text-sm text-[#788078]">
            Review pickup details, route estimates, and food handling requirements before independently accepting a task.
          </p>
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
        <Loader label="Checking open opportunities…" />
      ) : items.length === 0 ? (
        <div className="card p-12 text-center space-y-2">
          <Truck size={32} className="mx-auto text-[#A9BFA5]" />
          <p className="font-display text-base font-bold text-[#234B36]">No open delivery opportunities</p>
          <p className="text-sm text-[#788078] max-w-md mx-auto">
            Opportunities appear when a donation request is approved and matches your carrying capacity while your status is set to Available.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {items.map((a) => {
            const hasCoords = a.pickupLatitude != null && a.pickupLongitude != null
              && a.recipientLatitude != null && a.recipientLongitude != null
            const route = routes[a.id]
            const mapOpen = expandedMapId === a.id

            return (
              <article key={a.id} className="card p-5 flex flex-col gap-4">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center rounded-full bg-[#e7f1e8] px-2.5 py-0.5 text-[11px] font-semibold text-[#234B36]">
                      {a.category || 'Food Rescue'}
                    </span>
                    <h2 className="font-display text-lg font-bold text-[#234B36] mt-1.5">{a.donationTitle}</h2>
                    <p className="text-xs text-[#4F7957] font-semibold mt-0.5 flex items-center gap-1.5">
                      <Package size={13} /> {a.quantity} {a.unit}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#fef3e6] border border-[#e7c5a1] px-3 py-2 text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9a5526]">Pickup Deadline</p>
                    <p className="text-xs font-bold text-[#9a5526] mt-0.5 inline-flex items-center gap-1">
                      <Clock size={12} /> {formatDateTime(a.collectionDeadline)}
                    </p>
                  </div>
                </div>

                {/* Pickup -> Dropoff Timeline */}
                <div className="rounded-xl bg-[#F8F6EF] p-4 space-y-3 text-xs">
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C97952] text-white text-[10px] font-bold">P</span>
                      <span className="h-5 w-px bg-[#d8d3c1] my-1" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-[#234B36]">Pickup · {a.donorName}</p>
                      <p className="text-[#788078] mt-0.5">{a.pickupAddress}{a.donorCity ? ` · ${a.donorCity}` : ''}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#234B36] text-white text-[10px] font-bold shrink-0">D</span>
                    <div className="min-w-0">
                      <p className="font-bold text-[#234B36]">Drop-off · {a.recipientName}</p>
                      <p className="text-[#788078] mt-0.5">{a.deliveryAddress || a.recipientCity || 'Confirmed upon acceptance'}</p>
                    </div>
                  </div>
                </div>

                {/* Handling / Special Instructions */}
                {(a.storageConditions || a.allergens || a.dietaryInformation || a.additionalInstructions) && (
                  <div className="rounded-xl border border-[#dfe8d8] bg-white p-3.5 text-xs space-y-1.5 text-[#29332C]">
                    <p className="font-bold text-[#234B36] flex items-center gap-1.5">
                      <ShieldAlert size={13} className="text-[#4F7957]" /> Handling & Transport Details
                    </p>
                    {a.storageConditions && <p><strong>Storage:</strong> {a.storageConditions}</p>}
                    {a.allergens && <p><strong>Allergens:</strong> {a.allergens}</p>}
                    {a.dietaryInformation && <p><strong>Dietary info:</strong> {a.dietaryInformation}</p>}
                    {a.additionalInstructions && <p><strong>Instructions:</strong> {a.additionalInstructions}</p>}
                  </div>
                )}

                {/* Route Estimate & Map Preview */}
                {hasCoords && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => estimateRoute(a)}
                          disabled={routeLoading === a.id}
                          className="btn-secondary text-xs py-1.5 px-3"
                        >
                          <Route size={13} /> {routeLoading === a.id ? 'Calculating…' : route ? 'Refresh route' : 'Estimate road route'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedMapId(mapOpen ? null : a.id)}
                          className="btn-secondary text-xs py-1.5 px-3"
                        >
                          <MapPin size={13} /> {mapOpen ? 'Hide map' : 'Inspect map'}
                        </button>
                      </div>
                      <a
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F7957] hover:underline"
                        href={`https://www.google.com/maps/dir/?api=1&origin=${a.pickupLatitude},${a.pickupLongitude}&destination=${a.recipientLatitude},${a.recipientLongitude}&travelmode=driving`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Navigation size={12} /> Open in Google Maps
                      </a>
                    </div>

                    {route && (
                      <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[#e7f1e8] px-3.5 py-2 text-xs font-semibold text-[#234B36]">
                        <span>Distance: {formatDistance(route.distanceMeters)}</span>
                        <span>Est. travel time: {formatDuration(route.duration)}</span>
                      </div>
                    )}

                    {mapOpen && (
                      <GoogleMapCanvas
                        center={{
                          lat: (Number(a.pickupLatitude) + Number(a.recipientLatitude)) / 2,
                          lng: (Number(a.pickupLongitude) + Number(a.recipientLongitude)) / 2,
                        }}
                        markers={[
                          { latitude: a.pickupLatitude, longitude: a.pickupLongitude, title: `Pickup: ${a.donorName}` },
                          { latitude: a.recipientLatitude, longitude: a.recipientLongitude, title: `Drop-off: ${a.recipientName}` },
                        ]}
                        height="250px"
                      />
                    )}
                  </div>
                )}

                <div className="mt-auto flex items-center gap-2 pt-2 border-t border-[#efece2]">
                  <button
                    type="button"
                    onClick={() => setAcceptTarget(a)}
                    className="btn-primary flex-1 py-2.5 text-sm"
                  >
                    <CheckCircle2 size={15} /> Accept Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeclineTarget(a)}
                    className="btn-secondary py-2.5 px-4 text-sm"
                  >
                    Decline
                  </button>
                </div>

                <p className="text-[11px] text-[#788078] flex items-center gap-1 -mt-2">
                  <Info size={12} /> Contact phone numbers are unlocked once you confirm acceptance.
                </p>
              </article>
            )
          })}
        </div>
      )}

      {/* Accept Confirmation Modal */}
      <ActionModal
        open={Boolean(acceptTarget)}
        title="Confirm delivery availability"
        description={
          acceptTarget
            ? `You are accepting "${acceptTarget.donationTitle}" (${acceptTarget.quantity} ${acceptTarget.unit}) from ${acceptTarget.donorName} to ${acceptTarget.recipientName}. Your availability will switch to Busy until completion.`
            : ''
        }
        confirmLabel="Confirm & Accept"
        loading={submitting}
        onConfirm={confirmAccept}
        onClose={() => !submitting && setAcceptTarget(null)}
      />

      {/* Decline Modal */}
      <ActionModal
        open={Boolean(declineTarget)}
        title="Decline delivery opportunity"
        description={declineTarget ? `Let the team know why you are skipping "${declineTarget.donationTitle}".` : ''}
        confirmLabel="Decline Opportunity"
        variant="danger"
        showInput
        inputLabel="Reason (optional)"
        inputPlaceholder="e.g., Outside my travel range, vehicle unavailable…"
        loading={submitting}
        onConfirm={confirmDecline}
        onClose={() => !submitting && setDeclineTarget(null)}
      />
    </div>
  )
}
