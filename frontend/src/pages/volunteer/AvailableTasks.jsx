import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MapPin, ArrowRight, Truck, Route, Clock, Package, ShieldAlert,
  Navigation, RefreshCw, AlertCircle, CheckCircle2, Info, Search, X,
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
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [sortBy, setSortBy] = useState('deadline')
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

  const categories = useMemo(
    () => [...new Set(items.map((item) => item.category).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
    [items]
  )

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return items
      .filter((item) => {
        if (category && item.category !== category) return false
        if (!query) return true
        const searchable = [
          item.donationTitle,
          item.category,
          item.donorName,
          item.recipientName,
          item.pickupAddress,
          item.deliveryAddress,
          item.donorCity,
          item.recipientCity,
        ].filter(Boolean).join(' ').toLocaleLowerCase()
        return searchable.includes(query)
      })
      .sort((first, second) => {
        if (sortBy === 'quantity') return Number(second.quantity || 0) - Number(first.quantity || 0)
        const firstDeadline = Date.parse(first.collectionDeadline)
        const secondDeadline = Date.parse(second.collectionDeadline)
        if (Number.isNaN(firstDeadline)) return Number.isNaN(secondDeadline) ? 0 : 1
        if (Number.isNaN(secondDeadline)) return -1
        return firstDeadline - secondDeadline
      })
  }, [items, search, category, sortBy])

  const clearFilters = () => {
    setSearch('')
    setCategory('')
    setSortBy('deadline')
  }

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
    <div className="volunteer-page space-y-6">
      <div className="volunteer-page-heading flex flex-wrap items-end justify-between gap-3">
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

      {!loading && items.length > 0 && (
        <section className="card p-4 sm:p-5" aria-label="Filter delivery opportunities">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-base font-bold text-[#234B36]">Find a delivery that fits</p>
              <p className="mt-0.5 text-xs text-[#788078]">
                {filteredItems.length} of {items.length} open {items.length === 1 ? 'opportunity' : 'opportunities'}
              </p>
            </div>
            {(search || category || sortBy !== 'deadline') && (
              <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F7957] hover:text-[#234B36]">
                <X size={14} /> Clear filters
              </button>
            )}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(15rem,1.5fr)_minmax(10rem,1fr)_minmax(10rem,1fr)]">
            <label className="relative">
              <span className="sr-only">Search deliveries</span>
              <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#788078]" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="input-field pl-10"
                placeholder="Search food, donor, recipient, or area"
              />
            </label>
            <label>
              <span className="sr-only">Filter by food category</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)} className="input-field">
                <option value="">All food categories</option>
                {categories.map((itemCategory) => (
                  <option key={itemCategory} value={itemCategory}>{itemCategory}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Sort delivery opportunities</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="input-field">
                <option value="deadline">Sort: Soonest pickup</option>
                <option value="quantity">Sort: Largest quantity</option>
              </select>
            </label>
          </div>
        </section>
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
      ) : filteredItems.length === 0 ? (
        <div className="card p-10 text-center space-y-3">
          <Search size={30} className="mx-auto text-[#A9BFA5]" />
          <div>
            <p className="font-display text-base font-bold text-[#234B36]">No deliveries match those filters</p>
            <p className="mt-1 text-sm text-[#788078]">Try another search or show every available opportunity.</p>
          </div>
          <button type="button" onClick={clearFilters} className="btn-secondary mx-auto text-sm">Show all deliveries</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {filteredItems.map((a) => {
            const hasCoords = a.pickupLatitude != null && a.pickupLongitude != null
              && a.recipientLatitude != null && a.recipientLongitude != null
            const route = routes[a.id]
            const mapOpen = expandedMapId === a.id

            return (
              <article key={a.id} className="volunteer-opportunity card p-4 sm:p-5 flex flex-col gap-4">
                <div className="volunteer-opportunity__photo">
                  <div className="volunteer-opportunity__photo-art"><Package size={35} /></div>
                  {a.imageUrl && (
                    <img
                      src={a.imageUrl}
                      alt={a.donationTitle || 'Food donation'}
                      loading="lazy"
                      onError={(event) => { event.currentTarget.hidden = true }}
                    />
                  )}
                  <span className="volunteer-opportunity__available">Available</span>
                </div>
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
