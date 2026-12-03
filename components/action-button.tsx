"use client"

import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import type { ActionResult } from "@/lib/action-result"

type ButtonProps = React.ComponentProps<typeof Button>

export function ActionButton({
  action,
  children,
  confirmMessage,
  successMessage,
  variant = "outline",
  size = "sm",
}: {
  action: () => Promise<ActionResult>
  children: React.ReactNode
  confirmMessage?: string
  successMessage?: string
  variant?: ButtonProps["variant"]
  size?: ButtonProps["size"]
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function run() {
    if (confirmMessage && !window.confirm(confirmMessage)) return
    startTransition(async () => {
      const result = await action()
      if (result.ok) {
        if (successMessage) toast.success(successMessage)
        router.refresh()
      } else {
        toast.error(result.error)
      }
    })
  }

  return (
    <Button variant={variant} size={size} disabled={pending} onClick={run}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  )
}
