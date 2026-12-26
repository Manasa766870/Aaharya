let mapsPromise

export function loadGoogleMaps() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
  if (!apiKey) return Promise.reject(new Error('Set VITE_GOOGLE_MAPS_API_KEY to enable Google Maps and Places.'))
  if (window.google?.maps?.places) return Promise.resolve(window.google.maps)
  if (mapsPromise) return mapsPromise

  mapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places`
    script.async = true
    script.defer = true
    script.onload = () => {
      if (window.google?.maps?.places) resolve(window.google.maps)
      else reject(new Error('Google Maps loaded without the Places library. Check enabled APIs and key restrictions.'))
    }
    script.onerror = () => reject(new Error('Google Maps could not load. Check the API key, billing, and API restrictions.'))
    document.head.appendChild(script)
  }).catch((error) => {
    mapsPromise = undefined
    throw error
  })

  return mapsPromise
}
