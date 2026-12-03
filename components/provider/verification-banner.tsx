import { CheckCircle2, Clock, XCircle } from "lucide-react"
import Link from "next/link"

import { routes } from "@/lib/routes"
import { cn } from "@/lib/utils"

export function VerificationBanner({
  status,
  rejectionReason,
  hasDocument,
}: {
  status: "PENDING" | "VERIFIED" | "REJECTED"
  rejectionReason: string | null
  hasDocument: boolean
}) {
  if (status === "VERIFIED") {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm">
        <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-hidden />
        Your profile is verified. Active services are visible to clients.
      </div>
    )
  }

  const rejected = status === "REJECTED"
  const Icon = rejected ? XCircle : Clock

  return (
    <div
      className={cn(
        "flex gap-3 rounded-xl border p-4 text-sm",
        rejected ? "border-red-500/30 bg-red-500/5" : "border-amber-500/30 bg-amber-500/5"
      )}
    >
      <Icon className={cn("size-5 shrink-0", rejected ? "text-red-600" : "text-amber-600")} aria-hidden />
      <div className="flex flex-col gap-1">
        <p className="font-medium">
          {rejected ? "Verification was not approved" : "Waiting for verification"}
        </p>
        {rejected && rejectionReason && <p>Reason: {rejectionReason}</p>}
        <p className="text-muted-foreground">
          {rejected
            ? "Update your profile and save it to send it for review again."
            : hasDocument
              ? "An admin will review your profile soon. You can set up services meanwhile; they go live once you're verified."
              : "Add a verification document link to your profile so an admin can review it."}
        </p>
        {(rejected || !hasDocument) && (
          <Link href={routes.providerProfile} className="font-medium text-primary underline-offset-4 hover:underline">
            Edit profile
          </Link>
        )}
      </div>
    </div>
  )
}
