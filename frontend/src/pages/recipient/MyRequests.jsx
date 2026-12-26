import { useEffect, useState } from 'react'
import { KeyRound, CheckCircle2 } from 'lucide-react'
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#234B36]">
          {completedOnly ? 'Delivery Tracking & Received Food' : 'My Requests'}
        </h1>
        <p className="text-sm text-[#788078]">
          {completedOnly
            ? 'Track delivery arrangements, verify collection, and inspect food before confirming receipt.'
            : 'Track the status of all your organization’s food requests.'}
        </p>
      </div>

      {loading ? (
        <Loader />
      ) : items.length === 0 ? (
        <div className="card p-12 text-center text-sm text-[#788078]">No requests found here yet.</div>
      ) : (
        <div className="space-y-4">
          {items.map((r) => (
            <div key={r.id} className="card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={r.status} />
                  <span className="text-xs text-[#788078]">{formatDateTime(r.createdAt)}</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#234B36]">{r.donationTitle}</h3>
                <p className="text-sm text-[#29332C]">
                  <strong>{r.quantity} {r.unit}</strong> from <strong>{r.donorName}</strong>
                </p>
                {r.volunteerName && (
                  <p className="text-xs text-[#4F7957]">Assigned Volunteer: <strong>{r.volunteerName}</strong></p>
                )}
                {(deliveryCodes[r.id] || r.deliveryOtp) && r.status === 'PICKED_UP' && (
                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFEBDD] px-3 py-1 text-xs font-semibold text-[#234B36]">
                      <KeyRound size={13} /> Delivery OTP (share on arrival): <span className="tracking-widest font-mono">{deliveryCodes[r.id] || r.deliveryOtp}</span>
                    </p>
                    {r.status === 'PICKED_UP' && (!r.deliveryOtpExpiresAt || new Date(r.deliveryOtpExpiresAt).getTime() <= Date.now()) && (
                      <button onClick={() => refreshDeliveryOtp(r)} className="block text-xs font-semibold text-[#4F7957] underline">
                        Delivery code expired? Generate a new one
                      </button>
                    )}
                  </div>
                )}
                {r.rejectionReason && (
                  <p className="text-xs text-[#9a3f2b]">Reason: {r.rejectionReason}</p>
                )}
                {r.inspectionNotes && (
                  <p className="text-xs text-[#788078]">Inspection: {r.inspectionNotes}</p>
                )}
                {r.arrangement && (
                  <div className="rounded-lg bg-[#F8F6EF] p-3 text-xs text-[#29332C]">
                    <p className="font-semibold">{r.arrangement.method.replaceAll('_', ' ')} · {r.arrangement.status.replaceAll('_', ' ')}</p>
                    {r.arrangement.representativeName && <p>Collector: {r.arrangement.representativeName}</p>}
                    {r.arrangement.instructions && <p>Instructions: {r.arrangement.instructions}</p>}
                    {r.arrangement.estimatedArrival && <p>Planned time: {formatDateTime(r.arrangement.estimatedArrival)}</p>}
                  </div>
                )}
                {pickupCodes[r.id] && (
                  <p className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFEBDD] px-3 py-1 text-xs font-semibold text-[#234B36]">
                    <KeyRound size={13} /> One-time collection code: <span className="font-mono tracking-widest">{pickupCodes[r.id]}</span>
                  </p>
                )}
                {['ASSIGNED', 'VOLUNTEER_ASSIGNED', 'PICKED_UP', 'DELIVERED'].includes(r.status) && r.assignmentId && (
                  <div className="pt-2">
                    <LiveDeliveryMap assignmentId={r.assignmentId} height="340px" />
                  </div>
                )}
              </div>

              {r.status === 'DELIVERED' && (
                <button onClick={() => confirm(r.id)} className="btn-primary text-xs py-2.5 px-4 shrink-0">
                  <CheckCircle2 size={15} /> Inspect & Confirm Receipt
                </button>
              )}
              {['ACCEPTED', 'AWAITING_ARRANGEMENT'].includes(r.status) && (
                <button onClick={() => arrangeSelfPickup(r)} className="btn-secondary text-xs py-2.5 px-4 shrink-0">
                  Arrange NGO self-pickup
                </button>
              )}
              {r.status === 'DONOR_DELIVERY_OFFERED' && r.arrangement && (
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => updateDonorDelivery(r, true)} className="btn-primary text-xs py-2.5 px-4">Confirm delivery</button>
                  <button onClick={() => updateDonorDelivery(r, false)} className="btn-secondary text-xs py-2.5 px-4">Decline</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
