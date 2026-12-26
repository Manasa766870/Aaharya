import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Package } from 'lucide-react'
import { donationService } from '../../services/donationService'

export default function RecentDonations() {
  const [donations, setDonations] = useState([])
  const [error, setError] = useState(false)

  useEffect(() => {
    donationService.explore()
      .then(setDonations)
      .catch(() => setError(true))
  }, [])

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-bold text-[#234B36]">Available Food Donations</h2>
        <Link to="/explore" className="text-xs font-semibold text-[#4F7957] hover:underline">Explore all</Link>
      </div>
      {error ? (
        <p role="alert" className="py-6 text-center text-sm text-red-700">Unable to load available donations. Please try again later.</p>
      ) : donations.length === 0 ? (
        <div className="py-6 text-center text-sm text-[#788078]">
          <Package size={24} className="mx-auto text-[#A9BFA5] mb-2" />
          No available food donations right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {donations.slice(0, 6).map((donation) => (
            <Link
              key={donation.id}
              to={`/donations/${donation.id}`}
              className="rounded-xl border border-[#efece2] p-4 hover:border-[#4F7957] transition-colors"
            >
              <p className="font-semibold text-sm text-[#234B36]">{donation.title}</p>
              <p className="mt-1 text-xs text-[#788078]">{donation.category || 'Other'}</p>
              <p className="mt-3 text-xs font-semibold text-[#234B36]">
                {donation.availableQuantity} {donation.unit} available
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-[#788078]">
                <MapPin size={12} className="text-[#C97952]" />
                {donation.city || donation.pickupAddress || 'Location shared with verified organizations'}
              </p>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
