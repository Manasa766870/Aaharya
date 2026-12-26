import { useEffect, useRef, useState } from 'react'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { Navigation, Clock3, MapPin, UserRound, ExternalLink, Radio } from 'lucide-react'
import { loadGoogleMaps } from '../../utils/googleMaps'
import { assignmentService } from '../../services/requestService'
import { formatDateTime, formatRelativeTime } from '../../utils/format'

const ROUTE_MIN_INTERVAL_MS = 25000

export default function LiveDeliveryMap({ assignmentId, height = '380px' }) {
  const mapElementRef = useRef(null)
  const mapRef = useRef(null)
  const googleRef = useRef(null)
  const volunteerMarkerRef = useRef(null)
  const pickupMarkerRef = useRef(null)
  const deliveryMarkerRef = useRef(null)
  const directionsRef = useRef(null)
  const stompRef = useRef(null)
  const lastBoundsKeyRef = useRef('')
  const lastRouteAtRef = useRef(0)
  const lastRouteStatusRef = useRef('')
  const [snapshot, setSnapshot] = useState(null)
  const [routeInfo, setRouteInfo] = useState(null)
  const [error, setError] = useState('')
  const [socketConnected, setSocketConnected] = useState(false)

  const applySnapshot = (next) => {
    if (!next) return
    setSnapshot((previous) => ({ ...previous, ...next }))
  }

  useEffect(() => {
    let active = true
    const saved = localStorage.getItem('aaharya_auth')
    let token = ''
    try { token = saved ? JSON.parse(saved).token : '' } catch { token = '' }

    loadGoogleMaps()
      .then((google) => {
        if (!active || !mapElementRef.current) return
        googleRef.current = google
        mapRef.current = new google.maps.Map(mapElementRef.current, {
          center: { lat: 20.5937, lng: 78.9629 },
          zoom: 12,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        })
        directionsRef.current = new google.maps.DirectionsRenderer({
          map: mapRef.current,
          suppressMarkers: true,
          polylineOptions: { strokeColor: '#4F7957', strokeWeight: 5, strokeOpacity: 0.9 },
        })
      })
      .catch((mapError) => {
        if (active) setError(mapError.message)
      })

    const refresh = async () => {
      try {
        const latest = await assignmentService.getLocation(assignmentId)
        if (active) {
          applySnapshot(latest)
          setError('')
        }
      } catch (pollError) {
        if (active) setError(pollError.response?.data?.message || 'Live tracking is unavailable')
      }
    }
    refresh()
    const poll = setInterval(refresh, 15000)

    const client = new Client({
      webSocketFactory: () => new SockJS(
        `${import.meta.env.VITE_BACKEND_URL?.replace(/\/$/, '') || ''}/ws/tracking`
      ),
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      onConnect: () => {
        if (active) setSocketConnected(true)
        client.subscribe(`/topic/tracking/${assignmentId}`, (message) => {
          try { applySnapshot(JSON.parse(message.body)) } catch { /* ignore malformed broker payload */ }
        })
      },
      onStompError: (frame) => {
        if (active) {
          setSocketConnected(false)
          setError(frame.headers?.message || 'Secure tracking connection failed')
        }
      },
      onWebSocketClose: () => {
        if (active) setSocketConnected(false)
      },
    })
    client.activate()
    stompRef.current = client

    return () => {
      active = false
      clearInterval(poll)
      stompRef.current?.deactivate()
      stompRef.current = null
    }
  }, [assignmentId])

  useEffect(() => {
    if (!snapshot || !mapRef.current || !googleRef.current) return
    const google = googleRef.current
    const pickup = validPoint(snapshot.pickupLatitude, snapshot.pickupLongitude)
      ? { lat: Number(snapshot.pickupLatitude), lng: Number(snapshot.pickupLongitude) } : null
    const delivery = validPoint(snapshot.deliveryLatitude, snapshot.deliveryLongitude)
      ? { lat: Number(snapshot.deliveryLatitude), lng: Number(snapshot.deliveryLongitude) } : null
    const live = snapshot.sharing && validPoint(snapshot.latitude, snapshot.longitude)
      ? { lat: Number(snapshot.latitude), lng: Number(snapshot.longitude) } : null

    if (pickup) {
      if (!pickupMarkerRef.current) {
        pickupMarkerRef.current = new google.maps.Marker({
          map: mapRef.current,
          position: pickup,
          title: 'Donor pickup',
          label: { text: 'P', color: '#ffffff', fontWeight: '700' },
          icon: { path: google.maps.SymbolPath.CIRCLE, scale: 12, fillColor: '#C97952', fillOpacity: 1, strokeColor: '#ffffff', strokeWeight: 3 },
        })
      } else pickupMarkerRef.current.setPosition(pickup)
    }

    if (delivery) {
      if (!deliveryMarkerRef.current) {
        deliveryMarkerRef.current = new google.maps.Marker({
          map: mapRef.current,
          position: delivery,
          title: 'Recipient delivery',
          label: { text: 'D', color: '#ffffff', fontWeight: '700' },
          icon: { path: google.maps.SymbolPath.CIRCLE, scale: 12, fillColor: '#234B36', fillOpacity: 1, strokeColor: '#ffffff', strokeWeight: 3 },
        })
      } else deliveryMarkerRef.current.setPosition(delivery)
    }

    if (live) {
      if (!volunteerMarkerRef.current) {
        volunteerMarkerRef.current = new google.maps.Marker({
          map: mapRef.current,
          position: live,
          title: snapshot.volunteerName ? `${snapshot.volunteerName} - live location` : 'Volunteer live location',
          animation: google.maps.Animation.DROP,
          icon: {
            path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
            scale: 7,
            fillColor: '#2D7FF9',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
          },
        })
      } else {
        volunteerMarkerRef.current.setPosition(live)
      }
    } else if (volunteerMarkerRef.current) {
      volunteerMarkerRef.current.setMap(null)
      volunteerMarkerRef.current = null
    }

    const boundsKey = [
      pickup ? `${pickup.lat.toFixed(4)},${pickup.lng.toFixed(4)}` : '',
      delivery ? `${delivery.lat.toFixed(4)},${delivery.lng.toFixed(4)}` : '',
      live ? 'live' : 'off',
    ].join('|')

    if (boundsKey !== lastBoundsKeyRef.current) {
      const bounds = new google.maps.LatLngBounds()
      let hasPoint = false
      if (pickup) { bounds.extend(pickup); hasPoint = true }
      if (delivery) { bounds.extend(delivery); hasPoint = true }
      if (live) { bounds.extend(live); hasPoint = true }
      if (hasPoint) {
        mapRef.current.fitBounds(bounds, 70)
        lastBoundsKeyRef.current = boundsKey
      }
    }

    const destination = snapshot.status === 'PICKED_UP' || snapshot.status === 'DELIVERED'
      ? delivery : pickup
    const origin = live || (pickup && delivery ? pickup : null)
    const now = Date.now()
    const statusChanged = snapshot.status !== lastRouteStatusRef.current

    if (origin && destination && (statusChanged || now - lastRouteAtRef.current >= ROUTE_MIN_INTERVAL_MS)) {
      lastRouteAtRef.current = now
      lastRouteStatusRef.current = snapshot.status || ''
      const directionsService = new google.maps.DirectionsService()
      directionsService.route({
        origin,
        destination,
        travelMode: google.maps.TravelMode.DRIVING,
      }, (result, routeStatus) => {
        if (routeStatus === google.maps.DirectionsStatus.OK) {
          directionsRef.current?.setDirections(result)
          const leg = result.routes[0]?.legs[0]
          setRouteInfo(leg ? {
            distance: leg.distance?.text,
            duration: leg.duration?.text,
            arrival: leg.duration?.value
              ? new Date(Date.now() + leg.duration.value * 1000).toISOString() : null,
          } : null)
        } else {
          directionsRef.current?.setDirections({ routes: [] })
          setRouteInfo(null)
        }
      })
    }
  }, [snapshot])

  const hasPickup = validPoint(snapshot?.pickupLatitude, snapshot?.pickupLongitude)
  const hasDelivery = validPoint(snapshot?.deliveryLatitude, snapshot?.deliveryLongitude)
  const navUrl = hasPickup && hasDelivery
    ? `https://www.google.com/maps/dir/?api=1&origin=${snapshot.pickupLatitude},${snapshot.pickupLongitude}&destination=${snapshot.deliveryLatitude},${snapshot.deliveryLongitude}&travelmode=driving`
    : null

  return (
    <div className="overflow-hidden rounded-2xl border border-[#dfe8d8] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efece2] px-4 py-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-bold text-[#234B36]">
            <Navigation size={15} className="text-[#4F7957]" /> Live delivery tracking
          </p>
          <p className="mt-0.5 text-xs text-[#788078]">
            {snapshot?.volunteerName ? `Volunteer: ${snapshot.volunteerName}` : 'Volunteer location pending'}
            {snapshot?.recordedAt ? ` · Last ping ${formatRelativeTime(snapshot.recordedAt)}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {navUrl && (
            <a
              href={navUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-[#d8d3c1] bg-[#F8F6EF] px-2.5 py-1 text-xs font-semibold text-[#234B36] hover:bg-[#EFEBDD]"
            >
              Navigate <ExternalLink size={12} />
            </a>
          )}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
              snapshot?.sharing ? 'bg-[#e5f3e8] text-[#234B36]' : 'bg-[#f1eee4] text-[#788078]'
            }`}
          >
            <Radio size={11} className={snapshot?.sharing && socketConnected ? 'animate-pulse text-[#4F7957]' : ''} />
            {snapshot?.sharing ? 'LIVE GPS' : 'TRACKING OFF'}
          </span>
        </div>
      </div>

      {error && (
        <div role="alert" className="m-3 rounded-xl border border-[#e8bfb6] bg-[#fbeae6] px-3 py-2 text-xs text-[#9a3f2b]">
          {error}
        </div>
      )}

      <div ref={mapElementRef} style={{ height }} className="w-full bg-[#EFEBDD]" aria-label="Live delivery tracking map" />

      {snapshot && (
        <div className="grid grid-cols-1 gap-2 border-t border-[#efece2] p-3 text-xs sm:grid-cols-3">
          <div className="rounded-xl bg-[#F8F6EF] p-3">
            <p className="flex items-center gap-1.5 font-bold text-[#234B36]"><UserRound size={13} /> Status</p>
            <p className="mt-1 text-[#788078] font-medium">{snapshot.status?.replaceAll('_', ' ') || 'Unknown'}</p>
          </div>
          <div className="rounded-xl bg-[#F8F6EF] p-3">
            <p className="flex items-center gap-1.5 font-bold text-[#234B36]"><MapPin size={13} /> Route</p>
            <p className="mt-1 text-[#788078] font-medium">
              {routeInfo?.distance ? `${routeInfo.distance} · ${routeInfo.duration}` : 'Calculating route…'}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F6EF] p-3">
            <p className="flex items-center gap-1.5 font-bold text-[#234B36]"><Clock3 size={13} /> Estimated arrival</p>
            <p className="mt-1 text-[#788078] font-medium">{routeInfo?.arrival ? formatDateTime(routeInfo.arrival) : 'Unavailable'}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function validPoint(latitude, longitude) {
  return latitude !== null && latitude !== undefined && latitude !== ''
    && longitude !== null && longitude !== undefined && longitude !== ''
    && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))
}
