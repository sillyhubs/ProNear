import { CheckCircle2, Clock, Receipt } from "lucide-react"
import Link from "next/link"

import { PayButton, RecheckButton } from "@/components/payment/pay-button"
import { formatNepalDateTime, formatNpr } from "@/lib/format"
import { routes } from "@/lib/routes"

type Payment = {
  id: string
  status: "PENDING" | "PAID" | "FAILED"
  esewaRefId: string | null
  paidAt: Date | null
  createdAt: Date
}

export function PaymentPanel({
  bookingId,
  bookingStatus,
  total,
  payments,
  viewer,
}: {
  bookingId: string
  bookingStatus: string
  total: string
  payments: Payment[]
  viewer: "client" | "provider"
}) {
  const paid = payments.find((p) => p.status === "PAID")
  const latest = payments[0]

  if (paid) {
    return (
      <div className="flex flex-col gap-2 border-t pt-3 text-sm">
        <p className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="size-4" aria-hidden />
          Paid with eSewa
        </p>
        <p className="text-muted-foreground">
          {paid.paidAt && formatNepalDateTime(paid.paidAt)}
          {paid.esewaRefId && ` · Ref ${paid.esewaRefId}`}
        </p>
        <Link
          href={`${routes.receipts}/${paid.id}`}
          className="inline-flex w-fit items-center gap-1.5 font-medium text-primary hover:underline"
        >
          <Receipt className="size-4" aria-hidden />
          View receipt
        </Link>
      </div>
    )
  }

  if (bookingStatus !== "COMPLETED") {
    if (bookingStatus === "REJECTED" || bookingStatus === "CANCELLED") return null
    return (
      <p className="border-t pt-3 text-xs text-muted-foreground">
        {viewer === "client"
          ? "You pay with eSewa after the provider marks the job completed."
          : "The client pays with eSewa after you mark the job completed."}
      </p>
    )
  }

  if (viewer === "provider") {
    return (
      <p className="flex items-center gap-1.5 border-t pt-3 text-sm text-amber-700 dark:text-amber-400">
        <Clock className="size-4" aria-hidden />
        Waiting for the client to pay {formatNpr(total)}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3 border-t pt-3">
      {latest?.status === "PENDING" && (
        <div className="flex flex-col gap-2 rounded-lg bg-amber-500/10 p-3 text-sm">
          <p>A payment started {formatNepalDateTime(latest.createdAt)} has not been confirmed yet.</p>
          <RecheckButton paymentId={latest.id} />
        </div>
      )}
      {latest?.status === "FAILED" && (
        <p className="text-sm text-destructive">Your last payment attempt did not go through.</p>
      )}
      <PayButton bookingId={bookingId} label={`Pay ${formatNpr(total)} with eSewa`} />
    </div>
  )
}
