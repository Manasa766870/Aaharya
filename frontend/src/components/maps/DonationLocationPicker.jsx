import { useEffect, useMemo, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import GoogleMapCanvas from './GoogleMapCanvas'
import { loadGoogleMaps } from '../../utils/googleMaps'

export default function DonationLocationPicker({ address, latitude, longitude, onChange, required = false }) {
  const inputRef = useRef(null)
  const onChangeRef = useRef(onChange)
  const [mapsError, setMapsError] = useState('')
  const selectedLocation = useMemo(() => {
    const lat = Number(latitude)
    const lng = Number(longitude)
    return latitude !== '' && longitude !== '' && Number.isFinite(lat) && Number.isFinite(lng)
      ? { lat, lng }
      : null
  }, [latitude, longitude])

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    let listener
    let active = true
    loadGoogleMaps()
      .then((google) => {
        if (!active || !inputRef.current) return
        const autocomplete = new google.maps.places.Autocomplete(inputRef.current, {
          fields: ['formatted_address', 'geometry'],
          types: ['geocode'],
        })
        listener = autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace()
          const location = place.geometry?.location
          if (!location) {
            setMapsError('Choose a suggested address that includes a map location.')
            return
          }
          setMapsError('')
          onChangeRef.current({
            address: place.formatted_address || inputRef.current.value,
            latitude: location.lat(),
            longitude: location.lng(),
          })
        })
      })
      .catch((error) => {
        if (active) setMapsError(error.message)
      })

    return () => {
      active = false
      listener?.remove()
    }
  }, [])

  const setMapLocation = ({ latitude: lat, longitude: lng }) => {
    onChange({ address, latitude: lat, longitude: lng })
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold">Pickup address *</label>
      <div className="relative">
        <MapPin size={16} className="absolute left-3 top-3 text-[#C97952]" />
        <input
          ref={inputRef}
          required={required}
          className="input-field pl-9"
          placeholder="Search or enter pickup address"
          value={address}
          onChange={(event) => onChange({ address: event.target.value, latitude, longitude })}
        />
      </div>
      {mapsError && <p className="text-xs text-[#9a5526]">{mapsError} You can still enter coordinates manually below.</p>}
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-[#788078]">
          Latitude
          <input
            type="number"
            min="-90"
            max="90"
            step="any"
            className="input-field mt-1"
            value={latitude}
            onChange={(event) => onChange({ address, latitude: event.target.value, longitude })}
          />
        </label>
        <label className="text-xs text-[#788078]">
          Longitude
          <input
            type="number"
            min="-180"
            max="180"
            step="any"
            className="input-field mt-1"
            value={longitude}
            onChange={(event) => onChange({ address, latitude, longitude: event.target.value })}
          />
        </label>
      </div>
      {selectedLocation && (
        <GoogleMapCanvas
          center={selectedLocation}
          markers={[{ latitude: selectedLocation.lat, longitude: selectedLocation.lng, title: 'Pickup location' }]}
          onLocationSelect={setMapLocation}
          height="280px"
        />
      )}
      <p className="text-xs text-[#788078]">Select a suggested address, enter real coordinates, or click the map to adjust the pickup point.</p>
    </div>
  )
}
