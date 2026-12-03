import Link from "next/link"

import { StatusBadge } from "@/components/status-badge"
import { requireRole } from "@/lib/auth/session"
import { formatNepalDateTime, formatNpr } from "@/lib/format"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"

const banners: Record<string, string> = {
  invalid: "We could not match the response from eSewa to a payment. If money was deducted, open the booking and check its payment status.",
  failed: "The payment was cancelled or failed.",
}

export default async function ClientPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>
}) {
  const { user } = await requireRole("client")
  const banner = banners[(await searchParams).payment ?? ""]

  const payments = await prisma.payment.findMany({
    where: { booking: { clientId: user.id } },
    include: {
      booking: {
        select: {
          id: true,
          service: { select: { title: true } },
          provider: { select: { businessName: true, user: { select: { name: true } } } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  const totalPaid = payments
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + Number(p.amount.toString()), 0)

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold">Payments</h1>
        <p className="text-sm text-muted-foreground">
          Total paid: <span className="font-semibold text-foreground tabular-nums">{formatNpr(totalPaid)}</span>
        </p>
      </div>

      {banner && <p className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm">{banner}</p>}

      {payments.length === 0 ? (
        <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          No payments yet. You pay for a booking after the provider completes the job.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Service</th>
                <th className="px-4 py-2.5 font-medium">Date</th>
                <th className="px-4 py-2.5 font-medium">eSewa ref</th>
                <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <Link href={`${routes.clientBookings}/${p.booking.id}`} className="font-medium hover:underline">
                      {p.booking.service.title}
                    </Link>
                    <p className="text-muted-foreground">
                      {p.booking.provider.businessName ?? p.booking.provider.user.name}
                    </p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatNepalDateTime(p.paidAt ?? p.createdAt)}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.esewaRefId ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNpr(p.amount.toString())}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status === "PAID" && (
                      <Link href={`${routes.receipts}/${p.id}`} className="font-medium text-primary hover:underline">
                        Receipt
                      </Link>
                    )}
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
