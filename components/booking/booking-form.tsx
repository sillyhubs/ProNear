"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { LocationPicker } from "@/components/map"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { calculateAmount, type PricingModel } from "@/lib/billing"
import { formatHours, formatNpr } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  bookingSchema,
  DURATION_OPTIONS,
  type BookingValues,
} from "@/lib/validations/booking"
import { createBooking, getOpenSlots } from "@/server/actions/booking"

export function BookingForm({
  service,
  minDate,
  maxDate,
  defaultLocation,
  quote,
}: {
  service: {
    id: string
    pricingModel: PricingModel
    rate: number
    minHours: number
  }
  minDate: string
  maxDate: string
  defaultLocation: { address: string; lat?: number; lng?: number }
  quote?: { requestId: string; price: number; hours: number }
}) {
  const router = useRouter()
  const hourly = !quote && service.pricingModel === "HOURLY"

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      serviceId: service.id,
      requestId: quote?.requestId,
      date: minDate,
      startTime: "",
      hours: quote?.hours ?? (hourly ? Math.min(service.minHours, 8) : 1),
      notes: "",
      needPickup: false,
      pickupAddress: "",
      dropoffAddress: "",
      ...defaultLocation,
    },
  })

  const [date, hours, startTime, lat, lng, needPickup] = watch([
    "date",
    "hours",
    "startTime",
    "lat",
    "lng",
    "needPickup",
  ])
  const location =
    Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null

  const slots = useQuery({
    queryKey: ["open-slots", service.id, date, hours],
    queryFn: async () => {
      const result = await getOpenSlots({ serviceId: service.id, date, hours })
      if (!result.ok) throw new Error(result.error)
      return result.slots
    },
    enabled: !!date && !!hours,
  })

  const price = calculateAmount({
    pricingModel: quote ? "FIXED" : service.pricingModel,
    rate: quote?.price ?? service.rate,
    minHours: service.minHours,
    durationMinutes: (hours || 0) * 60,
  })

  const onSubmit = handleSubmit(async (values) => {
    const result = await createBooking(values)
    if (!result.ok) {
      toast.error(result.error)
      slots.refetch()
      return
    }
    toast.success("Booking request sent")
    router.push(`/client/bookings/${result.id}`)
  })

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-8 lg:grid-cols-[1fr_320px]"
    >
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors.date}>
            <FieldLabel htmlFor="date">Date</FieldLabel>
            <Input
              id="date"
              type="date"
              min={minDate}
              max={maxDate}
              aria-invalid={!!errors.date}
              {...register("date", {
                onChange: () => setValue("startTime", ""),
              })}
            />
            <FieldError errors={[errors.date]} />
          </Field>

          {quote ? (
            <Field>
              <FieldLabel>Duration</FieldLabel>
              <p className="flex h-9 items-center text-sm">
                {formatHours(quote.hours)}
              </p>
              <FieldDescription>
                Set by the provider in the quote.
              </FieldDescription>
            </Field>
          ) : (
            <Field data-invalid={!!errors.hours}>
              <FieldLabel htmlFor="hours">
                {hourly ? "Duration" : "Estimated duration"}
              </FieldLabel>
              <NativeSelect
                id="hours"
                className="h-9"
                {...register("hours", {
                  setValueAs: Number,
                  onChange: () => setValue("startTime", ""),
                })}
              >
                {DURATION_OPTIONS.map((h) => (
                  <option key={h} value={h}>
                    {formatHours(h)}
                  </option>
                ))}
              </NativeSelect>
              <FieldDescription>
                {hourly
                  ? `Billed per half hour, minimum ${formatHours(service.minHours)}.`
                  : "Fixed price. Duration only reserves the provider's time."}
              </FieldDescription>
            </Field>
          )}
        </div>

        <Field data-invalid={!!errors.startTime}>
          <FieldLabel>Start time</FieldLabel>
          {slots.isLoading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Checking availability…
            </p>
          ) : slots.isError ? (
            <p className="text-sm text-destructive">{slots.error.message}</p>
          ) : !slots.data?.length ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              No open slots on this day for that duration. Try another date or a
              shorter duration.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
              {slots.data.map((time) => (
                <button
                  key={time}
                  type="button"
                  aria-pressed={startTime === time}
                  onClick={() =>
                    setValue("startTime", time, { shouldValidate: true })
                  }
                  className={cn(
                    "rounded-lg border px-2 py-2 text-sm tabular-nums transition-colors",
                    startTime === time
                      ? "border-primary bg-primary text-primary-foreground"
                      : "hover:bg-muted/60"
                  )}
                >
                  {time}
                </button>
              ))}
            </div>
          )}
          <FieldDescription>Times are in Nepal time.</FieldDescription>
          <FieldError errors={[errors.startTime]} />
        </Field>

        <Field data-invalid={!!errors.lat || !!errors.lng}>
          <FieldLabel>Job location</FieldLabel>
          <LocationPicker
            value={location}
            invalid={!!errors.lat || !!errors.lng}
            onChange={(v) => {
              setValue("lat", v.lat, { shouldValidate: true })
              setValue("lng", v.lng, { shouldValidate: true })
            }}
            onAddressPick={(a) =>
              setValue("address", a, { shouldValidate: true })
            }
          />
          <FieldDescription>
            The provider sees the exact location only after accepting.
          </FieldDescription>
          <FieldError errors={[errors.lat ?? errors.lng]} />
        </Field>

        <Field data-invalid={!!errors.address}>
          <FieldLabel htmlFor="address">Address</FieldLabel>
          <Input
            id="address"
            autoComplete="street-address"
            aria-invalid={!!errors.address}
            {...register("address")}
          />
          <FieldError errors={[errors.address]} />
        </Field>

        <Field orientation="horizontal">
          <input
            id="needPickup"
            type="checkbox"
            className="size-4 accent-primary"
            {...register("needPickup")}
          />
          <FieldLabel htmlFor="needPickup" className="font-normal">
            I need pickup or delivery of items (equipment, device, materials)
          </FieldLabel>
        </Field>

        {needPickup && (
          <div className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
            <Field data-invalid={!!errors.pickupAddress}>
              <FieldLabel htmlFor="pickupAddress">Pick up from</FieldLabel>
              <Input
                id="pickupAddress"
                aria-invalid={!!errors.pickupAddress}
                {...register("pickupAddress")}
              />
              <FieldError errors={[errors.pickupAddress]} />
            </Field>
            <Field data-invalid={!!errors.dropoffAddress}>
              <FieldLabel htmlFor="dropoffAddress">Deliver to</FieldLabel>
              <Input
                id="dropoffAddress"
                aria-invalid={!!errors.dropoffAddress}
                {...register("dropoffAddress")}
              />
              <FieldError errors={[errors.dropoffAddress]} />
            </Field>
            <FieldDescription className="sm:col-span-2">
              The provider sets the pickup time and fee. The fee is added to
              your bill.
            </FieldDescription>
          </div>
        )}

        <Field data-invalid={!!errors.notes}>
          <FieldLabel htmlFor="notes">Notes for the provider</FieldLabel>
          <Textarea
            id="notes"
            placeholder="Describe the problem, landmarks, gate code…"
            aria-invalid={!!errors.notes}
            {...register("notes")}
          />
          <FieldError errors={[errors.notes]} />
        </Field>
      </FieldGroup>

      <aside className="flex h-fit flex-col gap-4 rounded-xl border p-5 lg:sticky lg:top-6">
        <h2 className="font-semibold">Price</h2>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">
              {quote
                ? "Quoted price"
                : hourly
                  ? `${formatNpr(service.rate)}/hr × ${formatHours(price.billableHours ?? 0)}`
                  : "Fixed price"}
            </dt>
            <dd className="tabular-nums">{formatNpr(price.serviceFee)}</dd>
          </div>
          {needPickup && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Pickup</dt>
              <dd className="text-muted-foreground">Set by provider</dd>
            </div>
          )}
          <div className="flex justify-between gap-4 border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatNpr(price.total)}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          You pay with eSewa after the job is completed. The provider confirms
          the booking first.
        </p>
        <Button type="submit" size="lg" disabled={isSubmitting || !startTime}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {quote ? "Accept quote and book" : "Request booking"}
        </Button>
      </aside>
    </form>
  )
}
