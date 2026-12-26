
import { useEffect, useRef, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  useMap,
} from 'react-leaflet'
import L from 'leaflet'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import {
  Navigation,
  Clock3,
  MapPin,
  UserRound,
  ExternalLink,
  Radio,
} from 'lucide-react'

import { assignmentService } from '../../services/requestService'
import {
  formatDateTime,
  formatRelativeTime,
} from '../../utils/format'

import 'leaflet/dist/leaflet.css'

const ROUTE_MIN_INTERVAL_MS = 25000

// Custom map markers
const createIcon = (label, color) =>
  L.divIcon({
    className: '',
    html: `
      <div style="
        width:32px;
        height:32px;
        border-radius:50%;
        background:${color};
        color:white;
        border:3px solid white;
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight:bold;
        font-size:12px;
        box-shadow:0 2px 7px #555;
      ">${label}</div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })

const pickupIcon = createIcon('P', '#C97952')
const deliveryIcon = createIcon('D', '#234B36')
const volunteerIcon = createIcon('V', '#2D7FF9')

// Automatically adjust map view to show delivery locations
function MapBoundsController({ pickup, delivery, live }) {
  const map = useMap()

  useEffect(() => {
    const points = [pickup, delivery, live].filter(Boolean)

    if (points.length === 1) {
      map.setView(points[0], 15)
    } else if (points.length > 1) {
      map.fitBounds(
        L.latLngBounds(points),
        { padding: [45, 45], maxZoom: 15 }
      )
    }
  }, [
    map,
    pickup?.lat,
    pickup?.lng,
    delivery?.lat,
    delivery?.lng,
    Boolean(live),
  ])

  return null
}

export default function LiveDeliveryMap({
  assignmentId,
  height = '380px',
}) {
  const stompRef = useRef(null)
  const lastRouteAtRef = useRef(0)
  const lastRouteStatusRef = useRef('')
  const routeRequestRef = useRef(0)

  const [snapshot, setSnapshot] = useState(null)
  const [routeInfo, setRouteInfo] = useState(null)
  const [routeCoordinates, setRouteCoordinates] = useState([])
  const [error, setError] = useState('')
  const [socketConnected, setSocketConnected] = useState(false)

  const applySnapshot = (next) => {
    if (!next) return

    setSnapshot((previous) => ({
      ...previous,
      ...next,
    }))
  }

  // WebSocket connection and polling
  useEffect(() => {
    let active = true

    const saved = localStorage.getItem('aaharya_auth')
    let token = ''

    try {
      token = saved ? JSON.parse(saved).token : ''
    } catch {
      token = ''
    }

    const refresh = async () => {
      try {
        const latest =
          await assignmentService.getLocation(assignmentId)

        if (active) {
          applySnapshot(latest)
          setError('')
        }
      } catch (pollError) {
        if (active) {
          setError(
            pollError.response?.data?.message ||
            'Live tracking is unavailable'
          )
        }
      }
    }

    refresh()

    const poll = setInterval(refresh, 15000)

    const client = new Client({
      webSocketFactory: () =>
        new SockJS(
          `${import.meta.env.VITE_BACKEND_URL?.replace(/\/$/, '') || ''}/ws/tracking`
        ),

      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,

      connectHeaders: token
        ? { Authorization: `Bearer ${token}` }
        : {},

      onConnect: () => {
        if (active) setSocketConnected(true)

        client.subscribe(
          `/topic/tracking/${assignmentId}`,
          (message) => {
            try {
              applySnapshot(JSON.parse(message.body))
            } catch {
              // Ignore malformed messages
            }
          }
        )
      },

      onStompError: (frame) => {
        if (active) {
          setSocketConnected(false)
          setError(
            frame.headers?.message ||
            'Secure tracking connection failed'
          )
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
      client.deactivate()
      stompRef.current = null
    }
  }, [assignmentId])

  // Prepare coordinates
  const pickup = validPoint(
    snapshot?.pickupLatitude,
    snapshot?.pickupLongitude
  )
    ? {
        lat: Number(snapshot.pickupLatitude),
        lng: Number(snapshot.pickupLongitude),
      }
    : null

  const delivery = validPoint(
    snapshot?.deliveryLatitude,
    snapshot?.deliveryLongitude
  )
    ? {
        lat: Number(snapshot.deliveryLatitude),
        lng: Number(snapshot.deliveryLongitude),
      }
    : null

  const live =
    snapshot?.sharing &&
    validPoint(snapshot?.latitude, snapshot?.longitude)
      ? {
          lat: Number(snapshot.latitude),
          lng: Number(snapshot.longitude),
        }
      : null

  // Calculate road route using public OSRM demo routing
  useEffect(() => {
    if (!pickup || !delivery) return

    const destination =
      snapshot?.status === 'PICKED_UP' ||
      snapshot?.status === 'IN_TRANSIT' ||
      snapshot?.status === 'ARRIVING_AT_RECIPIENT' ||
      snapshot?.status === 'DELIVERED' ||
      snapshot?.status === 'COMPLETED'
        ? delivery
        : pickup

    const origin = live || pickup

    const now = Date.now()
    const statusChanged =
      snapshot?.status !== lastRouteStatusRef.current

    if (
      !statusChanged &&
      now - lastRouteAtRef.current < ROUTE_MIN_INTERVAL_MS
    ) {
      return
    }

    lastRouteAtRef.current = now
    lastRouteStatusRef.current = snapshot?.status || ''

    const requestId = ++routeRequestRef.current
    const controller = new AbortController()

    const calculateRoute = async () => {
      try {
        const url =
          `https://router.project-osrm.org/route/v1/driving/` +
          `${origin.lng},${origin.lat};${destination.lng},${destination.lat}` +
          `?overview=full&geometries=geojson`

        const response = await fetch(url, {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error('Unable to calculate road route')
        }

        const data = await response.json()

        if (
          requestId !== routeRequestRef.current ||
          !data.routes?.length
        ) {
          return
        }

        const route = data.routes[0]

        // OSRM coordinates are [longitude, latitude]
        const coordinates = route.geometry.coordinates.map(
          ([lng, lat]) => [lat, lng]
        )

        setRouteCoordinates(coordinates)

        const durationSeconds = route.duration

        setRouteInfo({
          distance: `${(route.distance / 1000).toFixed(1)} km`,
          duration: `${Math.round(durationSeconds / 60)} min`,
          arrival: new Date(
            Date.now() + durationSeconds * 1000
          ).toISOString(),
        })

        setError('')
      } catch (routeError) {
        if (routeError.name !== 'AbortError') {
          setError(routeError.message)
        }
      }
    }

    calculateRoute()

    return () => controller.abort()
  }, [
    snapshot,
    pickup?.lat,
    pickup?.lng,
    delivery?.lat,
    delivery?.lng,
    live?.lat,
    live?.lng,
  ])

  const hasPickup = Boolean(pickup)
  const hasDelivery = Boolean(delivery)

  const navUrl =
    hasPickup && hasDelivery
      ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${pickup.lat}%2C${pickup.lng}%3B${delivery.lat}%2C${delivery.lng}`
      : null

  return (
    <div className="overflow-hidden rounded-2xl border border-[#dfe8d8] bg-white shadow-sm">

      {/* Map header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efece2] px-4 py-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-bold text-[#234B36]">
            <Navigation size={15} className="text-[#4F7957]" />
            Live delivery tracking
          </p>

          <p className="mt-0.5 text-xs text-[#788078]">
            {snapshot?.volunteerName
              ? `Volunteer: ${snapshot.volunteerName}`
              : 'Volunteer location pending'}

            {snapshot?.recordedAt
              ? ` · Last ping ${formatRelativeTime(snapshot.recordedAt)}`
              : ''}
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
              snapshot?.sharing
                ? 'bg-[#e5f3e8] text-[#234B36]'
                : 'bg-[#f1eee4] text-[#788078]'
            }`}
          >
            <Radio
              size={11}
              className={
                snapshot?.sharing && socketConnected
                  ? 'animate-pulse text-[#4F7957]'
                  : ''
              }
            />

            {snapshot?.sharing ? 'LIVE GPS' : 'TRACKING OFF'}
          </span>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="m-3 rounded-xl border border-[#e8bfb6] bg-[#fbeae6] px-3 py-2 text-xs text-[#9a3f2b]"
        >
          {error}
        </div>
      )}

      {/* OpenStreetMap + Leaflet */}
      <MapContainer
        center={[20.5937, 78.9629]}
        zoom={5}
        scrollWheelZoom
        style={{
          height,
          width: '100%',
          background: '#EFEBDD',
        }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapBoundsController
          pickup={pickup}
          delivery={delivery}
          live={live}
        />

        {pickup && (
          <Marker
            position={[pickup.lat, pickup.lng]}
            icon={pickupIcon}
          />
        )}

        {delivery && (
          <Marker
            position={[delivery.lat, delivery.lng]}
            icon={deliveryIcon}
          />
        )}

        {live && (
          <Marker
            position={[live.lat, live.lng]}
            icon={volunteerIcon}
            title="Volunteer live location"
          />
        )}

        {routeCoordinates.length > 0 && (
          <Polyline
            positions={routeCoordinates}
            pathOptions={{
              color: '#4F7957',
              weight: 5,
              opacity: 0.9,
            }}
          />
        )}
      </MapContainer>

      {/* Delivery information */}
      {snapshot && (
        <div className="grid grid-cols-1 gap-2 border-t border-[#efece2] p-3 text-xs sm:grid-cols-3">

          <div className="rounded-xl bg-[#F8F6EF] p-3">
            <p className="flex items-center gap-1.5 font-bold text-[#234B36]">
              <UserRound size={13} /> Status
            </p>

            <p className="mt-1 font-medium text-[#788078]">
              {snapshot.status?.replaceAll('_', ' ') || 'Unknown'}
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F6EF] p-3">
            <p className="flex items-center gap-1.5 font-bold text-[#234B36]">
              <MapPin size={13} /> Route
            </p>

            <p className="mt-1 font-medium text-[#788078]">
              {routeInfo?.distance
                ? `${routeInfo.distance} · ${routeInfo.duration}`
                : 'Calculating route…'}
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F6EF] p-3">
            <p className="flex items-center gap-1.5 font-bold text-[#234B36]">
              <Clock3 size={13} /> Estimated arrival
            </p>

            <p className="mt-1 font-medium text-[#788078]">
              {routeInfo?.arrival
                ? formatDateTime(routeInfo.arrival)
                : 'Unavailable'}
            </p>
          </div>

        </div>
      )}
    </div>
  )
}

function validPoint(latitude, longitude) {
  return (
    latitude !== null &&
    latitude !== undefined &&
    latitude !== '' &&
    longitude !== null &&
    longitude !== undefined &&
    longitude !== '' &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude))
  )
}
