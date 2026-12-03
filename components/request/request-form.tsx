"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { routes } from "@/lib/routes"
import { customRequestSchema, type CustomRequestValues } from "@/lib/validations/request"
import { createCustomRequest } from "@/server/actions/request"

export function RequestForm({
  providerId,
  services,
  defaultServiceId,
  minDate,
  maxDate,
}: {
  providerId: string
  services: { id: string; title: string }[]
  defaultServiceId?: string
  minDate: string
  maxDate: string
}) {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CustomRequestValues>({
    resolver: zodResolver(customRequestSchema),
    defaultValues: {
      providerId,
      serviceId: defaultServiceId ?? (services.length === 1 ? services[0].id : ""),
      description: "",
      materials: "",
      preferredDate: "",
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    const result = await createCustomRequest(values)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success("Request sent. You'll see the quote here once the provider replies.")
    router.push(`${routes.clientRequests}/${result.id}`)
  })

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-2xl">
      <FieldGroup>
        <Field data-invalid={!!errors.serviceId}>
          <FieldLabel htmlFor="serviceId">Service</FieldLabel>
          <NativeSelect id="serviceId" className="h-9" aria-invalid={!!errors.serviceId} {...register("serviceId")}>
            <option value="">Choose a service</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </NativeSelect>
          <FieldError errors={[errors.serviceId]} />
        </Field>

        <Field data-invalid={!!errors.description}>
          <FieldLabel htmlFor="description">What do you need?</FieldLabel>
          <Textarea
            id="description"
            rows={5}
            placeholder="E.g. Wire a new 2-room extension: 6 sockets, 4 lights, one 15A line for a geyser."
            aria-invalid={!!errors.description}
            {...register("description")}
          />
          <FieldError errors={[errors.description]} />
        </Field>

        <Field data-invalid={!!errors.materials}>
          <FieldLabel htmlFor="materials">Materials and quantities (optional)</FieldLabel>
          <Textarea
            id="materials"
            rows={3}
            placeholder="E.g. 50 m 2.5 mm wire, 6 sockets. Say if you will supply any yourself."
            aria-invalid={!!errors.materials}
            {...register("materials")}
          />
          <FieldError errors={[errors.materials]} />
        </Field>

        <Field data-invalid={!!errors.preferredDate}>
          <FieldLabel htmlFor="preferredDate">Preferred date (optional)</FieldLabel>
          <Input
            id="preferredDate"
            type="date"
            min={minDate}
            max={maxDate}
            className="w-fit"
            aria-invalid={!!errors.preferredDate}
            {...register("preferredDate")}
          />
          <FieldDescription>You choose the exact time slot after accepting the quote.</FieldDescription>
          <FieldError errors={[errors.preferredDate]} />
        </Field>

        <Button type="submit" disabled={isSubmitting} className="w-fit">
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          Send request
        </Button>
      </FieldGroup>
    </form>
  )
}
