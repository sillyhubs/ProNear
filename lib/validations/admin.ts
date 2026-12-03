import { z } from "zod"

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(60),
  description: z.string().trim().max(200, "Must be 200 characters or less"),
  icon: z.string().trim().max(40, "Must be 40 characters or less"),
})

export type CategoryValues = z.infer<typeof categorySchema>

export const rejectProviderSchema = z.object({
  reason: z.string().trim().min(5, "Give a short reason").max(500),
})

export type RejectProviderValues = z.infer<typeof rejectProviderSchema>
