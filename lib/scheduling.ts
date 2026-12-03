export const NEPAL_TZ = "Asia/Kathmandu"
const NEPAL_OFFSET_MIN = 345
export const SLOT_STEP_MIN = 30
export const MIN_LEAD_MIN = 30
export const MAX_DAYS_AHEAD = 30
export const BLOCKING_STATUSES = ["ACCEPTED", "IN_PROGRESS"] as const

export type AvailabilityWindow = { dayOfWeek: number; startTime: string; endTime: string }
export type Interval = { startAt: Date; endAt: Date }

export function toMinutes(time: string) {
  const [h, m] = time.split(":").map(Number)
  return h * 60 + m
}

export function fromMinutes(total: number) {
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

function parseDate(date: string) {
  const [y, m, d] = date.split("-").map(Number)
  return Date.UTC(y, m - 1, d)
}

export function isValidDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const ms = parseDate(date)
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === date
}

export function nepalDateTimeToUtc(date: string, time: string) {
  return new Date(parseDate(date) + (toMinutes(time) - NEPAL_OFFSET_MIN) * 60_000)
}

export function dayOfWeekFor(date: string) {
  return new Date(parseDate(date)).getUTCDay()
}

export function nepalToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: NEPAL_TZ }).format(now)
}

export function addDays(date: string, days: number) {
  return new Date(parseDate(date) + days * 86_400_000).toISOString().slice(0, 10)
}

export function overlaps(a: Interval, b: Interval) {
  return a.startAt < b.endAt && b.startAt < a.endAt
}

export function fitsAvailability(
  availability: AvailabilityWindow[],
  date: string,
  startTime: string,
  durationMinutes: number
) {
  const dow = dayOfWeekFor(date)
  const start = toMinutes(startTime)
  const end = start + durationMinutes
  return availability.some(
    (a) => a.dayOfWeek === dow && start >= toMinutes(a.startTime) && end <= toMinutes(a.endTime)
  )
}

export function isWithinBookingWindow(startAt: Date, now = new Date()) {
  const earliest = now.getTime() + MIN_LEAD_MIN * 60_000
  const latest = parseDate(addDays(nepalToday(now), MAX_DAYS_AHEAD + 1))
  return startAt.getTime() >= earliest && startAt.getTime() < latest
}

export function openSlots({
  availability,
  date,
  durationMinutes,
  busy,
  now = new Date(),
}: {
  availability: AvailabilityWindow[]
  date: string
  durationMinutes: number
  busy: Interval[]
  now?: Date
}) {
  const dow = dayOfWeekFor(date)
  const slots: string[] = []

  for (const window of availability.filter((a) => a.dayOfWeek === dow)) {
    const last = toMinutes(window.endTime) - durationMinutes
    for (let m = toMinutes(window.startTime); m <= last; m += SLOT_STEP_MIN) {
      const time = fromMinutes(m)
      const startAt = nepalDateTimeToUtc(date, time)
      const endAt = new Date(startAt.getTime() + durationMinutes * 60_000)
      if (!isWithinBookingWindow(startAt, now)) continue
      if (busy.some((b) => overlaps(b, { startAt, endAt }))) continue
      slots.push(time)
    }
  }
  return slots
}
