import { cn } from "@/lib/utils"

const tones = {
  green: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  blue: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  amber: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  red: "bg-red-500/10 text-red-700 dark:text-red-400",
  gray: "bg-muted text-muted-foreground",
} as const

const statusTone: Record<string, keyof typeof tones> = {
  VERIFIED: "green",
  ACTIVE: "green",
  PENDING: "amber",
  REJECTED: "red",
  INACTIVE: "gray",
  ACCEPTED: "blue",
  IN_PROGRESS: "blue",
  COMPLETED: "green",
  CANCELLED: "gray",
  EXPIRED: "gray",
  PAID: "green",
  UNPAID: "amber",
  FAILED: "red",
  BANNED: "red",
  REQUESTED: "amber",
  QUOTED: "blue",
  DECLINED: "gray",
  SCHEDULED: "blue",
  PICKED_UP: "blue",
  DELIVERED: "green",
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize",
        tones[statusTone[status] ?? "gray"]
      )}
    >
      {status.toLowerCase().replace("_", " ")}
    </span>
  )
}
