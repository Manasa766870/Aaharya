import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, MapPin, Clock, ShieldCheck, AlertTriangle, CheckCircle2, Sparkles, ThermometerSnowflake } from 'lucide-react'
import Navbar from '../../components/common/Navbar'
import Footer from '../../components/common/Footer'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import { donationService } from '../../services/donationService'
import { requestService } from '../../services/requestService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { apiError, formatDateTime } from '../../utils/format'
import Seo from '../../components/common/Seo'
import GoogleMapCanvas from '../../components/maps/GoogleMapCanvas'

export default function DonationDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { auth } = useAuth()
  const toast = useToast()

  const [donation, setDonation] = useState(null)
  const [history, setHistory] = useState([])
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [qty, setQty] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      donationService.detail(id),
      donationService.history(id).catch(() => []),
    ])
      .then(([d, h]) => {
        setDonation(d)
        setHistory(h)
        setQty(String(d.availableQuantity || ''))
        if (auth && (auth.role === 'ADMIN' || auth.id === d.donorId)) {
          donationService.matches(id).then(setMatches).catch(() => setMatches([]))
        }
      })
      .catch(() => setDonation(null))
      .finally(() => setLoading(false))
  }, [id, auth])

  const submitRequest = async (e) => {
    e.preventDefault()
    if (!auth) {
      navigate('/login')
      return
    }
    setSubmitting(true)
    try {
      await requestService.create({ donationId: Number(id), quantity: Number(qty), notes })
      toast.success('Food request submitted! Track approval in your dashboard.')
      navigate('/dashboard/recipient/requests')
    } catch (err) {
      toast.error(apiError(err, 'Unable to submit request'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6EF]">
      <Seo
        title={donation?.title ? `${donation.title} | AAHARYA Donation` : 'Donation Details | AAHARYA'}
        description="View available surplus food donation details and recipient request information."
        noindex
      />
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 lg:px-8 py-10">
        <Link to="/explore" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#788078] hover:text-[#234B36] mb-6">
          <ArrowLeft size={16} /> Back to Explore Donations
        </Link>

        {loading ? (
          <Loader label="Loading donation details…" />
        ) : !donation ? (
          <div className="card p-12 text-center">
            <h2 className="font-display text-xl font-bold text-[#234B36]">Donation not found</h2>
            <p className="text-sm text-[#788078] mt-1">This listing may have been removed or the ID is invalid.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="card overflow-hidden">
                {donation.imageUrl && (
                  <img
                    src={donation.imageUrl}
                    alt={donation.title}
                    loading="lazy"
                    onError={(event) => { event.currentTarget.hidden = true }}
                    className="w-full h-64 object-cover border-b border-[#e4e1d5]"
                  />
                )}
                <div className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#4F7957] bg-[#e7f1e8] px-2.5 py-0.5 rounded-full">
                      {donation.category || 'Food'}
                    </span>
                    <StatusBadge status={donation.status} />
                    {donation.urgent && <StatusBadge status="URGENT" />}
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#234B36]">{donation.title}</h1>
                  <p className="text-sm text-[#29332C] leading-relaxed">
                    {donation.description || 'No additional description provided by the donor.'}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#efece2] text-sm">
                    <div className="flex items-start gap-2.5">
                      <MapPin size={18} className="text-[#C97952] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-[#788078]">Pickup Location</p>
                        <p className="text-[#29332C]">
                          {donation.pickupAddress || 'Exact pickup location is shared with verified organizations.'}
                        </p>
                        {donation.city && <p className="text-xs text-[#788078]">{donation.city}</p>}
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Clock size={18} className="text-[#4F7957] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-[#788078]">Collection Deadline</p>
                        <p className="text-[#29332C]">{formatDateTime(donation.collectionDeadline)}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <ThermometerSnowflake size={18} className="text-[#4F7957] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-[#788078]">Storage Conditions</p>
                        <p className="text-[#29332C]">{donation.storageConditions || 'Not specified'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle size={18} className="text-[#C97952] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-[#788078]">Allergens</p>
                        <p className="text-[#29332C]">{donation.allergens || 'Not declared — inspect before serving'}</p>
                      </div>
                    </div>
                    {donation.estimatedServings != null && (
                      <div>
                        <p className="text-xs font-semibold text-[#788078]">Estimated servings</p>
                        <p className="text-[#29332C]">{donation.estimatedServings}</p>
                      </div>
                    )}
                    {donation.dietaryInformation && (
                      <div>
                        <p className="text-xs font-semibold text-[#788078]">Dietary information</p>
                        <p className="text-[#29332C]">{donation.dietaryInformation}</p>
                      </div>
                    )}
                    {donation.additionalInstructions && (
                      <div className="sm:col-span-2">
                        <p className="text-xs font-semibold text-[#788078]">Pickup instructions</p>
                        <p className="text-[#29332C]">{donation.additionalInstructions}</p>
                      </div>
                    )}
                  </div>

                  {donation.pickupLatitude != null && donation.pickupLongitude != null && (
                    <GoogleMapCanvas
                      center={{ lat: Number(donation.pickupLatitude), lng: Number(donation.pickupLongitude) }}
                      markers={[{
                        latitude: donation.pickupLatitude,
                        longitude: donation.pickupLongitude,
                        title: donation.title,
                      }]}
                      height="320px"
                    />
                  )}

                  <div className="rounded-xl bg-[#EFEBDD] border border-[#d8d3c1] p-4 flex items-start gap-3">
                    <ShieldCheck size={20} className="text-[#234B36] shrink-0 mt-0.5" />
                    <div className="text-xs text-[#29332C] leading-relaxed">
                      <strong>Food Safety Notice:</strong> Donor declaration: {donation.safetyDeclared ? 'Confirmed' : 'Pending'}.
                      Prepared: {formatDateTime(donation.preparedAt)} · Safe consumption deadline: {formatDateTime(donation.expiresAt)}.
                      Listing on AAHARYA does not certify food safety — always inspect food upon pickup and receipt.
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Timeline */}
              <div className="card p-6">
                <h2 className="font-display text-lg font-bold text-[#234B36] mb-4">Status Timeline</h2>
                {history.length === 0 ? (
                  <p className="text-sm text-[#788078]">No status transitions recorded yet.</p>
                ) : (
                  <ol className="relative border-l-2 border-[#A9BFA5] ml-2 space-y-5 pl-5">
                    {history.map((h) => (
                      <li key={h.id} className="relative">
                        <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-[#234B36] ring-4 ring-white" />
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={h.toStatus} />
                          <span className="text-xs text-[#788078]">{formatDateTime(h.createdAt)}</span>
                        </div>
                        <p className="text-sm text-[#29332C] mt-1">{h.note}</p>
                        <p className="text-xs text-[#788078]">By {h.changedByName}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              {matches.length > 0 && (
                <div className="card p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles size={18} className="text-[#C97952]" />
                    <h2 className="font-display text-lg font-bold text-[#234B36]">Smart Recipient Matches</h2>
                  </div>
                  <div className="space-y-3">
                    {matches.map((m) => (
                      <div key={m.recipientId} className="flex items-center justify-between gap-3 rounded-xl border border-[#efece2] p-3.5 bg-[#F8F6EF]">
                        <div>
                          <p className="font-semibold text-sm text-[#234B36]">
                            {m.organizationName} {m.verified && <CheckCircle2 size={14} className="inline text-[#4F7957]" />}
                          </p>
                          <p className="text-xs text-[#788078] mt-0.5">{m.reason}</p>
                        </div>
                        <span className="rounded-full bg-[#234B36] text-white text-xs font-bold px-2.5 py-1">
                          {m.score}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar Request Panel */}
            <div className="space-y-6">
              <div className="card p-6 space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#788078]">Available Quantity</p>
                  <p className="font-display text-3xl font-extrabold text-[#234B36] mt-0.5">
                    {donation.availableQuantity} <span className="text-lg font-semibold text-[#4F7957]">{donation.unit}</span>
                  </p>
                  <p className="text-xs text-[#788078] mt-1">of {donation.quantity} {donation.unit} total listed</p>
                </div>

                <div className="pt-3 border-t border-[#efece2] text-sm">
                  <p className="text-xs text-[#788078]">Published by</p>
                  <p className="font-semibold text-[#234B36] mt-0.5">
                    {donation.donorName} {donation.donorVerified ? '✓ Verified' : ''}
                  </p>
                </div>

                {donation.status === 'POSTED' && Number(donation.availableQuantity) > 0 ? (
                  auth?.role === 'RECIPIENT' ? (
                    <form onSubmit={submitRequest} className="space-y-3 pt-3 border-t border-[#efece2]">
                      <div>
                        <label className="block text-xs font-semibold text-[#29332C] mb-1">
                          Requested Quantity ({donation.unit})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max={donation.availableQuantity}
                          required
                          className="input-field"
                          value={qty}
                          onChange={(e) => setQty(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#29332C] mb-1">Notes (optional)</label>
                        <textarea
                          rows={3}
                          className="input-field"
                          placeholder="Any pickup or dietary note for the donor…"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                        />
                      </div>
                      <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                        {submitting ? 'Submitting…' : 'Request This Food'}
                      </button>
                    </form>
                  ) : !auth ? (
                    <div className="pt-3 border-t border-[#efece2] space-y-2">
                      <p className="text-xs text-[#788078]">Sign in as a Recipient Organization to request this food.</p>
                      <Link to="/login" className="btn-primary w-full">Login to Request</Link>
                      <Link to="/register?role=RECIPIENT" className="btn-secondary w-full">Register Organization</Link>
                    </div>
                  ) : (
                    <p className="text-xs text-[#788078] pt-3 border-t border-[#efece2]">
                      Only Recipient Organizations can submit food requests.
                    </p>
                  )
                ) : (
                  <p className="text-xs text-[#9a3f2b] bg-[#fbeae6] rounded-lg p-3">
                    This donation is currently unavailable for new requests.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
