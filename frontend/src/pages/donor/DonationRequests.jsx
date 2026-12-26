import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, X, KeyRound } from 'lucide-react'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import { requestService } from '../../services/requestService'
import { useToast } from '../../context/ToastContext'
import { apiError, formatDateTime } from '../../utils/format'
import LiveDeliveryMap from '../../components/maps/LiveDeliveryMap'

export default function DonationRequests() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [pickupCodes, setPickupCodes] = useState({})
  const [searchParams] = useSearchParams()
  const donationId = searchParams.get('donationId')
  const toast = useToast()

  const load = (filterDonationId = donationId) => {
    setLoading(true)
    requestService.incoming()
      .then(async (data) => {
        const filtered = filterDonationId
          ? data.filter((request) => String(request.donationId) === filterDonationId)
          : data
        const needsArrangement = new Set(['SELF_PICKUP', 'DONOR_DELIVERY_OFFERED', 'DONOR_DELIVERY', 'AWAITING_ARRANGEMENT'])
        const enriched = await Promise.all(filtered.map(async (request) => {
          if (!needsArrangement.has(request.status)) return request
          try {
            return { ...request, arrangement: await requestService.arrangement(request.id) }
          } catch (error) {
            if (error.response?.status === 404) return request
            throw error
          }
        }))
        setItems(enriched)
      })
      .catch((error) => toast.error(apiError(error, 'Unable to load incoming requests')))
      .finally(() => setLoading(false))
  }

  useEffect(() => load(donationId), [donationId])

  const approve = async (id) => {
    try {
      const approved = await requestService.approve(id)
      if (approved?.pickupOtp) {
        setPickupCodes((current) => ({ ...current, [approved.id]: approved.pickupOtp }))
      }
      toast.success('Request approved! A volunteer pickup OTP has been generated.')
      load()
    } catch (err) {
      toast.error(apiError(err, 'Unable to approve request'))
    }
  }

  const reject = async (id) => {
    const reason = window.prompt('Optional reason for declining this request:', 'Unable to fulfill at this time')
    if (reason === null) return
    try {
      await requestService.reject(id, reason)
      toast.info('Request declined')
      load()
    } catch (err) {
      toast.error(apiError(err, 'Unable to decline request'))
    }
  }

  const refreshPickupOtp = async (request) => {
    try {
      const refreshed = await requestService.refreshPickupOtp(request.id)
      if (refreshed?.pickupOtp) {
        setPickupCodes((current) => ({ ...current, [request.id]: refreshed.pickupOtp }))
      }
      toast.success('A new pickup code was generated and sent to you')
      load()
    } catch (error) {
      toast.error(apiError(error, 'Unable to refresh pickup code'))
    }
  }

  const arrangeDonorDelivery = async (request) => {
    const instructions = window.prompt('Delivery details and instructions:')
    if (!instructions?.trim()) return
    const defaultArrival = new Date(Date.now() + 60 * 60 * 1000).toISOString()
    const estimatedArrival = window.prompt('Estimated arrival (ISO date/time):', defaultArrival)
    if (!estimatedArrival || Number.isNaN(new Date(estimatedArrival).getTime())) return
    try {
      await requestService.offerDonorDelivery(request.id, {
        instructions,
        estimatedArrival: new Date(estimatedArrival).toISOString(),
      })
      toast.success('Delivery offer sent to the recipient')
      load()
    } catch (error) {
      toast.error(apiError(error, 'Unable to offer donor-arranged delivery'))
    }
  }

  const verifySelfPickup = async (request) => {
    const code = window.prompt('Enter the one-time collection code provided by the organization:')
    if (!code) return
    try {
      await requestService.verifySelfPickup(request.arrangement.id, code)
      toast.success('Collection verified')
      load()
    } catch (error) {
      toast.error(apiError(error, 'Unable to verify collection'))
    }
  }

  const markDelivered = async (request) => {
    try {
      await requestService.markDonorDelivered(request.arrangement.id)
      toast.success('Recipient notified to inspect and confirm delivery')
      load()
    } catch (error) {
      toast.error(apiError(error, 'Unable to update delivery status'))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#234B36]">
          {donationId ? 'Requests for This Donation' : 'Incoming Requests'}
        </h1>
        <p className="text-sm text-[#788078]">Approve requests to reserve quantities, track volunteer delivery, or arrange self-pickup and donor delivery.</p>
        {donationId && (
          <Link to="/dashboard/donor/requests" className="mt-1 inline-block text-xs font-semibold text-[#4F7957] hover:underline">
            View all incoming requests
          </Link>
        )}
      </div>

      {loading ? (
        <Loader />
      ) : items.length === 0 ? (
        <div className="card p-12 text-center text-sm text-[#788078]">
          {donationId ? 'No requests were found for this donation.' : 'No incoming requests yet.'}
        </div>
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
                  <strong>{r.recipientName}</strong> {r.recipientVerified ? '✓' : ''} requested{' '}
                  <strong>{r.quantity} {r.unit}</strong>
                </p>
                {r.notes && <p className="text-xs text-[#788078]">Note: {r.notes}</p>}
                {(pickupCodes[r.id] || r.pickupOtp) && ['ACCEPTED', 'VOLUNTEER_ASSIGNED'].includes(r.status) && (
                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFEBDD] px-3 py-1 text-xs font-semibold text-[#234B36]">
                      <KeyRound size={13} /> Pickup OTP (share with volunteer): <span className="tracking-widest font-mono">{pickupCodes[r.id] || r.pickupOtp}</span>
                    </p>
                    {r.pickupOtpExpiresAt && (
                      <p className="text-xs text-[#788078]">Valid until {formatDateTime(r.pickupOtpExpiresAt)} or until pickup is confirmed.</p>
                    )}
                    {(!r.pickupOtpExpiresAt || new Date(r.pickupOtpExpiresAt).getTime() <= Date.now()) && (
                      <button onClick={() => refreshPickupOtp(r)} className="block text-xs font-semibold text-[#4F7957] underline">
                        Pickup code expired? Generate a new one
                      </button>
                    )}
                  </div>
                )}
                {r.volunteerName && (
                  <p className="text-xs text-[#4F7957]">Assigned Volunteer: <strong>{r.volunteerName}</strong></p>
                )}
                {['ASSIGNED', 'VOLUNTEER_ASSIGNED', 'PICKED_UP', 'DELIVERED'].includes(r.status) && r.assignmentId && (
                  <div className="pt-2">
                    <LiveDeliveryMap assignmentId={r.assignmentId} height="340px" />
                  </div>
                )}
                {r.arrangement && (
                  <div className="rounded-lg bg-[#F8F6EF] p-3 text-xs text-[#29332C]">
                    <p className="font-semibold">{r.arrangement.method.replaceAll('_', ' ')} · {r.arrangement.status.replaceAll('_', ' ')}</p>
                    {r.arrangement.representativeName && <p>Collector: {r.arrangement.representativeName}</p>}
                    {r.arrangement.instructions && <p>Instructions: {r.arrangement.instructions}</p>}
                    {r.arrangement.estimatedArrival && <p>Planned time: {formatDateTime(r.arrangement.estimatedArrival)}</p>}
                  </div>
                )}
              </div>

              {r.status === 'REQUESTED' && (
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => approve(r.id)} className="btn-primary text-xs py-2 px-3.5">
                    <Check size={15} /> Approve
                  </button>
                  <button onClick={() => reject(r.id)} className="btn-secondary text-xs py-2 px-3.5 text-[#9a3f2b]">
                    <X size={15} /> Decline
                  </button>
                </div>
              )}
              {['ACCEPTED', 'AWAITING_ARRANGEMENT'].includes(r.status) && (
                <button onClick={() => arrangeDonorDelivery(r)} className="btn-secondary text-xs py-2 px-3.5 shrink-0">
                  Arrange donor delivery
                </button>
              )}
              {r.status === 'SELF_PICKUP' && r.arrangement && (
                <button onClick={() => verifySelfPickup(r)} className="btn-primary text-xs py-2 px-3.5 shrink-0">
                  Verify collection
                </button>
              )}
              {r.status === 'DONOR_DELIVERY' && r.arrangement && (
                <button onClick={() => markDelivered(r)} className="btn-primary text-xs py-2 px-3.5 shrink-0">
                  Mark delivered
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
