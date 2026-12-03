import { z } from "zod"

import { isValidDate } from "@/lib/scheduling"

export const DURATION_OPTIONS = Array.from(
  { length: 16 },
  (_, i) => (i + 1) / 2
)

export const bookingSchema = z
  .object({
    serviceId: z.string().min(1),
    requestId: z.string().optional(),
    date: z.string().refine(isValidDate, "Pick a date"),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Pick a time slot"),
    hours: z
      .number({ error: "Choose a duration" })
      .min(0.5)
      .max(8)
      .refine((h) => Number.isInteger(h * 2), "Duration must be in half hours"),
    address: z.string().trim().min(3, "Address is required").max(200),
    lat: z
      .number({ error: "Pick the job location on the map" })
      .min(26.3)
      .max(30.5),
    lng: z
      .number({ error: "Pick the job location on the map" })
      .min(80)
      .max(88.3),
    notes: z.string().trim().max(500, "Keep notes under 500 characters"),
    needPickup: z.boolean(),
    pickupAddress: z.string().trim().max(200),
    dropoffAddress: z.string().trim().max(200),
  })
  .superRefine((v, ctx) => {
    if (!v.needPickup) return
    if (v.pickupAddress.length < 3) {
      ctx.addIssue({
        code: "custom",
        path: ["pickupAddress"],
        message: "Enter the pickup address",
      })
    }
    if (v.dropoffAddress.length < 3) {
      ctx.addIssue({
        code: "custom",
        path: ["dropoffAddress"],
        message: "Enter the drop-off address",
      })
    }
  })

export type BookingValues = z.infer<typeof bookingSchema>

export const slotQuerySchema = z.object({
  serviceId: z.string().min(1),
  date: z.string().refine(isValidDate),
  hours: z.number().min(0.5).max(8),
})
