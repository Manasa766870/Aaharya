import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Clock, Search, Map, List } from 'lucide-react'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import { donationService } from '../../services/donationService'
import { FOOD_CATEGORIES, formatDateTime } from '../../utils/format'
import GoogleMapCanvas from '../../components/maps/GoogleMapCanvas'

export default function DiscoverFood() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [view, setView] = useState('list')
  const [selectedDonation, setSelectedDonation] = useState(null)

  const load = (params = {}) => {
    setLoading(true)
    donationService.explore(params)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => load(), [])

  const apply = (e) => {
    e.preventDefault()
    load({
      ...(q.trim() ? { q: q.trim() } : {}),
      ...(category ? { category } : {}),
      ...(city.trim() ? { city: city.trim() } : {}),
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Explore Available Food</h1>
        <p className="text-sm text-[#788078]">Click any listing to review food safety details and request the quantity you need.</p>
      </div>

      <form onSubmit={apply} className="card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input className="input-field" placeholder="Search food…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {FOOD_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className="input-field" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
        <button type="submit" className="btn-primary"><Search size={15} /> Filter</button>
      </form>

      <div className="flex gap-2">
        <button type="button" onClick={() => setView('list')} aria-pressed={view === 'list'} className={view === 'list' ? 'btn-primary' : 'btn-secondary'}>
          <List size={15} /> List
        </button>
        <button type="button" onClick={() => setView('map')} aria-pressed={view === 'map'} className={view === 'map' ? 'btn-primary' : 'btn-secondary'}>
          <Map size={15} /> Map
        </button>
      </div>

      {loading ? (
        <Loader />
      ) : items.length === 0 ? (
        <div className="card p-12 text-center text-sm text-[#788078]">No available donations match your search.</div>
      ) : view === 'map' ? (
        (() => {
          const located = items.filter((item) => item.pickupLatitude != null && item.pickupLongitude != null)
          if (located.length === 0) {
            return <div className="card p-10 text-center text-sm text-[#788078]">No available donations have saved map coordinates yet.</div>
          }
          const center = {
            lat: located.reduce((sum, item) => sum + Number(item.pickupLatitude), 0) / located.length,
            lng: located.reduce((sum, item) => sum + Number(item.pickupLongitude), 0) / located.length,
          }
          return (
            <div className="space-y-4">
              <GoogleMapCanvas
                center={center}
                markers={located.map((item) => ({
                  latitude: item.pickupLatitude,
                  longitude: item.pickupLongitude,
                  title: item.title,
                  data: item,
                }))}
                onMarkerSelect={setSelectedDonation}
                height="480px"
              />
              {selectedDonation && (
                <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold text-[#234B36]">{selectedDonation.title}</p>
                    <p className="text-sm text-[#788078]">
                      {selectedDonation.availableQuantity} {selectedDonation.unit} · {selectedDonation.city || selectedDonation.pickupAddress}
                    </p>
                  </div>
                  <Link to={`/donations/${selectedDonation.id}`} className="btn-primary">View donation</Link>
                </div>
              )}
            </div>
          )
        })()
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((d) => (
            <Link key={d.id} to={`/donations/${d.id}`} className="card p-5 hover:border-[#4F7957] transition-colors flex flex-col">
              {d.imageUrl && <img src={d.imageUrl} alt={d.title} loading="lazy" onError={(event) => { event.currentTarget.hidden = true }} className="mb-3 h-36 w-full rounded-lg object-cover" />}
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-[#4F7957] bg-[#e7f1e8] px-2.5 py-0.5 rounded-full">{d.category}</span>
                {d.urgent && <StatusBadge status="URGENT" />}
              </div>
              <h3 className="font-display text-base font-bold text-[#234B36]">{d.title}</h3>
              <p className="text-xs text-[#788078] mt-1 line-clamp-2 flex-1">{d.description || 'Surplus food ready for collection.'}</p>
              <div className="mt-3 pt-3 border-t border-[#efece2] text-xs text-[#788078] space-y-1">
                <p className="font-semibold text-[#234B36]">{d.availableQuantity} {d.unit} available</p>
                <p className="flex items-center gap-1"><MapPin size={12} className="text-[#C97952]" /> {d.city || d.pickupAddress}</p>
                <p className="flex items-center gap-1"><Clock size={12} className="text-[#4F7957]" /> {formatDateTime(d.collectionDeadline)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
