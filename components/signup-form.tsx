"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, User, Wrench } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { signUpWithEmail } from "@/lib/auth/email"
import { routes } from "@/lib/routes"
import { cn } from "@/lib/utils"
import {
  signupSchema,
  type AccountType,
  type SignupFormValues,
} from "@/lib/validations/auth"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export default function SignupForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const initialType: AccountType =
    useSearchParams().get("as") === "provider" ? "provider" : "client"

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      accountType: initialType,
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  })

  const accountType = watch("accountType")

  const onSubmit = handleSubmit(async (values) => {
    try {
      await signUpWithEmail(values)
      toast.success("Account created successfully")
      router.push(routes.dashboard)
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong")
    }
  })

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>Create an account</CardTitle>
          <CardDescription>Enter your details to get started.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} noValidate>
            <FieldGroup>
              <Field>
                <FieldLabel>I want to</FieldLabel>
                <div
                  role="radiogroup"
                  aria-label="Account type"
                  className="grid grid-cols-2 gap-3"
                >
                  {(
                    [
                      { value: "client", label: "Book services", Icon: User },
                      {
                        value: "provider",
                        label: "Offer services",
                        Icon: Wrench,
                      },
                    ] as const
                  ).map(({ value, label, Icon }) => {
                    const selected = accountType === value
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setValue("accountType", value)}
                        className={cn(
                          "flex flex-col items-center gap-1.5 rounded-lg border p-3 text-sm transition-colors",
                          selected
                            ? "border-primary bg-primary/5 font-medium"
                            : "text-muted-foreground hover:bg-muted"
                        )}
                      >
                        <Icon className="size-5" aria-hidden />
                        {label}
                        <span className="text-xs text-muted-foreground capitalize">
                          {value}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </Field>

              <Field data-invalid={!!errors.name}>
                <FieldLabel htmlFor="name">Name</FieldLabel>
                <Input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  autoComplete="name"
                  aria-invalid={!!errors.name}
                  {...register("name")}
                />
                <FieldError errors={[errors.name]} />
              </Field>

              <Field data-invalid={!!errors.email}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  {...register("email")}
                />
                <FieldError errors={[errors.email]} />
              </Field>

              <Field data-invalid={!!errors.password}>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  aria-invalid={!!errors.password}
                  {...register("password")}
                />
                <FieldError errors={[errors.password]} />
              </Field>

              <Field data-invalid={!!errors.confirmPassword}>
                <FieldLabel htmlFor="confirmPassword">
                  Confirm password
                </FieldLabel>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  aria-invalid={!!errors.confirmPassword}
                  {...register("confirmPassword")}
                />
                <FieldError errors={[errors.confirmPassword]} />
              </Field>

              <Field>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                      Creating account…
                    </>
                  ) : (
                    "Create account"
                  )}
                </Button>
                <FieldDescription className="text-center">
                  Already have an account?{" "}
                  <Link href={routes.login}>Log in</Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
