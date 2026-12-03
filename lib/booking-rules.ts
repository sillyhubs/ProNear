export const START_EARLY_MIN = 60

type BookingLike = { status: string; startAt: Date }

export function displayStatus(b: BookingLike, now = new Date()) {
  return b.status === "PENDING" && b.startAt <= now ? "EXPIRED" : b.status
}

export function canClientCancel(b: BookingLike, now = new Date()) {
  return (b.status === "PENDING" || b.status === "ACCEPTED") && b.startAt > now
}

export function canRespond(b: BookingLike, now = new Date()) {
  return b.status === "PENDING" && b.startAt > now
}

export function canStart(b: BookingLike, now = new Date()) {
  return b.status === "ACCEPTED" && now.getTime() >= b.startAt.getTime() - START_EARLY_MIN * 60_000
}

export function canComplete(b: BookingLike) {
  return b.status === "IN_PROGRESS"
}

export function canPay(status: string, paid: boolean) {
  return status === "COMPLETED" && !paid
}

export function chatOpen(b: BookingLike, now = new Date()) {
  if (b.status === "REJECTED" || b.status === "CANCELLED") return false
  return displayStatus(b, now) !== "EXPIRED"
}

export function closedReason(b: BookingLike, now = new Date()) {
  if (b.status === "REJECTED") return "This booking was rejected, so the chat is closed."
  if (b.status === "CANCELLED") return "This booking was cancelled, so the chat is closed."
  if (displayStatus(b, now) === "EXPIRED") return "This request expired without a response, so the chat is closed."
  return undefined
}

export function locationShared(status: string) {
  return status === "ACCEPTED" || status === "IN_PROGRESS" || status === "COMPLETED"
}
