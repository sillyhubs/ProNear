"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { formatHours } from "@/lib/format"
import { DURATION_OPTIONS } from "@/lib/validations/booking"
import { quoteSchema, type QuoteValues } from "@/lib/validations/request"
import { declineRequest, sendQuote } from "@/server/actions/request"

export function QuoteForm({ requestId, defaultValues }: { requestId: string; defaultValues?: Partial<QuoteValues> }) {
  const router = useRouter()
  const [declining, startDecline] = useTransition()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<QuoteValues>({
    resolver: zodResolver(quoteSchema),
    defaultValues: { hours: 1, note: "", ...defaultValues },
  })

  const onSubmit = handleSubmit(async (values) => {
    const result = await sendQuote(requestId, values)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(defaultValues?.price ? "Quote updated" : "Quote sent")
    router.refresh()
  })

  function decline() {
    const reason = window.prompt("Decline this request? Add a reason for the client (optional).")
    if (reason === null) return
    startDecline(async () => {
      const result = await declineRequest(requestId, reason)
      if (result.ok) {
        toast.success("Request declined")
        router.refresh()
      } else {
        toast.error(result.error)
      }
    })
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors.price}>
            <FieldLabel htmlFor="price">Total price (Rs)</FieldLabel>
            <Input
              id="price"
              type="number"
              inputMode="decimal"
              min={1}
              step="0.01"
              aria-invalid={!!errors.price}
              {...register("price", { valueAsNumber: true })}
            />
            <FieldDescription>Include labour and any materials you supply.</FieldDescription>
            <FieldError errors={[errors.price]} />
          </Field>
          <Field data-invalid={!!errors.hours}>
            <FieldLabel htmlFor="hours">Time needed</FieldLabel>
            <NativeSelect id="hours" className="h-9" {...register("hours", { setValueAs: Number })}>
              {DURATION_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {formatHours(h)}
                </option>
              ))}
            </NativeSelect>
            <FieldDescription>The client books a slot of this length.</FieldDescription>
            <FieldError errors={[errors.hours]} />
          </Field>
        </div>
        <Field data-invalid={!!errors.note}>
          <FieldLabel htmlFor="note">Note to the client (optional)</FieldLabel>
          <Textarea
            id="note"
            rows={3}
            placeholder="What's included, what the client should prepare…"
            aria-invalid={!!errors.note}
            {...register("note")}
          />
          <FieldError errors={[errors.note]} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={isSubmitting || declining}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {defaultValues?.price ? "Update quote" : "Send quote"}
          </Button>
          <Button type="button" variant="outline" onClick={decline} disabled={isSubmitting || declining}>
            {declining && <Loader2 className="animate-spin" aria-hidden />}
            Decline request
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
