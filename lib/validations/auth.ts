import { z } from "zod"

export const accountTypes = ["client", "provider"] as const
export type AccountType = (typeof accountTypes)[number]

export const signupSchema = z
  .object({
    accountType: z.enum(accountTypes),
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(120, "Name is too long"),
    email: z.string().trim().email("Enter a valid email"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

export type SignupFormValues = z.infer<typeof signupSchema>

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password is too long"),
})

export type LoginFormValues = z.infer<typeof loginSchema>
