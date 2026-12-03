"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  pickupRequestSchema,
  pickupScheduleSchema,
  type PickupRequestValues,
  type PickupScheduleValues,
} from "@/lib/validations/request"
import { requestPickup, schedulePickup } from "@/server/actions/pickup"

export function PickupRequestForm({ bookingId, defaultDropoff }: { bookingId: string; defaultDropoff: string }) {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PickupRequestValues>({
    resolver: zodResolver(pickupRequestSchema),
    defaultValues: { pickupAddress: "", dropoffAddress: defaultDropoff },
  })

  const onSubmit = handleSubmit(async (values) => {
    const result = await requestPickup(bookingId, values)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success("Pickup requested")
    router.refresh()
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-4">
        <Field data-invalid={!!errors.pickupAddress}>
          <FieldLabel htmlFor="pickupAddress">Pick up from</FieldLabel>
          <Input id="pickupAddress" aria-invalid={!!errors.pickupAddress} {...register("pickupAddress")} />
          <FieldError errors={[errors.pickupAddress]} />
        </Field>
        <Field data-invalid={!!errors.dropoffAddress}>
          <FieldLabel htmlFor="dropoffAddress">Deliver to</FieldLabel>
          <Input id="dropoffAddress" aria-invalid={!!errors.dropoffAddress} {...register("dropoffAddress")} />
          <FieldError errors={[errors.dropoffAddress]} />
        </Field>
        <Button type="submit" size="sm" disabled={isSubmitting} className="w-fit">
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          Request pickup
        </Button>
      </FieldGroup>
    </form>
  )
}

export function PickupScheduleForm({
  bookingId,
  minDate,
  defaultValues,
}: {
  bookingId: string
  minDate: string
  defaultValues: Partial<PickupScheduleValues>
}) {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PickupScheduleValues>({
    resolver: zodResolver(pickupScheduleSchema),
    defaultValues: { fee: 0, ...defaultValues },
  })

  const onSubmit = handleSubmit(async (values) => {
    const result = await schedulePickup(bookingId, values)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success("Pickup scheduled. The fee is added to the bill.")
    router.refresh()
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field data-invalid={!!errors.date}>
            <FieldLabel htmlFor="pickupDate">Date</FieldLabel>
            <Input id="pickupDate" type="date" min={minDate} aria-invalid={!!errors.date} {...register("date")} />
            <FieldError errors={[errors.date]} />
          </Field>
          <Field data-invalid={!!errors.time}>
            <FieldLabel htmlFor="pickupTime">Time</FieldLabel>
            <Input id="pickupTime" type="time" step={900} aria-invalid={!!errors.time} {...register("time")} />
            <FieldError errors={[errors.time]} />
          </Field>
        </div>
        <Field data-invalid={!!errors.fee}>
          <FieldLabel htmlFor="pickupFee">Pickup fee (Rs)</FieldLabel>
          <Input
            id="pickupFee"
            type="number"
            inputMode="decimal"
            min={0}
            step="1"
            aria-invalid={!!errors.fee}
            {...register("fee", { valueAsNumber: true })}
          />
          <FieldError errors={[errors.fee]} />
        </Field>
        <Button type="submit" size="sm" disabled={isSubmitting} className="w-fit">
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {defaultValues.date ? "Update schedule" : "Schedule pickup"}
        </Button>
      </FieldGroup>
    </form>
  )
}
