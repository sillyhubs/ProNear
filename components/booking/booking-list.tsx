import { ChevronRight, MessageCircle } from "lucide-react"
import Link from "next/link"

import { StatusBadge } from "@/components/status-badge"
import { displayStatus } from "@/lib/booking-rules"
import { formatNpr, formatTimeRange } from "@/lib/format"

export type BookingRow = {
  id: string
  href: string
  title: string
  subtitle: string
  status: string
  startAt: Date
  endAt: Date
  total: string
  unread?: number
  paid?: boolean
  actions?: React.ReactNode
}

export function BookingList({ rows, empty }: { rows: BookingRow[]; empty: string }) {
  if (rows.length === 0) {
    return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{empty}</p>
  }

  return (
    <ul className="divide-y rounded-xl border">
      {rows.map((b) => (
        <li key={b.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <Link href={b.href} className="group flex min-w-0 flex-1 items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-medium group-hover:underline">{b.title}</p>
                <StatusBadge status={displayStatus(b)} />
                {b.status === "COMPLETED" && b.paid !== undefined && <StatusBadge status={b.paid ? "PAID" : "UNPAID"} />}
              </div>
              <p className="truncate text-sm text-muted-foreground">{b.subtitle}</p>
              <p className="text-sm tabular-nums">{formatTimeRange(b.startAt, b.endAt)}</p>
              {!!b.unread && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                  <MessageCircle className="size-3.5" aria-hidden />
                  {b.unread === 1 ? "1 new message" : `${b.unread} new messages`}
                </p>
              )}
            </div>
            <span className="shrink-0 font-semibold tabular-nums">{formatNpr(b.total)}</span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
          {b.actions && <div className="flex shrink-0 gap-2 sm:pl-2">{b.actions}</div>}
        </li>
      ))}
    </ul>
  )
}
