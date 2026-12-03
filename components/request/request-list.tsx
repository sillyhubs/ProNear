import { ChevronRight } from "lucide-react"
import Link from "next/link"

import { StatusBadge } from "@/components/status-badge"
import { formatNepalDate, formatNpr } from "@/lib/format"

export type RequestRow = {
  id: string
  href: string
  title: string
  subtitle: string
  description: string
  status: string
  quotedPrice: string | null
  createdAt: Date
}

export function RequestList({ rows, empty }: { rows: RequestRow[]; empty: string }) {
  if (rows.length === 0) {
    return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{empty}</p>
  }

  return (
    <ul className="divide-y rounded-xl border">
      {rows.map((r) => (
        <li key={r.id}>
          <Link href={r.href} className="group flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-medium group-hover:underline">{r.title}</p>
                <StatusBadge status={r.status} />
              </div>
              <p className="truncate text-sm text-muted-foreground">
                {r.subtitle} · {formatNepalDate(r.createdAt)}
              </p>
              <p className="line-clamp-1 text-sm">{r.description}</p>
            </div>
            {r.quotedPrice && <span className="shrink-0 font-semibold tabular-nums">{formatNpr(r.quotedPrice)}</span>}
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}
