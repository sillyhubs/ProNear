import Link from "next/link"

import { StatusBadge } from "@/components/status-badge"
import type { PaymentStatus } from "@/generated/prisma/client"
import { requireRole } from "@/lib/auth/session"
import { formatNepalDateTime, formatNpr } from "@/lib/format"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"
import { cn } from "@/lib/utils"

const tabs = ["ALL", "PAID", "PENDING", "FAILED"] as const
type Tab = (typeof tabs)[number]

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  await requireRole("admin")
  const { status } = await searchParams
  const tab: Tab = tabs.includes(status as Tab) ? (status as Tab) : "ALL"

  const [payments, paidSum] = await Promise.all([
    prisma.payment.findMany({
      where: tab === "ALL" ? {} : { status: tab as PaymentStatus },
      include: {
        booking: {
          select: {
            service: { select: { title: true } },
            client: { select: { name: true } },
            provider: { select: { businessName: true, user: { select: { name: true } } } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.payment.aggregate({ where: { status: "PAID" }, _sum: { amount: true }, _count: true }),
  ])

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold">Payments</h1>
        <p className="text-sm text-muted-foreground">
          {paidSum._count} paid ·{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {formatNpr(paidSum._sum.amount?.toString() ?? 0)}
          </span>{" "}
          collected
        </p>
      </div>

      <div className="flex gap-1 rounded-lg bg-muted p-1 text-sm sm:w-fit">
        {tabs.map((t) => (
          <Link
            key={t}
            href={`${routes.adminPayments}?status=${t}`}
            className={cn(
              "flex-1 rounded-md px-3 py-1.5 text-center capitalize",
              t === tab ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.toLowerCase()}
          </Link>
        ))}
      </div>

      {payments.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">No payments.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Service</th>
                <th className="px-4 py-2.5 font-medium">Client</th>
                <th className="px-4 py-2.5 font-medium">Provider</th>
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
                  <td className="px-4 py-3 font-medium">{p.booking.service.title}</td>
                  <td className="px-4 py-3">{p.booking.client.name}</td>
                  <td className="px-4 py-3">{p.booking.provider.businessName ?? p.booking.provider.user.name}</td>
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
