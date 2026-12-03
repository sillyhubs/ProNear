import Link from "next/link"

import { BookingList, type BookingRow } from "@/components/booking/booking-list"
import { Button } from "@/components/ui/button"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"

export default async function ClientBookingsPage() {
  const { user } = await requireRole("client")
  const bookings = await prisma.booking.findMany({
    where: { clientId: user.id },
    include: {
      service: { select: { title: true } },
      provider: { select: { businessName: true, user: { select: { name: true } } } },
      payments: { where: { status: "PAID" }, select: { id: true }, take: 1 },
      _count: { select: { messages: { where: { readAt: null, senderId: { not: user.id } } } } },
    },
    orderBy: { startAt: "desc" },
  })

  const now = new Date()
  const toRow = (b: (typeof bookings)[number]): BookingRow => ({
    id: b.id,
    href: `${routes.clientBookings}/${b.id}`,
    title: b.service.title,
    subtitle: b.provider.businessName ?? b.provider.user.name,
    status: b.status,
    startAt: b.startAt,
    endAt: b.endAt,
    total: b.totalAmount.toString(),
    unread: b._count.messages,
    paid: b.payments.length > 0,
  })

  const isActive = (b: (typeof bookings)[number]) =>
    b.status === "IN_PROGRESS" ||
    (b.status === "COMPLETED" && b.payments.length === 0) ||
    ((b.status === "PENDING" || b.status === "ACCEPTED") && b.startAt > now)
  const active = bookings.filter(isActive).reverse()
  const past = bookings.filter((b) => !isActive(b))

  return (
    <main className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">My bookings</h1>
        <Button asChild>
          <Link href={routes.search}>Book a service</Link>
        </Button>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Upcoming, active and awaiting payment</h2>
        <BookingList rows={active.map(toRow)} empty="No upcoming bookings. Find a provider to get started." />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Past</h2>
        <BookingList rows={past.map(toRow)} empty="No past bookings yet." />
      </section>
    </main>
  )
}
