import { ArrowRight, Truck } from "lucide-react"

import { ActionButton } from "@/components/action-button"
import { PickupRequestForm, PickupScheduleForm } from "@/components/pickup/pickup-forms"
import { StatusBadge } from "@/components/status-badge"
import { formatNepalDateTime, formatNpr } from "@/lib/format"
import { NEPAL_TZ, nepalToday } from "@/lib/scheduling"
import { advancePickup, cancelPickup } from "@/server/actions/pickup"

type Pickup = {
  pickupAddress: string
  dropoffAddress: string
  scheduledAt: Date | null
  fee: { toString(): string }
  status: "REQUESTED" | "SCHEDULED" | "PICKED_UP" | "DELIVERED" | "CANCELLED"
}

const FEE_EDITABLE = ["PENDING", "ACCEPTED", "IN_PROGRESS"]

function nepalParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: NEPAL_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ""
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` }
}

export function PickupPanel({
  bookingId,
  bookingStatus,
  bookingStartAt,
  bookingAddress,
  pickup,
  viewer,
}: {
  bookingId: string
  bookingStatus: string
  bookingStartAt: Date
  bookingAddress: string
  pickup: Pickup | null
  viewer: "client" | "provider"
}) {
  const closed = bookingStatus === "REJECTED" || bookingStatus === "CANCELLED"
  const feeEditable = FEE_EDITABLE.includes(bookingStatus)
  const canRequest =
    viewer === "client" &&
    (bookingStatus === "PENDING" || bookingStatus === "ACCEPTED") &&
    bookingStartAt > new Date() &&
    (!pickup || pickup.status === "CANCELLED")

  if (closed && !pickup) return null
  if (!pickup && !canRequest) return null

  return (
    <section className="flex flex-col gap-3 rounded-xl border p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <Truck className="size-4" aria-hidden />
          Pickup and delivery
        </h2>
        {pickup && <StatusBadge status={pickup.status} />}
      </div>

      {pickup && pickup.status !== "CANCELLED" && (
        <div className="flex flex-col gap-1 text-sm">
          <p className="flex flex-wrap items-center gap-1.5">
            {pickup.pickupAddress}
            <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
            {pickup.dropoffAddress}
          </p>
          <p className="text-muted-foreground">
            {pickup.scheduledAt ? formatNepalDateTime(pickup.scheduledAt) : "Waiting for the provider to schedule"}
            {pickup.status !== "REQUESTED" && ` · Fee ${formatNpr(pickup.fee.toString())}`}
          </p>
        </div>
      )}

      {pickup?.status === "CANCELLED" && <p className="text-sm text-muted-foreground">The pickup was cancelled.</p>}

      {canRequest && (
        <>
          <p className="text-sm text-muted-foreground">
            Need items picked up or delivered? The provider sets the time and fee.
          </p>
          <PickupRequestForm bookingId={bookingId} defaultDropoff={bookingAddress} />
        </>
      )}

      {viewer === "provider" && pickup && !closed && (
        <>
          {feeEditable && (pickup.status === "REQUESTED" || pickup.status === "SCHEDULED") && (
            <PickupScheduleForm
              bookingId={bookingId}
              minDate={nepalToday()}
              defaultValues={
                pickup.scheduledAt
                  ? { ...nepalParts(pickup.scheduledAt), fee: Number(pickup.fee.toString()) }
                  : {}
              }
            />
          )}
          {(pickup.status === "SCHEDULED" || pickup.status === "PICKED_UP") && (
            <ActionButton
              action={advancePickup.bind(null, bookingId)}
              confirmMessage={pickup.status === "SCHEDULED" ? "Mark items as picked up?" : "Mark items as delivered?"}
              successMessage="Pickup updated"
              variant="default"
            >
              {pickup.status === "SCHEDULED" ? "Mark picked up" : "Mark delivered"}
            </ActionButton>
          )}
        </>
      )}

      {pickup && feeEditable && (pickup.status === "REQUESTED" || pickup.status === "SCHEDULED") && (
        <div>
          <ActionButton
            action={cancelPickup.bind(null, bookingId)}
            confirmMessage={viewer === "client" ? "Cancel the pickup?" : "Decline this pickup? Any fee is removed."}
            successMessage="Pickup cancelled"
          >
            {viewer === "client" ? "Cancel pickup" : "Decline pickup"}
          </ActionButton>
        </div>
      )}
    </section>
  )
}
