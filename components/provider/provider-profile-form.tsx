"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Building2, Loader2, User } from "lucide-react"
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
import { Textarea } from "@/components/ui/textarea"
import { routes } from "@/lib/routes"
import { cn } from "@/lib/utils"
import {
  providerProfileSchema,
  type ProviderProfileValues,
} from "@/lib/validations/provider"
import { saveProviderProfile } from "@/server/actions/provider"

const typeOptions = [
  { value: "INDIVIDUAL", label: "Individual", Icon: User },
  { value: "COMPANY", label: "Company", Icon: Building2 },
] as const

export function ProviderProfileForm({
  defaultValues,
  submitLabel,
}: {
  defaultValues?: Partial<ProviderProfileValues>
  submitLabel: string
}) {
  const router = useRouter()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProviderProfileValues>({
    resolver: zodResolver(providerProfileSchema),
    defaultValues: {
      type: "INDIVIDUAL",
      businessName: "",
      bio: "",
      phone: "",
      address: "",
      serviceRadiusKm: 10,
      documentUrl: "",
      ...defaultValues,
    },
  })

  const type = watch("type")
  const lat = watch("lat")
  const lng = watch("lng")
  const location = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null

  const onSubmit = handleSubmit(async (values) => {
    const result = await saveProviderProfile(values)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success("Profile saved")
    router.push(routes.providerDashboard)
    router.refresh()
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel>I am a</FieldLabel>
          <div role="radiogroup" aria-label="Provider type" className="grid grid-cols-2 gap-3">
            {typeOptions.map(({ value, label, Icon }) => {
              const selected = type === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setValue("type", value, { shouldValidate: true })}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg border p-3 text-sm transition-colors",
                    selected
                      ? "border-primary bg-primary/5 font-medium"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </button>
              )
            })}
          </div>
        </Field>

        {type === "COMPANY" && (
          <Field data-invalid={!!errors.businessName}>
            <FieldLabel htmlFor="businessName">Business name</FieldLabel>
            <Input
              id="businessName"
              placeholder="Chitwan Home Services Pvt. Ltd."
              aria-invalid={!!errors.businessName}
              {...register("businessName")}
            />
            <FieldError errors={[errors.businessName]} />
          </Field>
        )}

        <Field data-invalid={!!errors.bio}>
          <FieldLabel htmlFor="bio">About your work</FieldLabel>
          <Textarea
            id="bio"
            placeholder="Experience, specialities, areas you cover…"
            aria-invalid={!!errors.bio}
            {...register("bio")}
          />
          <FieldError errors={[errors.bio]} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors.phone}>
            <FieldLabel htmlFor="phone">Phone</FieldLabel>
            <Input
              id="phone"
              type="tel"
              placeholder="98XXXXXXXX"
              autoComplete="tel"
              aria-invalid={!!errors.phone}
              {...register("phone")}
            />
            <FieldError errors={[errors.phone]} />
          </Field>

          <Field data-invalid={!!errors.serviceRadiusKm}>
            <FieldLabel htmlFor="serviceRadiusKm">Service radius (km)</FieldLabel>
            <Input
              id="serviceRadiusKm"
              type="number"
              min={1}
              max={100}
              aria-invalid={!!errors.serviceRadiusKm}
              {...register("serviceRadiusKm", { valueAsNumber: true })}
            />
            <FieldError errors={[errors.serviceRadiusKm]} />
          </Field>
        </div>

        <Field data-invalid={!!errors.address}>
          <FieldLabel htmlFor="address">Address</FieldLabel>
          <Input
            id="address"
            placeholder="Gaidakot-04, Nawalpur"
            autoComplete="street-address"
            aria-invalid={!!errors.address}
            {...register("address")}
          />
          <FieldError errors={[errors.address]} />
        </Field>

        <Field data-invalid={!!errors.lat || !!errors.lng}>
          <FieldLabel>Business location</FieldLabel>
          <LocationPicker
            value={location}
            invalid={!!errors.lat || !!errors.lng}
            onChange={(v) => {
              setValue("lat", v.lat, { shouldValidate: true, shouldDirty: true })
              setValue("lng", v.lng, { shouldValidate: true, shouldDirty: true })
            }}
            onAddressPick={(a) => setValue("address", a, { shouldValidate: true })}
          />
          <FieldDescription>Clients find providers near them based on this pin.</FieldDescription>
          <FieldError errors={[errors.lat ?? errors.lng]} />
        </Field>

        <Field data-invalid={!!errors.documentUrl}>
          <FieldLabel htmlFor="documentUrl">Verification document link</FieldLabel>
          <Input
            id="documentUrl"
            type="url"
            placeholder="https://drive.google.com/…"
            aria-invalid={!!errors.documentUrl}
            {...register("documentUrl")}
          />
          <FieldDescription>
            A shareable link to your citizenship, PAN or company registration. An admin reviews it before your services go live.
          </FieldDescription>
          <FieldError errors={[errors.documentUrl]} />
        </Field>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {submitLabel}
        </Button>
      </FieldGroup>
    </form>
  )
}
