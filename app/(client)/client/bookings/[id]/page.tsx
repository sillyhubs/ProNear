import { ArrowLeft, MapPin, Phone } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ActionButton } from "@/components/action-button"
import { BookingHeader, BookingNotes, BookingPrice, BookingTimeline } from "@/components/booking/booking-details"
import { BookingChat } from "@/components/chat/booking-chat"
import { RouteMap } from "@/components/map"
import { PaymentPanel } from "@/components/payment/payment-panel"
import { PickupPanel } from "@/components/pickup/pickup-panel"
import { requireRole } from "@/lib/auth/session"
import { canClientCancel, closedReason, locationShared } from "@/lib/booking-rules"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"
import { cancelBooking } from "@/server/actions/booking"

const paymentBanners: Record<string, { tone: string; text: string }> = {
  paid: { tone: "border-emerald-500/30 bg-emerald-500/5", text: "Payment successful. Thank you!" },
  pending: {
    tone: "border-amber-500/30 bg-amber-500/5",
    text: "eSewa has not confirmed the payment yet. Use “Check payment status” in a few minutes.",
  },
  failed: { tone: "border-red-500/30 bg-red-500/5", text: "The payment was cancelled or failed. You can try again." },
  invalid: {
    tone: "border-red-500/30 bg-red-500/5",
    text: "We could not verify the response from eSewa. If money was deducted, use “Check payment status”.",
  },
}

export default async function ClientBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ payment?: string }>
}) {
  const { id } = await params
  const banner = paymentBanners[(await searchParams).payment ?? ""]
  const { user } = await requireRole("client")
  const booking = await prisma.booking.findFirst({
    where: { id, clientId: user.id },
    include: {
      payments: {
        select: { id: true, status: true, esewaRefId: true, paidAt: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      },
      pickup: {
        select: { pickupAddress: true, dropoffAddress: true, scheduledAt: true, fee: true, status: true },
      },
      customRequest: { select: { id: true } },
      service: { select: { title: true, category: { select: { name: true } } } },
      provider: {
        select: {
          id: true,
          businessName: true,
          phone: true,
          address: true,
          lat: true,
          lng: true,
          user: { select: { name: true } },
        },
      },
    },
  })
  if (!booking) notFound()

  const providerName = booking.provider.businessName ?? booking.provider.user.name

  return (
    <main className="flex flex-col gap-6">
      <Link
        href={routes.clientBookings}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All bookings
      </Link>

      <BookingHeader booking={booking} title={providerName} />
      {booking.customRequest && (
        <Link
          href={`${routes.clientRequests}/${booking.customRequest.id}`}
          className="-mt-4 w-fit text-sm text-primary hover:underline"
        >
          Booked from your custom request
        </Link>
      )}

      {banner && <p className={`rounded-xl border p-4 text-sm ${banner.tone}`}>{banner.text}</p>}

      {booking.status === "PENDING" && booking.startAt > new Date() && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          Waiting for {providerName} to accept your request.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Provider</h2>
            <div className="flex flex-col gap-1 text-sm">
              <Link href={`/providers/${booking.provider.id}`} className="font-medium hover:underline">
                {providerName}
              </Link>
              {locationShared(booking.status) && (
                <a href={`tel:${booking.provider.phone}`} className="inline-flex items-center gap-1.5">
                  <Phone className="size-4 text-muted-foreground" aria-hidden />
                  {booking.provider.phone}
                </a>
              )}
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-4" aria-hidden />
                Job at {booking.address}
              </span>
            </div>
            <RouteMap
              from={{ lat: booking.lat, lng: booking.lng }}
              to={{ lat: booking.provider.lat, lng: booking.provider.lng }}
              fromLabel="Job location"
              toLabel={providerName}
            />
          </section>
          <PickupPanel
            bookingId={booking.id}
            bookingStatus={booking.status}
            bookingStartAt={booking.startAt}
            bookingAddress={booking.address}
            pickup={booking.pickup}
            viewer="client"
          />
          <BookingNotes notes={booking.notes} />
          <BookingChat bookingId={booking.id} closedReason={closedReason(booking)} />
        </div>

        <aside className="flex flex-col gap-4">
          <BookingPrice booking={booking}>
            <PaymentPanel
              bookingId={booking.id}
              bookingStatus={booking.status}
              total={booking.totalAmount.toString()}
              payments={booking.payments}
              viewer="client"
            />
          </BookingPrice>
          <BookingTimeline booking={booking} />
          {canClientCancel(booking) && (
            <ActionButton
              action={cancelBooking.bind(null, booking.id)}
              confirmMessage="Cancel this booking?"
              successMessage="Booking cancelled"
              variant="destructive"
              size="default"
            >
              Cancel booking
            </ActionButton>
          )}
        </aside>
      </div>
    </main>
  )
}
