"use client"

import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { rejectBooking } from "@/server/actions/booking"

export function RejectButton({ bookingId }: { bookingId: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function run() {
    const reason = window.prompt("Reject this booking? You can add a reason for the client (optional).")
    if (reason === null) return
    startTransition(async () => {
      const result = await rejectBooking(bookingId, reason)
      if (result.ok) {
        toast.success("Booking rejected")
        router.refresh()
      } else {
        toast.error(result.error)
      }
    })
  }

  return (
    <Button variant="outline" size="sm" disabled={pending} onClick={run}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      Reject
    </Button>
  )
}
