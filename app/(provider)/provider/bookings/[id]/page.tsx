import { ArrowLeft, EyeOff, MapPin, Phone } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { BookingHeader, BookingNotes, BookingPrice, BookingTimeline } from "@/components/booking/booking-details"
import { ProviderActions } from "@/components/booking/provider-actions"
import { BookingChat } from "@/components/chat/booking-chat"
import { RouteMap } from "@/components/map"
import { PaymentPanel } from "@/components/payment/payment-panel"
import { PickupPanel } from "@/components/pickup/pickup-panel"
import { closedReason, locationShared } from "@/lib/booking-rules"
import { formatKm, haversineKm } from "@/lib/geo"
import prisma from "@/lib/prisma"
import { requireProviderProfile } from "@/lib/provider"
import { routes } from "@/lib/routes"

export default async function ProviderBookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { profile } = await requireProviderProfile()
  const booking = await prisma.booking.findFirst({
    where: { id, providerId: profile.id },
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
      client: { select: { name: true, clientProfile: { select: { phone: true } } } },
    },
  })
  if (!booking) notFound()

  const shared = locationShared(booking.status)
  const distance = haversineKm(profile, booking)
  const phone = booking.client.clientProfile?.phone

  return (
    <main className="flex flex-col gap-6">
      <Link
        href={routes.providerBookings}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All bookings
      </Link>

      <BookingHeader booking={booking} title={booking.client.name} />
      {booking.customRequest && (
        <Link
          href={`${routes.providerRequests}/${booking.customRequest.id}`}
          className="-mt-4 w-fit text-sm text-primary hover:underline"
        >
          Booked from a custom request
        </Link>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <ProviderActions booking={booking} size="default" showHints />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Client</h2>
            <div className="flex flex-col gap-1 text-sm">
              <span className="font-medium">{booking.client.name}</span>
              {shared && phone && (
                <a href={`tel:${phone}`} className="inline-flex items-center gap-1.5">
                  <Phone className="size-4 text-muted-foreground" aria-hidden />
                  {phone}
                </a>
              )}
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-4" aria-hidden />
                {shared ? booking.address : `About ${formatKm(distance)} from your location`}
              </span>
            </div>
            {shared ? (
              <RouteMap
                from={{ lat: profile.lat, lng: profile.lng }}
                to={{ lat: booking.lat, lng: booking.lng }}
                fromLabel="You"
                toLabel={`${booking.client.name}'s location`}
              />
            ) : (
              <p className="flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                <EyeOff className="size-4 shrink-0" aria-hidden />
                The exact address, phone and route appear after you accept the booking.
              </p>
            )}
          </section>
          <PickupPanel
            bookingId={booking.id}
            bookingStatus={booking.status}
            bookingStartAt={booking.startAt}
            bookingAddress={booking.address}
            pickup={booking.pickup}
            viewer="provider"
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
              viewer="provider"
            />
          </BookingPrice>
          <BookingTimeline booking={booking} />
        </aside>
      </div>
    </main>
  )
}
