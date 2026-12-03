import { MapPin, Search } from "lucide-react"
import Link from "next/link"

import { BookingList } from "@/components/booking/booking-list"
import { Button } from "@/components/ui/button"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"

export default async function ClientDashboardPage() {
  const { user } = await requireRole("client")
  const [profile, categories, upcoming] = await Promise.all([
    prisma.clientProfile.findUnique({ where: { userId: user.id }, select: { lat: true, address: true } }),
    prisma.serviceCategory.findMany({
      where: { isActive: true },
      select: { slug: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.booking.findMany({
      where: {
        clientId: user.id,
        OR: [{ status: "IN_PROGRESS" }, { status: { in: ["PENDING", "ACCEPTED"] }, startAt: { gt: new Date() } }],
      },
      include: {
        service: { select: { title: true } },
        provider: { select: { businessName: true, user: { select: { name: true } } } },
      },
      orderBy: { startAt: "asc" },
      take: 3,
    }),
  ])
  const hasLocation = profile?.lat != null

  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Hello, {user.name}</h1>
        <p className="text-muted-foreground">What do you need done today?</p>
      </div>

      {!hasLocation && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm">
            <MapPin className="size-5 shrink-0 text-amber-600" aria-hidden />
            Save your location to see providers sorted by distance.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href={routes.clientProfile}>Set location</Link>
          </Button>
        </div>
      )}

      <form action={routes.search} method="get" className="flex gap-2">
        <input
          name="q"
          placeholder="Search plumber, electrician, tractor…"
          aria-label="Search services"
          className="h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <Button type="submit" size="lg" className="h-10">
          <Search aria-hidden />
          Search
        </Button>
      </form>

      {upcoming.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Upcoming bookings</h2>
            <Link href={routes.clientBookings} className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          </div>
          <BookingList
            empty=""
            rows={upcoming.map((b) => ({
              id: b.id,
              href: `${routes.clientBookings}/${b.id}`,
              title: b.service.title,
              subtitle: b.provider.businessName ?? b.provider.user.name,
              status: b.status,
              startAt: b.startAt,
              endAt: b.endAt,
              total: b.totalAmount.toString(),
            }))}
          />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Browse by category</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`${routes.search}?category=${c.slug}`}
              className="rounded-xl border p-4 text-sm font-medium transition-colors hover:bg-muted/50"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
