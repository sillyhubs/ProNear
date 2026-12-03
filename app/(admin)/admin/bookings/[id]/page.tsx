import { ArrowLeft, FileText } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { BookingHeader, BookingNotes, BookingPrice, BookingTimeline } from "@/components/booking/booking-details"
import { StatusBadge } from "@/components/status-badge"
import { requireRole } from "@/lib/auth/session"
import { attachmentUrl } from "@/lib/chat"
import { formatNepalDateTime, formatNpr } from "@/lib/format"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"
import { cn } from "@/lib/utils"

export default async function AdminBookingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin")
  const { id } = await params
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      service: { select: { title: true, category: { select: { name: true } } } },
      client: { select: { id: true, name: true, email: true } },
      provider: { select: { id: true, businessName: true, phone: true, user: { select: { name: true, email: true } } } },
      payments: { orderBy: { createdAt: "desc" } },
      pickup: true,
      customRequest: { select: { id: true, description: true } },
      messages: {
        include: { attachments: { select: { id: true, fileName: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  })
  if (!booking) notFound()

  const providerName = booking.provider.businessName ?? booking.provider.user.name
  const senderName = (senderId: string) => (senderId === booking.clientId ? booking.client.name : providerName)

  return (
    <main className="flex flex-col gap-6">
      <Link
        href={routes.adminBookings}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All bookings
      </Link>

      <BookingHeader booking={booking} title={`${booking.client.name} → ${providerName}`} />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          <section className="grid gap-4 rounded-xl border p-5 text-sm sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground">Client</p>
              <p className="font-medium">{booking.client.name}</p>
              <p>{booking.client.email}</p>
              <p className="mt-1">{booking.address}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Provider</p>
              <Link href={`${routes.adminProviders}/${booking.provider.id}`} className="font-medium hover:underline">
                {providerName}
              </Link>
              <p>{booking.provider.user.email}</p>
              <p>{booking.provider.phone}</p>
            </div>
          </section>

          {booking.customRequest && (
            <section className="flex flex-col gap-1 text-sm">
              <h2 className="font-semibold">From a custom request</h2>
              <p className="whitespace-pre-line text-muted-foreground">{booking.customRequest.description}</p>
            </section>
          )}

          {booking.pickup && (
            <section className="flex flex-col gap-1 text-sm">
              <h2 className="flex items-center gap-2 font-semibold">
                Pickup <StatusBadge status={booking.pickup.status} />
              </h2>
              <p>
                {booking.pickup.pickupAddress} → {booking.pickup.dropoffAddress}
              </p>
              <p className="text-muted-foreground">
                {booking.pickup.scheduledAt ? formatNepalDateTime(booking.pickup.scheduledAt) : "Not scheduled"} · Fee{" "}
                {formatNpr(booking.pickup.fee.toString())}
              </p>
            </section>
          )}

          <BookingNotes notes={booking.notes} />

          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Messages ({booking.messages.length})</h2>
            {booking.messages.length === 0 ? (
              <p className="text-sm text-muted-foreground">No messages.</p>
            ) : (
              <ul className="flex max-h-[32rem] flex-col gap-3 overflow-y-auto rounded-xl border p-4">
                {booking.messages.map((m) => (
                  <li
                    key={m.id}
                    className={cn("flex flex-col gap-1", m.senderId === booking.clientId ? "items-start" : "items-end")}
                  >
                    <div className="max-w-[80%] rounded-2xl bg-muted px-3 py-2 text-sm">
                      <p className="text-xs font-medium text-muted-foreground">{senderName(m.senderId)}</p>
                      {m.body && <p className="break-words whitespace-pre-wrap">{m.body}</p>}
                      {m.attachments.map((a) => (
                        <a
                          key={a.id}
                          href={attachmentUrl(a.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 flex items-center gap-1.5 text-primary hover:underline"
                        >
                          <FileText className="size-4" aria-hidden />
                          {a.fileName}
                        </a>
                      ))}
                    </div>
                    <span className="px-1 text-xs text-muted-foreground">{formatNepalDateTime(m.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <BookingPrice booking={booking}>
            {booking.payments.length > 0 && (
              <ul className="flex flex-col gap-2 border-t pt-3 text-sm">
                {booking.payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">{formatNepalDateTime(p.paidAt ?? p.createdAt)}</span>
                    {p.status === "PAID" ? (
                      <Link href={`${routes.receipts}/${p.id}`} className="hover:underline">
                        <StatusBadge status="PAID" />
                      </Link>
                    ) : (
                      <StatusBadge status={p.status} />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </BookingPrice>
          <BookingTimeline booking={booking} />
        </aside>
      </div>
    </main>
  )
}
