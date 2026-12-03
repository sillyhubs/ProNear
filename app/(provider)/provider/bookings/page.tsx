import { BookingList, type BookingRow } from "@/components/booking/booking-list"
import { ProviderActions } from "@/components/booking/provider-actions"
import { requireProviderProfile } from "@/lib/provider"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"

export default async function ProviderBookingsPage() {
  const { user, profile } = await requireProviderProfile()
  const bookings = await prisma.booking.findMany({
    where: { providerId: profile.id },
    include: {
      service: { select: { title: true } },
      client: { select: { name: true } },
      payments: { where: { status: "PAID" }, select: { id: true }, take: 1 },
      _count: { select: { messages: { where: { readAt: null, senderId: { not: user.id } } } } },
    },
    orderBy: { startAt: "asc" },
  })

  const now = new Date()
  const toRow = (b: (typeof bookings)[number]): BookingRow => ({
    id: b.id,
    href: `${routes.providerBookings}/${b.id}`,
    title: b.service.title,
    subtitle: b.client.name,
    status: b.status,
    startAt: b.startAt,
    endAt: b.endAt,
    total: b.totalAmount.toString(),
    unread: b._count.messages,
    paid: b.payments.length > 0,
    actions: <ProviderActions booking={b} />,
  })

  const requests = bookings.filter((b) => b.status === "PENDING" && b.startAt > now)
  const upcoming = bookings.filter((b) => b.status === "ACCEPTED" || b.status === "IN_PROGRESS")
  const history = bookings
    .filter((b) => !requests.includes(b) && !upcoming.includes(b))
    .reverse()

  return (
    <main className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Bookings</h1>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">
          New requests {requests.length > 0 && <span className="text-muted-foreground">({requests.length})</span>}
        </h2>
        <BookingList rows={requests.map(toRow)} empty="No new booking requests." />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Upcoming and in progress</h2>
        <BookingList rows={upcoming.map(toRow)} empty="No accepted bookings yet." />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">History</h2>
        <BookingList rows={history.map(toRow)} empty="No past bookings yet." />
      </section>
    </main>
  )
}
