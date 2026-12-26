import { useEffect, useMemo, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import L from 'leaflet'
import { MapPin, Search, LocateFixed } from 'lucide-react'

// Custom pickup marker
const pickupIcon = L.divIcon({
  className: '',
  html: `
    <div style="
      background:#C97952;
      width:34px;
      height:34px;
      border:3px solid white;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      box-shadow:0 2px 8px #777;
      display:flex;
      align-items:center;
      justify-content:center;
    ">
      <div style="
        width:9px;
        height:9px;
        background:white;
        border-radius:50%;
      "></div>
    </div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
})

// Update map position when a location is selected
function MapUpdater({ position }) {
  const map = useMap()

  useEffect(() => {
    if (position) {
      map.setView(position, 16)
    }
  }, [position, map])

  return null
}

// Detect clicks on the map
function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng)
    },
  })

  return null
}

export default function DonationLocationPicker({
  address,
  latitude,
  longitude,
  onChange,
  required = false,
}) {
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [resolvingAddress, setResolvingAddress] = useState(false)

  const selectedLocation = useMemo(() => {
    const lat = Number(latitude)
    const lng = Number(longitude)

    return (
      latitude !== '' &&
      latitude !== null &&
      latitude !== undefined &&
      longitude !== '' &&
      longitude !== null &&
      longitude !== undefined &&
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    )
      ? [lat, lng]
      : null
  }, [latitude, longitude])

  // Search an address using OpenStreetMap Nominatim
  const searchAddress = async () => {
    event.preventDefault()

    if (!address?.trim()) {
      setSearchError('Please enter an address to search.')
      return
    }

    setSearching(true)
    setSearchError('')

    try {
      const params = new URLSearchParams({
        q: address,
        format: 'jsonv2',
        limit: '1',
        countrycodes: 'in',
      })

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params}`
      )

      if (!response.ok) {
        throw new Error('Address search is temporarily unavailable.')
      }

      const results = await response.json()

      if (!results.length) {
        throw new Error(
          'Location not found. Try entering a more complete address.'
        )
      }

      const result = results[0]

      onChange({
        address: result.display_name,
        latitude: Number(result.lat),
        longitude: Number(result.lon),
      })
    } catch (error) {
      setSearchError(error.message)
    } finally {
      setSearching(false)
    }
  }

  // Update coordinates when donor clicks or moves marker
 // Reverse geocode map coordinates into a readable pickup address
const setMapLocation = async (location) => {
  const lat = Number(location.lat)
  const lng = Number(location.lng)

  // Save coordinates immediately
  onChange({
    address: address || '',
    latitude: lat,
    longitude: lng,
  })

  setSearchError('')
  setResolvingAddress(true)

  try {
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      format: 'jsonv2',
      addressdetails: '1',
    })

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params}`
    )

    if (!response.ok) {
      throw new Error('Could not retrieve the pickup address.')
    }

    const result = await response.json()

    if (!result.display_name) {
      throw new Error('No address found for this location.')
    }

    // Save the automatically detected address and coordinates
    onChange({
      address: result.display_name,
      latitude: lat,
      longitude: lng,
    })
  } catch (error) {
    setSearchError(
      'Coordinates saved, but address lookup failed. Please enter the pickup address manually.'
    )
  } finally {
    setResolvingAddress(false)
  }
}

  // Get current device location
  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setSearchError('Your browser does not support location access.')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setMapLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })
      },
      () => {
        setSearchError(
          'Location permission denied. Please search or select manually.'
        )
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
      }
    )
  }

  const initialPosition = selectedLocation || [20.5937, 78.9629]

  return (
    <div className="space-y-3">

      <label className="block text-xs font-semibold">
        Pickup address *
      </label>

      {/* Address search */}
      <form
        onSubmit={searchAddress}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <MapPin
            size={16}
            className="absolute left-3 top-3 text-[#C97952]"
          />

          <input
            required={required}
            className="input-field pl-9"
            placeholder="Enter pickup address, city or area"
            value={address || ''}
            onChange={(event) =>
              onChange({
                address: event.target.value,
                latitude: '',
                longitude: '',
              })
            }
          />
        </div>

        <button
          type="button"
          disabled={searching}
          onClick={searchAddress}
          className="flex items-center gap-1 rounded-lg bg-[#234B36] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <Search size={14} />
          {searching ? 'Searching...' : 'Search'}
        </button>
      </form>

      {/* Current location */}
      <button
        type="button"
        onClick={useCurrentLocation}
        className="flex items-center gap-2 text-xs font-semibold text-[#234B36] hover:underline"
      >
        <LocateFixed size={15} />
        Use my current location
      </button>

      {searchError && (
        <p className="text-xs text-[#9a3f2b]" role="alert">
          {searchError}
        </p>
      )}

      {/* Interactive OpenStreetMap */}
      <div className="overflow-hidden rounded-xl border border-[#dfe8d8]">
        <MapContainer
          center={initialPosition}
          zoom={selectedLocation ? 16 : 5}
          scrollWheelZoom
          style={{
            height: '280px',
            width: '100%',
          }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapUpdater position={selectedLocation} />

          <MapClickHandler onSelect={setMapLocation} />

          {selectedLocation && (
            <Marker
              position={selectedLocation}
              icon={pickupIcon}
              draggable
              eventHandlers={{
                dragend(event) {
                  const position = event.target.getLatLng()
                  setMapLocation(position)
                },
              }}
            />
          )}
        </MapContainer>
      </div>

      <p className="text-xs text-[#788078]">
        Search for your pickup address, click on the map, or drag the
        marker to select the exact location.
      </p>

      {/* Coordinates */}
      <div className="grid grid-cols-2 gap-3">

        <label className="text-xs text-[#788078]">
          Latitude

          <input
            type="number"
            min="-90"
            max="90"
            step="any"
            required={required}
            className="input-field mt-1"
            value={latitude ?? ''}
            onChange={(event) =>
              onChange({
                address,
                latitude: event.target.value,
                longitude,
              })
            }
          />
        </label>

        <label className="text-xs text-[#788078]">
          Longitude

          <input
            type="number"
            min="-180"
            max="180"
            step="any"
            required={required}
            className="input-field mt-1"
            value={longitude ?? ''}
            onChange={(event) =>
              onChange({
                address,
                latitude,
                longitude: event.target.value,
              })
            }
          />
        </label>

      </div>

      {selectedLocation && (
        <p className="rounded-lg bg-[#e5f3e8] p-2 text-xs font-medium text-[#234B36]">
          <MapPin size={13} className="mr-1 inline" />
          Pickup location selected successfully.
        </p>
      )}

    </div>
  )
}
