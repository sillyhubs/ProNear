import { StatusBadge } from "@/components/status-badge"
import { formatHours, formatNepalDate, formatNepalDateTime, formatNpr } from "@/lib/format"

export function RequestSummary({
  request,
}: {
  request: {
    status: string
    description: string
    materials: string | null
    preferredAt: Date | null
    createdAt: Date
    service: { title: string } | null
  }
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Request</h2>
        <StatusBadge status={request.status} />
      </div>
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">Service</dt>
        <dd>{request.service?.title ?? "—"}</dd>
        <dt className="text-muted-foreground">Sent</dt>
        <dd>{formatNepalDateTime(request.createdAt)}</dd>
        <dt className="text-muted-foreground">Preferred date</dt>
        <dd>{request.preferredAt ? formatNepalDate(request.preferredAt) : "Flexible"}</dd>
        <dt className="text-muted-foreground">Details</dt>
        <dd className="whitespace-pre-line">{request.description}</dd>
        {request.materials && (
          <>
            <dt className="text-muted-foreground">Materials</dt>
            <dd className="whitespace-pre-line">{request.materials}</dd>
          </>
        )}
      </dl>
    </section>
  )
}

export function QuoteSummary({
  quote,
}: {
  quote: { quotedPrice: { toString(): string } | null; estimatedHours: number | null; quoteNote: string | null }
}) {
  if (!quote.quotedPrice) return null
  return (
    <section className="flex flex-col gap-3 rounded-xl border p-5">
      <h2 className="font-semibold">Quote</h2>
      <p className="text-3xl font-semibold tabular-nums">{formatNpr(quote.quotedPrice.toString())}</p>
      {quote.estimatedHours && (
        <p className="text-sm text-muted-foreground">About {formatHours(quote.estimatedHours)} of work</p>
      )}
      {quote.quoteNote && <p className="text-sm whitespace-pre-line">{quote.quoteNote}</p>}
    </section>
  )
}
