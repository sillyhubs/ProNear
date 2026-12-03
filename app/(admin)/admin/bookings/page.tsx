import Link from "next/link"

import { StatusBadge } from "@/components/status-badge"
import type { BookingStatus } from "@/generated/prisma/client"
import { requireRole } from "@/lib/auth/session"
import { displayStatus } from "@/lib/booking-rules"
import { formatNpr, formatTimeRange } from "@/lib/format"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"
import { cn } from "@/lib/utils"

const tabs = ["ALL", "PENDING", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "REJECTED", "CANCELLED"] as const
type Tab = (typeof tabs)[number]

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  await requireRole("admin")
  const { status } = await searchParams
  const tab: Tab = tabs.includes(status as Tab) ? (status as Tab) : "ALL"

  const bookings = await prisma.booking.findMany({
    where: tab === "ALL" ? {} : { status: tab as BookingStatus },
    include: {
      service: { select: { title: true } },
      client: { select: { name: true } },
      provider: { select: { businessName: true, user: { select: { name: true } } } },
      payments: { where: { status: "PAID" }, select: { id: true }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  })

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Bookings</h1>

      <div className="flex gap-1 overflow-x-auto rounded-lg bg-muted p-1 text-sm sm:w-fit">
        {tabs.map((t) => (
          <Link
            key={t}
            href={`${routes.adminBookings}?status=${t}`}
            className={cn(
              "rounded-md px-3 py-1.5 text-center whitespace-nowrap capitalize",
              t === tab ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.toLowerCase().replace("_", " ")}
          </Link>
        ))}
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">No bookings.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Service</th>
                <th className="px-4 py-2.5 font-medium">Client</th>
                <th className="px-4 py-2.5 font-medium">Provider</th>
                <th className="px-4 py-2.5 font-medium">Scheduled</th>
                <th className="px-4 py-2.5 text-right font-medium">Total</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <Link href={`${routes.adminBookings}/${b.id}`} className="font-medium hover:underline">
                      {b.service.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{b.client.name}</td>
                  <td className="px-4 py-3">{b.provider.businessName ?? b.provider.user.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatTimeRange(b.startAt, b.endAt)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNpr(b.totalAmount.toString())}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <StatusBadge status={displayStatus(b)} />
                      {b.status === "COMPLETED" && <StatusBadge status={b.payments.length ? "PAID" : "UNPAID"} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
