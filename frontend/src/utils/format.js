export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatNumber(value, decimals = 0) {
  const num = Number(value ?? 0)
  if (Number.isNaN(num)) return '0'
  return num.toLocaleString('en-IN', { maximumFractionDigits: decimals })
}

export function toIsoOrNull(localDateTime) {
  if (!localDateTime) return null
  const d = new Date(localDateTime)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export function apiError(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || fallback
}

export function formatDuration(raw) {
  if (!raw) return '—'
  const match = String(raw).trim().match(/^(\d+(?:\.\d+)?)s$/i)
  const totalSeconds = match ? Math.round(Number(match[1])) : Number(raw)
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return String(raw)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.round((totalSeconds % 3600) / 60)
  if (hours > 0 && minutes > 0) return `${hours} hr ${minutes} min`
  if (hours > 0) return `${hours} hr`
  if (minutes > 0) return `${minutes} min`
  return `${totalSeconds} sec`
}

export function formatDistance(meters) {
  const value = Number(meters)
  if (!Number.isFinite(value) || value < 0) return '—'
  if (value < 1000) return `${Math.round(value)} m`
  return `${(value / 1000).toFixed(1)} km`
}

export function formatRelativeTime(value) {
  if (!value) return '—'
  const diffSec = Math.round((Date.now() - new Date(value).getTime()) / 1000)
  if (!Number.isFinite(diffSec)) return '—'
  if (diffSec < 10) return 'Just now'
  if (diffSec < 60) return `${diffSec}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return formatDate(value)
}

export const FOOD_CATEGORIES = [
  'Cooked Meals',
  'Fresh Produce',
  'Bakery & Bread',
  'Packaged Goods',
  'Dairy & Beverages',
  'Event Surplus',
  'Dry Grains & Staples',
]

export const FOOD_UNITS = ['kg', 'meals', 'plates', 'boxes', 'liters', 'packets']

export const DASHBOARD_HOME = {
  DONOR: '/dashboard/donor',
  RECIPIENT: '/dashboard/recipient',
  VOLUNTEER: '/dashboard/volunteer',
  ADMIN: '/dashboard/admin',
}
