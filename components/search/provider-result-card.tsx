import { BadgeCheck, Building2, CalendarCheck, MapPin } from "lucide-react"
import Link from "next/link"

import { Rating } from "@/components/rating"
import { formatNpr } from "@/lib/format"
import { formatKm } from "@/lib/geo"
import type { SearchResult } from "@/lib/search"

export function ProviderResultCard({ provider, href }: { provider: SearchResult; href: string }) {
  const p = provider
  return (
    <Link href={href} className="flex flex-col gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <span className="truncate">{p.name}</span>
            <BadgeCheck className="size-4 shrink-0 text-emerald-600" aria-label="Verified" />
            {p.type === "COMPANY" && (
              <Building2 className="size-4 shrink-0 text-muted-foreground" aria-label="Company" />
            )}
          </h2>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{p.address}</span>
          </p>
        </div>
        {p.distanceKm !== null && (
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-sm font-medium tabular-nums">
            {formatKm(p.distanceKm)}
          </span>
        )}
      </div>

      <ul className="flex flex-col gap-1 text-sm">
        {p.services.map((s) => (
          <li key={s.id} className="flex justify-between gap-3">
            <span className="truncate">{s.title}</span>
            <span className="shrink-0 tabular-nums">
              {formatNpr(s.rate)}
              {s.pricingModel === "HOURLY" && <span className="text-muted-foreground">/hr</span>}
            </span>
          </li>
        ))}
        {p.serviceCount > p.services.length && (
          <li className="text-muted-foreground">+{p.serviceCount - p.services.length} more</li>
        )}
      </ul>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Rating avg={p.avgRating} count={p.reviewCount} />
        {p.worksToday && (
          <span className="inline-flex items-center gap-1 text-sm text-emerald-700 dark:text-emerald-400">
            <CalendarCheck className="size-4" aria-hidden />
            Available today
          </span>
        )}
        {p.outsideArea && (
          <span className="text-sm text-amber-700 dark:text-amber-400">Outside usual service area</span>
        )}
      </div>
    </Link>
  )
}
