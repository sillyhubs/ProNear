"use client"

import { Loader2, RefreshCw, Wallet } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { recheckPayment, startEsewaPayment } from "@/server/actions/payment"

function submitToEsewa(action: string, fields: Record<string, string>) {
  const form = document.createElement("form")
  form.method = "POST"
  form.action = action
  form.style.display = "none"
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input")
    input.type = "hidden"
    input.name = name
    input.value = value
    form.appendChild(input)
  }
  document.body.appendChild(form)
  form.submit()
}

export function PayButton({ bookingId, label }: { bookingId: string; label: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function pay() {
    startTransition(async () => {
      const result = await startEsewaPayment(bookingId)
      if (!result.ok) {
        toast.error(result.error)
        router.refresh()
        return
      }
      toast.loading("Redirecting to eSewa…")
      submitToEsewa(result.action, result.fields)
    })
  }

  return (
    <Button size="lg" onClick={pay} disabled={pending} className="w-full bg-[#60bb46] text-white hover:bg-[#52a33b]">
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Wallet aria-hidden />}
      {label}
    </Button>
  )
}

const statusMessage: Record<string, string> = {
  PAID: "Payment confirmed",
  PENDING: "eSewa is still processing this payment. Try again in a few minutes.",
  FAILED: "This payment did not go through. You can pay again.",
}

export function RecheckButton({ paymentId }: { paymentId: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function recheck() {
    startTransition(async () => {
      const result = await recheckPayment(paymentId)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      const message = statusMessage[result.status] ?? result.status
      if (result.status === "PAID") toast.success(message)
      else toast.info(message)
      router.refresh()
    })
  }

  return (
    <Button variant="outline" size="sm" onClick={recheck} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
      Check payment status
    </Button>
  )
}
