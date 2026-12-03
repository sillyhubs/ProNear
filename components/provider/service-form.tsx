"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { routes } from "@/lib/routes"
import { serviceSchema, type ServiceValues } from "@/lib/validations/provider"
import { createService, updateService } from "@/server/actions/provider"

export function ServiceForm({
  categories,
  serviceId,
  defaultValues,
}: {
  categories: { id: string; name: string }[]
  serviceId?: string
  defaultValues?: ServiceValues
}) {
  const router = useRouter()

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ServiceValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: defaultValues ?? {
      categoryId: "",
      title: "",
      description: "",
      pricingModel: "FIXED",
      minHours: 1,
    },
  })

  const pricingModel = watch("pricingModel")

  const onSubmit = handleSubmit(async (values) => {
    const result = serviceId
      ? await updateService(serviceId, values)
      : await createService(values)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(serviceId ? "Service updated" : "Service added")
    router.push(routes.providerServices)
    router.refresh()
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.categoryId}>
          <FieldLabel htmlFor="categoryId">Category</FieldLabel>
          <NativeSelect id="categoryId" aria-invalid={!!errors.categoryId} {...register("categoryId")}>
            <option value="">Choose a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
          <FieldError errors={[errors.categoryId]} />
        </Field>

        <Field data-invalid={!!errors.title}>
          <FieldLabel htmlFor="title">Title</FieldLabel>
          <Input id="title" placeholder="Leak repair" aria-invalid={!!errors.title} {...register("title")} />
          <FieldError errors={[errors.title]} />
        </Field>

        <Field data-invalid={!!errors.description}>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <Textarea
            id="description"
            placeholder="What's included, what's not…"
            aria-invalid={!!errors.description}
            {...register("description")}
          />
          <FieldError errors={[errors.description]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="pricingModel">Pricing</FieldLabel>
          <NativeSelect id="pricingModel" {...register("pricingModel")}>
            <option value="FIXED">Fixed price per job</option>
            <option value="HOURLY">Hourly rate</option>
          </NativeSelect>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors.rate}>
            <FieldLabel htmlFor="rate">
              {pricingModel === "HOURLY" ? "Rate per hour (Rs)" : "Price (Rs)"}
            </FieldLabel>
            <Input
              id="rate"
              type="number"
              min={1}
              step="any"
              aria-invalid={!!errors.rate}
              {...register("rate", { valueAsNumber: true })}
            />
            <FieldError errors={[errors.rate]} />
          </Field>

          {pricingModel === "HOURLY" && (
            <Field data-invalid={!!errors.minHours}>
              <FieldLabel htmlFor="minHours">Minimum hours</FieldLabel>
              <Input
                id="minHours"
                type="number"
                min={1}
                max={24}
                aria-invalid={!!errors.minHours}
                {...register("minHours", { valueAsNumber: true })}
              />
              <FieldDescription>Bookings are billed for at least this long.</FieldDescription>
              <FieldError errors={[errors.minHours]} />
            </Field>
          )}
        </div>

        <div className="flex gap-2">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {serviceId ? "Save changes" : "Add service"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
