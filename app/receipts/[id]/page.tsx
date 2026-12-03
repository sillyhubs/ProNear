import { ArrowLeft, CheckCircle2 } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { PrintButton } from "@/components/payment/print-button"
import { requireUser } from "@/lib/auth/session"
import { formatHours, formatNepalDateTime, formatNpr, formatTimeRange } from "@/lib/format"
import prisma from "@/lib/prisma"
import { normalizeRole, routes } from "@/lib/routes"

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { user } = await requireUser()
  const role = normalizeRole(user.role)

  const payment = await prisma.payment.findFirst({
    where: {
      id,
      status: "PAID",
      ...(role === "admin"
        ? {}
        : { booking: { OR: [{ clientId: user.id }, { provider: { userId: user.id } }] } }),
    },
    include: {
      booking: {
        include: {
          client: { select: { name: true, email: true } },
          service: { select: { title: true, category: { select: { name: true } } } },
          provider: {
            select: { businessName: true, phone: true, address: true, user: { select: { name: true } } },
          },
        },
      },
    },
  })
  if (!payment) notFound()

  const b = payment.booking
  const providerName = b.provider.businessName ?? b.provider.user.name
  const rate = Number(b.rate.toString())
  const hours = rate > 0 ? Number(b.serviceFee.toString()) / rate : 0
  const pickup = Number(b.pickupFee.toString())
  const backHref =
    role === "admin"
      ? routes.adminPayments
      : role === "provider"
        ? `${routes.providerBookings}/${b.id}`
        : `${routes.clientBookings}/${b.id}`

  const rows: [string, string][] = [
    ["Receipt no.", payment.id],
    ["Paid on", payment.paidAt ? formatNepalDateTime(payment.paidAt) : "—"],
    ["Payment method", "eSewa"],
    ["eSewa reference", payment.esewaRefId ?? "—"],
    ["Transaction ID", payment.transactionUuid],
  ]

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6 print:py-0">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden />
          Back
        </Link>
        <PrintButton />
      </div>

      <article className="flex flex-col gap-6 rounded-xl border p-6 sm:p-8 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xl font-bold">ProNear</p>
            <p className="text-sm text-muted-foreground">Payment receipt</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="size-4" aria-hidden />
            Paid
          </span>
        </header>

        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium break-all">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-4 border-t pt-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground">Billed to</p>
            <p className="font-medium">{b.client.name}</p>
            <p>{b.client.email}</p>
            <p>{b.address}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Service provider</p>
            <p className="font-medium">{providerName}</p>
            <p>{b.provider.phone}</p>
            <p>{b.provider.address}</p>
          </div>
        </div>

        <div className="border-t pt-4 text-sm">
          <p className="font-medium">
            {b.service.title} <span className="font-normal text-muted-foreground">· {b.service.category.name}</span>
          </p>
          <p className="text-muted-foreground">{formatTimeRange(b.startAt, b.endAt)}</p>
        </div>

        <table className="w-full text-sm">
          <thead className="border-b text-left text-muted-foreground">
            <tr>
              <th className="py-2 font-medium">Item</th>
              <th className="py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            <tr>
              <td className="py-2">
                {b.pricingModel === "HOURLY"
                  ? `${b.service.title} (${formatNpr(rate)}/hr × ${formatHours(hours)})`
                  : `${b.service.title} (fixed price)`}
              </td>
              <td className="py-2 text-right tabular-nums">{formatNpr(b.serviceFee.toString())}</td>
            </tr>
            {pickup > 0 && (
              <tr>
                <td className="py-2">Pickup / logistics</td>
                <td className="py-2 text-right tabular-nums">{formatNpr(pickup)}</td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="border-t text-base font-semibold">
              <td className="py-2">Total paid</td>
              <td className="py-2 text-right tabular-nums">{formatNpr(payment.amount.toString())}</td>
            </tr>
          </tfoot>
        </table>

        <p className="text-xs text-muted-foreground">
          Amounts in Nepalese rupees (NPR). Times in Nepal time. This receipt was generated by ProNear.
        </p>
      </article>
    </main>
  )
}
