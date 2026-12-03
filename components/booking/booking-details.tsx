import { CalendarClock, Check, Circle } from "lucide-react"

import { StatusBadge } from "@/components/status-badge"
import { displayStatus } from "@/lib/booking-rules"
import { formatHours, formatNepalDateTime, formatNpr, formatTimeRange } from "@/lib/format"
import { cn } from "@/lib/utils"

type Booking = {
  status: string
  startAt: Date
  endAt: Date
  pricingModel: "FIXED" | "HOURLY"
  rate: { toString(): string }
  serviceFee: { toString(): string }
  pickupFee: { toString(): string }
  totalAmount: { toString(): string }
  notes: string | null
  rejectionReason: string | null
  cancelledBy: string | null
  createdAt: Date
  startedAt: Date | null
  completedAt: Date | null
  updatedAt: Date
  service: { title: string; category: { name: string } }
}

export function BookingHeader({ booking, title }: { booking: Booking; title: string }) {
  return (
    <header className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold">{booking.service.title}</h1>
        <StatusBadge status={displayStatus(booking)} />
      </div>
      <p className="text-muted-foreground">
        {booking.service.category.name} · {title}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-sm">
        <CalendarClock className="size-4 text-muted-foreground" aria-hidden />
        {formatTimeRange(booking.startAt, booking.endAt)}
      </p>
    </header>
  )
}

export function BookingPrice({ booking, children }: { booking: Booking; children?: React.ReactNode }) {
  const rate = Number(booking.rate.toString())
  const hours = rate > 0 ? Number(booking.serviceFee.toString()) / rate : 0
  const pickup = Number(booking.pickupFee.toString())

  return (
    <section className="flex flex-col gap-3 rounded-xl border p-5">
      <h2 className="font-semibold">Bill</h2>
      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">
            {booking.pricingModel === "HOURLY"
              ? `${formatNpr(booking.rate.toString())}/hr × ${formatHours(hours)}`
              : "Fixed price"}
          </dt>
          <dd className="tabular-nums">{formatNpr(booking.serviceFee.toString())}</dd>
        </div>
        {pickup > 0 && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Pickup</dt>
            <dd className="tabular-nums">{formatNpr(pickup)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 border-t pt-2 text-base font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatNpr(booking.totalAmount.toString())}</dd>
        </div>
      </dl>
      {children}
    </section>
  )
}

export function BookingTimeline({ booking }: { booking: Booking }) {
  const ended =
    booking.status === "REJECTED"
      ? { label: "Rejected by provider", at: booking.updatedAt }
      : booking.status === "CANCELLED"
        ? { label: `Cancelled by ${booking.cancelledBy ?? "client"}`, at: booking.updatedAt }
        : null

  const steps = [
    { label: "Requested", at: booking.createdAt },
    ...(ended
      ? [ended]
      : [
          {
            label: "Accepted",
            at: ["ACCEPTED", "IN_PROGRESS", "COMPLETED"].includes(booking.status) ? booking.updatedAt : null,
            hideTime: booking.status !== "ACCEPTED",
          },
          { label: "Started", at: booking.startedAt },
          { label: "Completed", at: booking.completedAt },
        ]),
  ]

  return (
    <section className="flex flex-col gap-3 rounded-xl border p-5">
      <h2 className="font-semibold">Progress</h2>
      <ol className="flex flex-col gap-3 text-sm">
        {steps.map((s) => (
          <li key={s.label} className="flex items-start gap-2">
            {s.at ? (
              <Check className="mt-0.5 size-4 text-emerald-600" aria-hidden />
            ) : (
              <Circle className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
            )}
            <div>
              <p className={cn(!s.at && "text-muted-foreground")}>{s.label}</p>
              {s.at && !("hideTime" in s && s.hideTime) && (
                <p className="text-xs text-muted-foreground">{formatNepalDateTime(s.at)}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
      {booking.rejectionReason && (
        <p className="rounded-lg bg-muted p-3 text-sm">Reason: {booking.rejectionReason}</p>
      )}
    </section>
  )
}

export function BookingNotes({ notes }: { notes: string | null }) {
  if (!notes) return null
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">Notes</h2>
      <p className="text-sm whitespace-pre-line">{notes}</p>
    </section>
  )
}
