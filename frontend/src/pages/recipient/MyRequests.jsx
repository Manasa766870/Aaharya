import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, CalendarDays, CheckCircle2, Clock3, Heart, KeyRound,
  Leaf, MapPin, PackageCheck, Search, Sparkles, Truck, Utensils,
} from 'lucide-react'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import { requestService, assignmentService } from '../../services/requestService'
import { useToast } from '../../context/ToastContext'
import { apiError, formatDateTime } from '../../utils/format'
import LiveDeliveryMap from '../../components/maps/LiveDeliveryMap'

export default function MyRequests({ completedOnly = false }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [pickupCodes, setPickupCodes] = useState({})
  const [deliveryCodes, setDeliveryCodes] = useState({})
  const [activeFilter, setActiveFilter] = useState('all')
  const [search, setSearch] = useState('')
  const toast = useToast()

  const load = () => {
    setLoading(true)
    requestService.mine()
      .then(async (data) => {
        const needsArrangement = new Set(['SELF_PICKUP', 'DONOR_DELIVERY_OFFERED', 'DONOR_DELIVERY', 'AWAITING_ARRANGEMENT'])
        const enriched = await Promise.all(data.map(async (request) => {
          if (!needsArrangement.has(request.status)) return request
          try {
            return { ...request, arrangement: await requestService.arrangement(request.id) }
          } catch (error) {
            if (error.response?.status === 404) return request
            throw error
          }
        }))
        setItems(
          completedOnly
            ? enriched.filter((r) => ['ACCEPTED', 'VOLUNTEER_ASSIGNED', 'PICKED_UP', 'DELIVERED', 'COMPLETED', 'SELF_PICKUP', 'DONOR_DELIVERY_OFFERED', 'DONOR_DELIVERY', 'AWAITING_ARRANGEMENT'].includes(r.status))
            : enriched
        )
      })
      .catch((error) => toast.error(apiError(error, 'Unable to load your requests')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
  load()
}, [completedOnly])
 useEffect(() => {
  const pickedUpRequests = items.filter(
    (r) => r.status === 'PICKED_UP' && !deliveryCodes[r.id] && !r.deliveryOtp
  )

  pickedUpRequests.forEach(async (request) => {
    try {
      const result = await requestService.refreshDeliveryOtp(request.id)

      if (result?.deliveryOtp) {
        setDeliveryCodes((current) => ({
          ...current,
          [request.id]: result.deliveryOtp,
        }))
      }
    } catch (error) {
      console.error('Unable to retrieve delivery OTP:', error)
    }
  })
}, [items])
  const confirm = async (id) => {
    const notes = window.prompt('Inspection note (optional):', 'Inspected and received in good condition')
    if (notes === null) return
    try {
      await requestService.confirmReceived(id, notes)
      const request = items.find((item) => item.id === id)
      if (request?.assignmentId) {
        const rating = Number(window.prompt('Volunteer rating (1-5):', '5'))
        if (rating >= 1 && rating <= 5) {
          await assignmentService.submitFeedback(request.assignmentId, { rating, comment: notes || '' })
        }
      }
      toast.success('Receipt confirmed! Thank you for completing this rescue.')
      load()
    } catch (err) {
      toast.error(apiError(err, 'Unable to confirm receipt'))
    }
  }

  const refreshDeliveryOtp = async (request) => {
    try {
      const refreshed = await requestService.refreshDeliveryOtp(request.id)
      if (refreshed?.deliveryOtp) {
        setDeliveryCodes((current) => ({ ...current, [request.id]: refreshed.deliveryOtp }))
      }
      toast.success('A new delivery code was generated and sent to you')
    } catch (error) {
      toast.error(apiError(error, 'Unable to refresh delivery code'))
    }
  }

  const arrangeSelfPickup = async (request) => {
    const representativeName = window.prompt('Name of the person collecting the food:')
    if (!representativeName?.trim()) return
    const collectionTime = new Date(Date.now() + 60 * 60 * 1000).toISOString()
    const instructions = window.prompt('Pickup instructions for the donor (optional):', '') ?? ''
    try {
      const arrangement = await requestService.selfPickup(request.id, {
        representativeName,
        collectionTime,
        instructions,
      })
      setPickupCodes((current) => ({ ...current, [request.id]: arrangement.oneTimePickupCode }))
      toast.success('Self-pickup confirmed. Share the collection code with the donor at pickup.')
      load()
    } catch (error) {
      toast.error(apiError(error, 'Unable to arrange self-pickup'))
    }
  }

  const updateDonorDelivery = async (request, confirmOffer) => {
    try {
      if (confirmOffer) await requestService.confirmDonorDelivery(request.arrangement.id)
      else await requestService.declineDonorDelivery(request.arrangement.id)
      toast.success(confirmOffer ? 'Donor delivery confirmed' : 'Delivery offer declined')
      load()
    } catch (error) {
      toast.error(apiError(error, 'Unable to update the delivery arrangement'))
    }

  }

  const activeStatuses = ['ACCEPTED', 'AWAITING_ARRANGEMENT', 'ASSIGNED', 'VOLUNTEER_ASSIGNED', 'PICKED_UP']
  const deliveredStatuses = ['DELIVERED', 'COMPLETED', 'SELF_PICKUP', 'DONOR_DELIVERY']
  const activeCount = items.filter((item) => activeStatuses.includes(item.status)).length
  const deliveredCount = items.filter((item) => deliveredStatuses.includes(item.status)).length
  const normalizedSearch = search.trim().toLowerCase()
  const visibleItems = items.filter((item) => {
    const matchesFilter = activeFilter === 'all'
      || (activeFilter === 'active' && activeStatuses.includes(item.status))
      || (activeFilter === 'delivered' && deliveredStatuses.includes(item.status))
    const matchesSearch = !normalizedSearch
      || `${item.donationTitle || ''} ${item.donorName || ''}`.toLowerCase().includes(normalizedSearch)
    return matchesFilter && matchesSearch
  })

  return (
    <div className="recipient-requests space-y-6 sm:space-y-8">
      <section className="requests-hero">
        <div className="requests-hero__copy">
          <span className="requests-eyebrow"><Sparkles size={14} /> GOOD FOOD, CLOSER TO HOME</span>
          <h1>{completedOnly ? 'Every delivery, right on track.' : 'A little hope is on its way.'}</h1>
          <p>
            {completedOnly
              ? 'Follow your food from pickup to arrival, and confirm when it reaches your community.'
              : 'See how your food requests are moving, and find more fresh food for your community.'}
          </p>
          <Link to="/dashboard/recipient/discover" className="requests-hero__button">
            <Search size={16} /> Explore available food <ArrowRight size={16} />
          </Link>
        </div>
        <div className="requests-hero__art" aria-hidden="true">
          <div className="requests-art-orbit requests-art-orbit--one" />
          <div className="requests-art-orbit requests-art-orbit--two" />
          <div className="requests-art-globe"><Leaf size={54} strokeWidth={1.5} /></div>
          <div className="requests-art-chip requests-art-chip--top"><Utensils size={15} /> Food rescued</div>
          <div className="requests-art-chip requests-art-chip--bottom"><Heart size={15} fill="currentColor" /> Hope delivered</div>
          <span className="requests-art-spark requests-art-spark--one">✳</span>
          <span className="requests-art-spark requests-art-spark--two">✦</span>
        </div>
      </section>

      {!loading && (
        <section className="requests-stats" aria-label="Request summary">
          <article className="requests-stat">
            <span className="requests-stat__icon"><PackageCheck size={19} /></span>
            <div><p>Total requests</p><strong>{items.length}</strong></div>
            <span className="requests-stat__note">Your community</span>
          </article>
          <article className="requests-stat">
            <span className="requests-stat__icon requests-stat__icon--mint"><Truck size={19} /></span>
            <div><p>On the way</p><strong>{activeCount}</strong></div>
            <span className="requests-stat__note">In progress</span>
          </article>
          <article className="requests-stat">
            <span className="requests-stat__icon requests-stat__icon--gold"><Heart size={19} /></span>
            <div><p>Delivered</p><strong>{deliveredCount}</strong></div>
            <span className="requests-stat__note">Meals received</span>
          </article>
        </section>
      )}

      <section className="requests-list-section">
        <div className="requests-list-heading">
          <div>
            <span className="requests-eyebrow"><Leaf size={14} /> YOUR FOOD JOURNEY</span>
            <h2>{completedOnly ? 'Delivery tracking' : 'Your requests'}</h2>
            <p>Every update brings good food one step closer.</p>
          </div>
          <div className="requests-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search requests"
              placeholder="Search requests"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="requests-toolbar">
          <div className="requests-filters" role="group" aria-label="Filter requests">
            {[
              { id: 'all', label: 'All requests' },
              { id: 'active', label: 'In progress' },
              { id: 'delivered', label: 'Delivered' },
            ].map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={activeFilter === filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`requests-filter${activeFilter === filter.id ? ' is-active' : ''}`}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <span className="requests-result-count">
            {visibleItems.length} {visibleItems.length === 1 ? 'request' : 'requests'}
          </span>
        </div>

      {loading ? (
        <Loader />
      ) : visibleItems.length === 0 ? (
        <div className="requests-empty">
          <div className="requests-empty__icon"><Leaf size={27} /></div>
          <h3>{items.length === 0 ? 'Your next good thing starts here.' : 'No requests match that search.'}</h3>
          <p>{items.length === 0 ? 'Explore available food and send your first request.' : 'Try another name or switch to a different filter.'}</p>
          {items.length === 0 && (
            <Link to="/dashboard/recipient/discover" className="btn-primary mt-4">
              Find available food <ArrowRight size={15} />
            </Link>
          )}
        </div>
      ) : (
        <div className="requests-grid">
          {visibleItems.map((r) => {
            const imageUrl = r.donationImageUrl || r.imageUrl || r.donation?.imageUrl
            return (
              <article key={r.id} className="request-card">
                <div className="request-card__main">
                  <div className="request-card__photo">
                    <div className="request-card__photo-art" aria-hidden="true">
                      <span className="request-card__photo-leaf"><Leaf size={35} /></span>
                      <span className="request-card__photo-sun" />
                    </div>
                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt={r.donationTitle || 'Requested food'}
                        loading="lazy"
                        onError={(event) => { event.currentTarget.hidden = true }}
                      />
                    )}
                    {r.urgent && <span className="request-card__urgent">Fresh pick</span>}
                  </div>
                  <div className="request-card__details">
                    <div className="request-card__meta">
                      <StatusBadge status={r.status} />
                      <span><CalendarDays size={13} /> {formatDateTime(r.createdAt)}</span>
                    </div>
                    <h3>{r.donationTitle}</h3>
                    <div className="request-card__quantity">
                      <Utensils size={15} />
                      <strong>{r.quantity} {r.unit}</strong>
                      <span>requested</span>
                    </div>
                    <div className="request-card__people">
                      <span><MapPin size={14} /> From <strong>{r.donorName}</strong></span>
                      {r.volunteerName && <span><Truck size={14} /> Volunteer <strong>{r.volunteerName}</strong></span>}
                    </div>
                  </div>
                  <div className="request-card__actions">
                    {r.status === 'DELIVERED' && (
                      <button onClick={() => confirm(r.id)} className="btn-primary request-action">
                        <CheckCircle2 size={15} /> Inspect & confirm
                      </button>
                    )}
                    {['ACCEPTED', 'AWAITING_ARRANGEMENT'].includes(r.status) && (
                      <button onClick={() => arrangeSelfPickup(r)} className="btn-secondary request-action">
                        Arrange self-pickup
                      </button>
                    )}
                    {r.status === 'DONOR_DELIVERY_OFFERED' && r.arrangement && (
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => updateDonorDelivery(r, true)} className="btn-primary request-action">Confirm delivery</button>
                        <button onClick={() => updateDonorDelivery(r, false)} className="btn-secondary request-action">Decline</button>
                      </div>
                    )}
                  </div>
                </div>

                {(deliveryCodes[r.id] || r.deliveryOtp) && r.status === 'PICKED_UP' && (
                  <div className="request-card__notice">
                    <KeyRound size={16} />
                    <span>Delivery code <strong>{deliveryCodes[r.id] || r.deliveryOtp}</strong> <small>Share on arrival</small></span>
                    {(!r.deliveryOtpExpiresAt || new Date(r.deliveryOtpExpiresAt).getTime() <= Date.now()) && (
                      <button onClick={() => refreshDeliveryOtp(r)}>Generate a new code</button>
                    )}
                  </div>
                )}
                {pickupCodes[r.id] && (
                  <div className="request-card__notice">
                    <KeyRound size={16} />
                    <span>Collection code <strong>{pickupCodes[r.id]}</strong></span>
                  </div>
                )}
                {r.arrangement && (
                  <div className="request-card__arrangement">
                    <span className="request-card__arrangement-icon"><Clock3 size={16} /></span>
                    <div>
                      <strong>{r.arrangement.method.replaceAll('_', ' ')} · {r.arrangement.status.replaceAll('_', ' ')}</strong>
                      {r.arrangement.representativeName && <p>Collector: {r.arrangement.representativeName}</p>}
                      {r.arrangement.instructions && <p>Instructions: {r.arrangement.instructions}</p>}
                      {r.arrangement.estimatedArrival && <p>Planned time: {formatDateTime(r.arrangement.estimatedArrival)}</p>}
                    </div>
                  </div>
                )}
                {r.rejectionReason && <p className="request-card__message request-card__message--error">Reason: {r.rejectionReason}</p>}
                {r.inspectionNotes && <p className="request-card__message">Inspection: {r.inspectionNotes}</p>}
                {['ASSIGNED', 'VOLUNTEER_ASSIGNED', 'PICKED_UP', 'DELIVERED'].includes(r.status) && r.assignmentId && (
                  <div className="request-card__map">
                    <div className="request-card__map-heading"><span><Truck size={15} /> Live delivery</span><span className="request-live-dot">Updates live</span></div>
                    <LiveDeliveryMap assignmentId={r.assignmentId} height="300px" />
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
      </section>

      <aside className="requests-footer-banner">
        <span className="requests-footer-banner__icon"><Heart size={20} fill="currentColor" /></span>
        <div><strong>Good food is even better when it’s shared.</strong><p>Discover surplus food and help more meals find a home.</p></div>
        <Link to="/dashboard/recipient/discover" aria-label="Explore available food"><ArrowRight size={19} /></Link>
      </aside>
    </div>
  )
}
