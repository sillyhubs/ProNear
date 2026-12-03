export function formatNpr(amount: number | string) {
  return `Rs ${Number(amount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
}

export function formatDate(date: Date) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

const nepalDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kathmandu",
})

const nepalTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Kathmandu",
})

export function formatNepalDate(date: Date) {
  return nepalDate.format(date)
}

export function formatNepalTime(date: Date) {
  return nepalTime.format(date)
}

export function formatNepalDateTime(date: Date) {
  return `${nepalDate.format(date)}, ${nepalTime.format(date)}`
}

export function formatTimeRange(start: Date, end: Date) {
  return `${formatNepalDate(start)} · ${formatNepalTime(start)} – ${formatNepalTime(end)}`
}

export function formatHours(hours: number) {
  return hours === 1 ? "1 hour" : `${hours} hours`
}
