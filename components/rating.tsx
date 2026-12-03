import { Star } from "lucide-react"

export function Rating({ avg, count }: { avg: number | null; count: number }) {
  if (avg === null || count === 0) {
    return <span className="text-sm text-muted-foreground">No reviews yet</span>
  }
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />
      <span className="font-medium tabular-nums">{avg.toFixed(1)}</span>
      <span className="text-muted-foreground">({count})</span>
    </span>
  )
}
