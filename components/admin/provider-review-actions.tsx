"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { ActionButton } from "@/components/action-button"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import {
  rejectProviderSchema,
  type RejectProviderValues,
} from "@/lib/validations/admin"
import { rejectProvider, verifyProvider } from "@/server/actions/admin"

export function ProviderReviewActions({
  providerId,
  status,
}: {
  providerId: string
  status: "PENDING" | "VERIFIED" | "REJECTED"
}) {
  const router = useRouter()
  const [rejecting, setRejecting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RejectProviderValues>({
    resolver: zodResolver(rejectProviderSchema),
    defaultValues: { reason: "" },
  })

  const onReject = handleSubmit(async (values) => {
    const result = await rejectProvider(providerId, values)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success("Provider rejected")
    reset()
    setRejecting(false)
    router.refresh()
  })

  if (rejecting) {
    return (
      <form onSubmit={onReject} noValidate className="flex flex-col gap-3">
        <Field data-invalid={!!errors.reason}>
          <FieldLabel htmlFor="reason">Reason (shown to the provider)</FieldLabel>
          <Textarea
            id="reason"
            placeholder="The document link does not open. Please share a public link."
            aria-invalid={!!errors.reason}
            autoFocus
            {...register("reason")}
          />
          <FieldError errors={[errors.reason]} />
        </Field>
        <div className="flex gap-2">
          <Button type="submit" variant="destructive" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            Reject provider
          </Button>
          <Button type="button" variant="ghost" onClick={() => setRejecting(false)}>
            Cancel
          </Button>
        </div>
      </form>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status !== "VERIFIED" && (
        <ActionButton
          action={verifyProvider.bind(null, providerId)}
          successMessage="Provider verified"
          variant="default"
          size="default"
        >
          Verify provider
        </ActionButton>
      )}
      {status !== "REJECTED" && (
        <Button variant="destructive" onClick={() => setRejecting(true)}>
          {status === "VERIFIED" ? "Revoke verification" : "Reject"}
        </Button>
      )}
    </div>
  )
}
