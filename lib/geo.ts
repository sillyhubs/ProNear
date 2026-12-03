export type LatLng = { lat: number; lng: number }

export const NEPAL_CENTER: LatLng = { lat: 27.7, lng: 84.43 }

export function haversineKm(a: LatLng, b: LatLng) {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function formatKm(km: number) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`
}

export function formatDuration(seconds: number) {
  const mins = Math.round(seconds / 60)
  if (mins < 60) return `${mins} min`
  return `${Math.floor(mins / 60)} h ${mins % 60} min`
}

export function parseLatLng(lat?: string, lng?: string): LatLng | null {
  const la = Number(lat)
  const ln = Number(lng)
  if (!lat || !lng || !Number.isFinite(la) || !Number.isFinite(ln)) return null
  if (la < -90 || la > 90 || ln < -180 || ln > 180) return null
  return { lat: la, lng: ln }
}

export function googleMapsDirectionsUrl(to: LatLng, from?: LatLng | null) {
  const params = new URLSearchParams({ api: "1", destination: `${to.lat},${to.lng}` })
  if (from) params.set("origin", `${from.lat},${from.lng}`)
  return `https://www.google.com/maps/dir/?${params}`
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export function nepalDayOfWeek(date = new Date()) {
  const short = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "Asia/Kathmandu",
  }).format(date)
  return WEEKDAYS.indexOf(short)
}
