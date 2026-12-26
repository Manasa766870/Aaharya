import { useEffect, useRef, useState } from 'react'
import { loadGoogleMaps } from '../../utils/googleMaps'

export default function GoogleMapCanvas({ center, markers = [], onLocationSelect, onMarkerSelect, height = '360px' }) {
  const elementRef = useRef(null)
  const mapRef = useRef(null)
  const googleRef = useRef(null)
  const markersRef = useRef([])
  const onLocationSelectRef = useRef(onLocationSelect)
  const onMarkerSelectRef = useRef(onMarkerSelect)
  const [error, setError] = useState('')

  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect
    onMarkerSelectRef.current = onMarkerSelect
  }, [onLocationSelect, onMarkerSelect])

  useEffect(() => {
    let active = true
    loadGoogleMaps()
      .then((google) => {
        if (!active || !elementRef.current) return
        googleRef.current = google
        mapRef.current = new google.maps.Map(elementRef.current, {
          center,
          zoom: 13,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        })
        if (onLocationSelectRef.current) {
          mapRef.current.addListener('click', (event) => {
            if (event.latLng) {
              onLocationSelectRef.current({
                latitude: event.latLng.lat(),
                longitude: event.latLng.lng(),
              })
            }
          })
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message)
      })

    return () => {
      active = false
      markersRef.current.forEach((marker) => marker.setMap(null))
      markersRef.current = []
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !center) return
    mapRef.current.setCenter(center)
  }, [center])

  useEffect(() => {
    if (!mapRef.current || !googleRef.current) return
    markersRef.current.forEach((marker) => marker.setMap(null))
    markersRef.current = markers
      .filter((marker) => Number.isFinite(Number(marker.latitude)) && Number.isFinite(Number(marker.longitude)))
      .map((marker) => {
        const mapMarker = new googleRef.current.maps.Marker({
          map: mapRef.current,
          position: { lat: Number(marker.latitude), lng: Number(marker.longitude) },
          title: marker.title,
        })
        if (marker.data && onMarkerSelectRef.current) {
          mapMarker.addListener('click', () => onMarkerSelectRef.current(marker.data))
        }
        return mapMarker
      })
  }, [markers])

  if (error) {
    return <div role="alert" className="rounded-xl border border-[#e8bfb6] bg-[#fbeae6] p-4 text-sm text-[#9a3f2b]">{error}</div>
  }

  return <div ref={elementRef} style={{ height }} className="w-full rounded-xl bg-[#EFEBDD]" aria-label="Google map" />
}
