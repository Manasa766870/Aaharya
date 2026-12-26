import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, MapPin, Clock, Filter, Package, AlertTriangle, Map, List, LocateFixed } from 'lucide-react'
import Navbar from '../../components/common/Navbar'
import Footer from '../../components/common/Footer'
import Loader from '../../components/common/Loader'
import StatusBadge from '../../components/common/StatusBadge'
import { donationService } from '../../services/donationService'
import { FOOD_CATEGORIES, formatDateTime } from '../../utils/format'
import Seo from '../../components/common/Seo'
import GoogleMapCanvas from '../../components/maps/GoogleMapCanvas'

export default function ExploreDonations() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    q: '', category: '', city: '', minQty: '', deadlineBefore: '',
    latitude: '', longitude: '', radiusKm: '', sort: 'newest',
  })
  const [view, setView] = useState('list')
  const [selectedDonation, setSelectedDonation] = useState(null)

  const load = useCallback(async (activeFilters) => {
    setLoading(true)
    setError('')
    try {
      const params = {}
      if (activeFilters.q.trim()) params.q = activeFilters.q.trim()
      if (activeFilters.category) params.category = activeFilters.category
      if (activeFilters.city.trim()) params.city = activeFilters.city.trim()
      if (activeFilters.minQty) params.minQty = activeFilters.minQty
      if (activeFilters.deadlineBefore) {
        params.deadlineBefore = new Date(`${activeFilters.deadlineBefore}T23:59:59`).toISOString()
      }
      if (activeFilters.latitude !== '' && activeFilters.longitude !== '') {
        params.latitude = activeFilters.latitude
        params.longitude = activeFilters.longitude
        params.sort = activeFilters.sort
        if (activeFilters.radiusKm) params.radiusKm = activeFilters.radiusKm
      }
      const data = await donationService.explore(params)
      setItems(data)
    } catch {
      setError('Unable to load donations right now. Ensure the backend server is running.')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(filters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onSubmit = (e) => {
    e.preventDefault()
    load(filters)
  }

  const reset = () => {
    const empty = {
      q: '', category: '', city: '', minQty: '', deadlineBefore: '',
      latitude: '', longitude: '', radiusKm: '', sort: 'newest',
    }
    setFilters(empty)
    setSelectedDonation(null)
    load(empty)
  }

  const locatedItems = useMemo(
    () => items.filter((item) => item.pickupLatitude != null && item.pickupLongitude != null),
    [items]
  )
  const mapCenter = useMemo(() => {
    if (locatedItems.length === 0) return null
    return {
      lat: locatedItems.reduce((sum, item) => sum + Number(item.pickupLatitude), 0) / locatedItems.length,
      lng: locatedItems.reduce((sum, item) => sum + Number(item.pickupLongitude), 0) / locatedItems.length,
    }
  }, [locatedItems])

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Location is not supported by this browser. Enter a city or select a location manually.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const next = { ...filters, latitude: String(coords.latitude), longitude: String(coords.longitude), radiusKm: '10', sort: 'distance' }
        setFilters(next)
        load(next)
      },
      () => setError('Location permission was denied. You can still browse by city or use map/list view.'),
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6EF]">
      <Seo
        title="Explore Available Surplus Food Donations | AAHARYA"
        description="Search available surplus food donations by category, city, and quantity."
        path="/explore"
      />
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C97952]">Live Marketplace</span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#234B36] mt-1">
            Explore available donations
          </h1>
          <p className="text-[#788078] mt-2">
            Search verified surplus food listings. Logged-in recipient organizations can request available quantities directly.
          </p>
        </div>

        <form onSubmit={onSubmit} className="card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <Search size={16} className="absolute left-3 top-3 text-[#788078]" />
            <input
              className="input-field pl-9"
              placeholder="Search food title or description…"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            />
          </div>
          <select
            className="input-field"
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          >
            <option value="">All categories</option>
            {FOOD_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input
            className="input-field"
            placeholder="City or area"
            value={filters.city}
            onChange={(e) => setFilters({ ...filters, city: e.target.value })}
          />
          <input
            type="number"
            min="0.01"
            step="0.01"
            className="input-field"
            placeholder="Minimum quantity"
            value={filters.minQty}
            onChange={(e) => setFilters({ ...filters, minQty: e.target.value })}
          />
          <label className="text-xs text-[#788078]">
            Collect by
            <input
              type="date"
              className="input-field mt-1"
              value={filters.deadlineBefore}
              onChange={(e) => setFilters({ ...filters, deadlineBefore: e.target.value })}
            />
          </label>
          <label className="text-xs text-[#788078]">
            Distance
            <select
              className="input-field mt-1"
              value={filters.radiusKm}
              onChange={(e) => setFilters({ ...filters, radiusKm: e.target.value })}
            >
              <option value="">Any distance</option>
              <option value="5">Within 5 km</option>
              <option value="10">Within 10 km</option>
              <option value="25">Within 25 km</option>
              <option value="50">Within 50 km</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
            <button type="button" onClick={useMyLocation} className="btn-secondary">
              <LocateFixed size={15} /> Use my location
            </button>
            <button type="button" onClick={() => setView('list')} aria-pressed={view === 'list'} className={view === 'list' ? 'btn-primary' : 'btn-secondary'}>
              <List size={15} /> List
            </button>
            <button type="button" onClick={() => setView('map')} aria-pressed={view === 'map'} className={view === 'map' ? 'btn-primary' : 'btn-secondary'}>
              <Map size={15} /> Map
            </button>
            <button type="submit" className="btn-primary flex-1">
              <Filter size={15} /> Apply
            </button>
            <button type="button" onClick={reset} className="btn-secondary px-3">
              Reset
            </button>
          </div>
        </form>

        {error && (
          <div className="rounded-xl border border-[#e8bfb6] bg-[#fbeae6] px-4 py-3 text-sm text-[#9a3f2b] flex items-center gap-2">
            <AlertTriangle size={16} /> {error}
          </div>
        )}

        {loading ? (
          <Loader label="Loading available donations…" />
        ) : items.length === 0 ? (
          <div className="card p-12 text-center">
            <Package size={32} className="mx-auto text-[#A9BFA5] mb-3" />
            <h3 className="font-display text-lg font-bold text-[#234B36]">No matching donations found</h3>
            <p className="text-sm text-[#788078] mt-1">Try clearing filters or check back shortly for new listings.</p>
          </div>
        ) : view === 'map' ? (
          <div className="space-y-4">
            {mapCenter ? (
              <>
                <GoogleMapCanvas
                  center={mapCenter}
                  markers={locatedItems.map((item) => ({
                    latitude: item.pickupLatitude,
                    longitude: item.pickupLongitude,
                    title: item.title,
                    data: item,
                  }))}
                  onMarkerSelect={setSelectedDonation}
                  height="520px"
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
              </>
            ) : (
              <div className="card p-10 text-center text-sm text-[#788078]">
                No available donations have saved map coordinates yet. Try list view or search by city.
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((d) => (
              <Link
                key={d.id}
                to={`/donations/${d.id}`}
                className="card overflow-hidden hover:border-[#4F7957] transition-all flex flex-col"
              >
                {d.imageUrl && (
                  <img
                    src={d.imageUrl}
                    alt={d.title}
                    loading="lazy"
                    onError={(event) => { event.currentTarget.hidden = true }}
                    className="h-40 w-full object-cover border-b border-[#efece2]"
                  />
                )}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-[#4F7957] bg-[#e7f1e8] px-2.5 py-0.5 rounded-full">
                      {d.category || 'Food'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {d.urgent && <StatusBadge status="URGENT" />}
                      <StatusBadge status={d.status} />
                    </div>
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#234B36]">{d.title}</h2>
                  <p className="text-sm text-[#788078] mt-1.5 line-clamp-2 flex-1">
                    {d.description || 'Surplus food prepared for safe redistribution.'}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#efece2] space-y-1.5 text-xs text-[#788078]">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#234B36] text-sm">
                        {d.availableQuantity} / {d.quantity} {d.unit}
                      </span>
                      <span>{d.donorName}{d.donorVerified ? ' ✓' : ''}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin size={13} className="text-[#C97952]" />
                      <span className="truncate">{d.city || d.pickupAddress || 'Location shared with verified organizations'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock size={13} className={d.urgent ? 'text-[#C97952]' : 'text-[#4F7957]'} />
                      <span>Collect by: {formatDateTime(d.collectionDeadline)}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
