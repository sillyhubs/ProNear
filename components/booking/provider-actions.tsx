import { ActionButton } from "@/components/action-button"
import { RejectButton } from "@/components/booking/reject-button"
import { canComplete, canRespond, canStart, START_EARLY_MIN } from "@/lib/booking-rules"
import { acceptBooking, completeBooking, startBooking } from "@/server/actions/booking"

export function ProviderActions({
  booking,
  size = "sm",
  showHints = false,
}: {
  booking: { id: string; status: string; startAt: Date }
  size?: "sm" | "default"
  showHints?: boolean
}) {
  if (canRespond(booking)) {
    return (
      <>
        <ActionButton action={acceptBooking.bind(null, booking.id)} successMessage="Booking accepted" variant="default" size={size}>
          Accept
        </ActionButton>
        <RejectButton bookingId={booking.id} />
      </>
    )
  }

  if (canStart(booking)) {
    return (
      <ActionButton
        action={startBooking.bind(null, booking.id)}
        confirmMessage="Start this job now? The start time will be recorded."
        successMessage="Job started"
        variant="default"
        size={size}
      >
        Start job
      </ActionButton>
    )
  }

  if (canComplete(booking)) {
    return (
      <ActionButton
        action={completeBooking.bind(null, booking.id)}
        confirmMessage="Mark this job as completed? The client will then be asked to pay."
        successMessage="Job completed"
        variant="default"
        size={size}
      >
        Mark completed
      </ActionButton>
    )
  }

  if (showHints && booking.status === "ACCEPTED") {
    return (
      <p className="text-sm text-muted-foreground">
        You can start this job up to {START_EARLY_MIN} minutes before the scheduled time.
      </p>
    )
  }

  return null
}
