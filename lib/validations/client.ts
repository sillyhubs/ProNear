import { z } from "zod"

export const clientProfileSchema = z.object({
  phone: z.union([
    z.literal(""),
    z.string().trim().regex(/^[0-9+\-\s]{7,15}$/, "Enter a valid phone number"),
  ]),
  address: z.string().trim().min(3, "Address is required").max(200),
  lat: z.number({ error: "Pick your location on the map" }).min(26.3).max(30.5),
  lng: z.number({ error: "Pick your location on the map" }).min(80).max(88.3),
})

export type ClientProfileValues = z.infer<typeof clientProfileSchema>
