import { z } from "zod"

import { isValidDate } from "@/lib/scheduling"
import { DURATION_OPTIONS } from "@/lib/validations/booking"

export const customRequestSchema = z.object({
  providerId: z.string().min(1),
  serviceId: z.string().min(1, "Choose the service this is about"),
  description: z
    .string()
    .trim()
    .min(10, "Describe the job in a bit more detail")
    .max(1000, "Keep it under 1000 characters"),
  materials: z.string().trim().max(500, "Keep it under 500 characters"),
  preferredDate: z.union([z.literal(""), z.string().refine(isValidDate, "Pick a valid date")]),
})

export type CustomRequestValues = z.infer<typeof customRequestSchema>

export const quoteSchema = z.object({
  price: z
    .number({ error: "Enter your price" })
    .positive("Price must be more than 0")
    .max(10_000_000, "Price is too high"),
  hours: z
    .number({ error: "Choose how long the job takes" })
    .refine((h) => DURATION_OPTIONS.includes(h), "Choose how long the job takes"),
  note: z.string().trim().max(500, "Keep the note under 500 characters"),
})

export type QuoteValues = z.infer<typeof quoteSchema>

export const pickupRequestSchema = z.object({
  pickupAddress: z.string().trim().min(3, "Enter the pickup address").max(200),
  dropoffAddress: z.string().trim().min(3, "Enter the drop-off address").max(200),
})

export type PickupRequestValues = z.infer<typeof pickupRequestSchema>

export const pickupScheduleSchema = z.object({
  date: z.string().refine(isValidDate, "Pick a date"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a time"),
  fee: z.number({ error: "Enter the pickup fee (0 if free)" }).min(0, "Fee can't be negative").max(100_000),
})

export type PickupScheduleValues = z.infer<typeof pickupScheduleSchema>
