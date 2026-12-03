"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { LocationPicker } from "@/components/map"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { clientProfileSchema, type ClientProfileValues } from "@/lib/validations/client"
import { saveClientProfile } from "@/server/actions/client"

export function ClientProfileForm({ defaultValues }: { defaultValues?: Partial<ClientProfileValues> }) {
  const router = useRouter()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ClientProfileValues>({
    resolver: zodResolver(clientProfileSchema),
    defaultValues: { phone: "", address: "", ...defaultValues },
  })

  const lat = watch("lat")
  const lng = watch("lng")
  const location = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null

  const onSubmit = handleSubmit(async (values) => {
    const result = await saveClientProfile(values)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success("Profile saved")
    router.refresh()
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.lat || !!errors.lng}>
          <FieldLabel>Your location</FieldLabel>
          <LocationPicker
            value={location}
            invalid={!!errors.lat || !!errors.lng}
            onChange={(v) => {
              setValue("lat", v.lat, { shouldValidate: true, shouldDirty: true })
              setValue("lng", v.lng, { shouldValidate: true, shouldDirty: true })
            }}
            onAddressPick={(a) => setValue("address", a, { shouldValidate: true })}
          />
          <FieldError errors={[errors.lat ?? errors.lng]} />
        </Field>

        <Field data-invalid={!!errors.address}>
          <FieldLabel htmlFor="address">Address</FieldLabel>
          <Input
            id="address"
            placeholder="Gaidakot-02, Nawalpur"
            autoComplete="street-address"
            aria-invalid={!!errors.address}
            {...register("address")}
          />
          <FieldError errors={[errors.address]} />
        </Field>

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

        <Button type="submit" disabled={isSubmitting} className="w-fit">
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          Save profile
        </Button>
      </FieldGroup>
    </form>
  )
}
