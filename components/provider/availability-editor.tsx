"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DAY_NAMES } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  availabilitySchema,
  type AvailabilityValues,
} from "@/lib/validations/provider"
import { saveAvailability } from "@/server/actions/provider"

export function AvailabilityEditor({ defaultValues }: { defaultValues: AvailabilityValues }) {
  const router = useRouter()

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, isDirty },
    reset,
  } = useForm<AvailabilityValues>({
    resolver: zodResolver(availabilitySchema),
    defaultValues,
  })

  const days = watch("days")

  const onSubmit = handleSubmit(async (values) => {
    const result = await saveAvailability(values)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success("Availability saved")
    reset(values)
    router.refresh()
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="divide-y rounded-xl border">
        {days.map((day, i) => {
          const error = errors.days?.[i]?.endTime?.message ?? errors.days?.[i]?.startTime?.message
          return (
            <div key={day.dayOfWeek} className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap">
              <label className="flex w-36 shrink-0 items-center gap-2 text-sm font-medium">
                <input type="checkbox" className="size-4 accent-primary" {...register(`days.${i}.enabled`)} />
                {DAY_NAMES[day.dayOfWeek]}
              </label>
              <div className={cn("flex items-center gap-2", !day.enabled && "opacity-40")}>
                <Input
                  type="time"
                  className="w-32"
                  disabled={!day.enabled}
                  aria-label={`${DAY_NAMES[day.dayOfWeek]} start time`}
                  aria-invalid={!!errors.days?.[i]?.startTime}
                  {...register(`days.${i}.startTime`)}
                />
                <span className="text-sm text-muted-foreground">to</span>
                <Input
                  type="time"
                  className="w-32"
                  disabled={!day.enabled}
                  aria-label={`${DAY_NAMES[day.dayOfWeek]} end time`}
                  aria-invalid={!!errors.days?.[i]?.endTime}
                  {...register(`days.${i}.endTime`)}
                />
              </div>
              {!day.enabled && <span className="text-sm text-muted-foreground">Closed</span>}
              {error && <span className="text-sm text-destructive">{error}</span>}
            </div>
          )
        })}
      </div>
      <div>
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          Save availability
        </Button>
      </div>
    </form>
  )
}
