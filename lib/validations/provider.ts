import { z } from "zod"

const text = (max: number) => z.string().trim().max(max, `Must be ${max} characters or less`)
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid time")

export const providerProfileSchema = z
  .object({
    type: z.enum(["INDIVIDUAL", "COMPANY"]),
    businessName: text(120),
    bio: text(1000),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{7,15}$/, "Enter a valid phone number"),
    address: z.string().trim().min(3, "Address is required").max(200),
    lat: z
      .number({ error: "Latitude is required" })
      .min(26.3, "Location must be inside Nepal")
      .max(30.5, "Location must be inside Nepal"),
    lng: z
      .number({ error: "Longitude is required" })
      .min(80, "Location must be inside Nepal")
      .max(88.3, "Location must be inside Nepal"),
    serviceRadiusKm: z
      .number({ error: "Enter a radius" })
      .int("Use whole kilometres")
      .min(1, "At least 1 km")
      .max(100, "At most 100 km"),
    documentUrl: z.union([z.literal(""), z.url("Enter a valid link")]),
  })
  .refine((d) => d.type === "INDIVIDUAL" || d.businessName.length > 0, {
    message: "Business name is required for companies",
    path: ["businessName"],
  })

export type ProviderProfileValues = z.infer<typeof providerProfileSchema>

export const serviceSchema = z.object({
  categoryId: z.string().min(1, "Choose a category"),
  title: z.string().trim().min(3, "Title is too short").max(100),
  description: text(500),
  pricingModel: z.enum(["FIXED", "HOURLY"]),
  rate: z
    .number({ error: "Enter a rate" })
    .positive("Rate must be more than 0")
    .max(1_000_000, "Rate is too high"),
  minHours: z
    .number({ error: "Enter minimum hours" })
    .int("Use whole hours")
    .min(1, "At least 1 hour")
    .max(24, "At most 24 hours"),
})

export type ServiceValues = z.infer<typeof serviceSchema>

export const availabilitySchema = z
  .object({
    days: z
      .array(
        z.object({
          dayOfWeek: z.number().int().min(0).max(6),
          enabled: z.boolean(),
          startTime: time,
          endTime: time,
        })
      )
      .length(7),
  })
  .superRefine((value, ctx) => {
    value.days.forEach((day, i) => {
      if (day.enabled && day.startTime >= day.endTime) {
        ctx.addIssue({
          code: "custom",
          message: "End time must be after start time",
          path: ["days", i, "endTime"],
        })
      }
    })
  })

export type AvailabilityValues = z.infer<typeof availabilitySchema>
