import { BadgeCheck, CalendarCheck, Clock, Tags, Users, Wallet, Wrench } from "lucide-react"
import Link from "next/link"

import { BookingList } from "@/components/booking/booking-list"
import { requireRole } from "@/lib/auth/session"
import { formatNpr } from "@/lib/format"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"
import { nepalDateTimeToUtc, nepalToday } from "@/lib/scheduling"

export default async function AdminDashboardPage() {
  const { user } = await requireRole("admin")
  const monthStart = nepalDateTimeToUtc(`${nepalToday().slice(0, 7)}-01`, "00:00")

  const [clients, providers, verified, pending, categories, activeBookings, totalBookings, revenue, monthRevenue, recent] =
    await Promise.all([
      prisma.user.count({ where: { role: "client" } }),
      prisma.user.count({ where: { role: "provider" } }),
      prisma.providerProfile.count({ where: { verifyStatus: "VERIFIED" } }),
      prisma.providerProfile.count({ where: { verifyStatus: "PENDING" } }),
      prisma.serviceCategory.count({ where: { isActive: true } }),
      prisma.booking.count({ where: { status: { in: ["PENDING", "ACCEPTED", "IN_PROGRESS"] } } }),
      prisma.booking.count(),
      prisma.payment.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
      prisma.payment.aggregate({ where: { status: "PAID", paidAt: { gte: monthStart } }, _sum: { amount: true } }),
      prisma.booking.findMany({
        include: {
          service: { select: { title: true } },
          client: { select: { name: true } },
          provider: { select: { businessName: true, user: { select: { name: true } } } },
          payments: { where: { status: "PAID" }, select: { id: true }, take: 1 },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ])

  const cards = [
    { label: "Pending verification", value: pending, Icon: Clock, href: `${routes.adminProviders}?status=PENDING`, highlight: pending > 0 },
    { label: "Verified providers", value: `${verified} / ${providers}`, Icon: BadgeCheck, href: `${routes.adminProviders}?status=VERIFIED` },
    { label: "Clients", value: clients, Icon: Users, href: `${routes.adminUsers}?role=client` },
    { label: "Active categories", value: categories, Icon: Tags, href: routes.adminCategories },
    { label: "Active bookings", value: activeBookings, Icon: Wrench, href: `${routes.adminBookings}?status=PENDING` },
    { label: "Total bookings", value: totalBookings, Icon: CalendarCheck, href: routes.adminBookings },
    { label: "Revenue this month", value: formatNpr(monthRevenue._sum.amount?.toString() ?? 0), Icon: Wallet, href: `${routes.adminPayments}?status=PAID` },
    { label: "Total revenue", value: formatNpr(revenue._sum.amount?.toString() ?? 0), Icon: Wallet, href: `${routes.adminPayments}?status=PAID` },
  ]

  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Admin dashboard</h1>
        <p className="text-muted-foreground">Welcome, {user.name}.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, Icon, href, highlight }) => (
          <Link
            key={label}
            href={href}
            className={
              highlight
                ? "rounded-xl border border-amber-500/40 bg-amber-500/5 p-5 transition-colors hover:bg-amber-500/10"
                : "rounded-xl border p-5 transition-colors hover:bg-muted/50"
            }
          >
            <Icon className="mb-3 size-5 text-primary" aria-hidden />
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-semibold tabular-nums">{value}</p>
          </Link>
        ))}
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Latest bookings</h2>
          <Link href={routes.adminBookings} className="text-sm font-medium text-primary hover:underline">
            View all
          </Link>
        </div>
        <BookingList
          empty="No bookings yet."
          rows={recent.map((b) => ({
            id: b.id,
            href: `${routes.adminBookings}/${b.id}`,
            title: b.service.title,
            subtitle: `${b.client.name} → ${b.provider.businessName ?? b.provider.user.name}`,
            status: b.status,
            startAt: b.startAt,
            endAt: b.endAt,
            total: b.totalAmount.toString(),
            paid: b.payments.length > 0,
          }))}
        />
      </section>
    </main>
  )
}
