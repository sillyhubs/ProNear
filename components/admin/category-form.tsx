"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { routes } from "@/lib/routes"
import { categorySchema, type CategoryValues } from "@/lib/validations/admin"
import { createCategory, updateCategory } from "@/server/actions/admin"

const empty: CategoryValues = { name: "", description: "", icon: "" }

export function CategoryForm({
  categoryId,
  defaultValues,
}: {
  categoryId?: string
  defaultValues?: CategoryValues
}) {
  const router = useRouter()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: defaultValues ?? empty,
  })

  const onSubmit = handleSubmit(async (values) => {
    const result = categoryId
      ? await updateCategory(categoryId, values)
      : await createCategory(values)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    if (categoryId) {
      toast.success("Category updated")
      router.push(routes.adminCategories)
    } else {
      toast.success("Category added")
      reset(empty)
    }
    router.refresh()
  })

  return (
    <form onSubmit={onSubmit} noValidate className="grid items-start gap-4 sm:grid-cols-[1fr_1.5fr_1fr_auto]">
      <Field data-invalid={!!errors.name}>
        <FieldLabel htmlFor="name">Name</FieldLabel>
        <Input id="name" placeholder="Plumbing" aria-invalid={!!errors.name} {...register("name")} />
        <FieldError errors={[errors.name]} />
      </Field>
      <Field data-invalid={!!errors.description}>
        <FieldLabel htmlFor="description">Description</FieldLabel>
        <Input
          id="description"
          placeholder="Pipes, taps, leaks…"
          aria-invalid={!!errors.description}
          {...register("description")}
        />
        <FieldError errors={[errors.description]} />
      </Field>
      <Field data-invalid={!!errors.icon}>
        <FieldLabel htmlFor="icon">Icon</FieldLabel>
        <Input id="icon" placeholder="Droplets" aria-invalid={!!errors.icon} {...register("icon")} />
        <FieldDescription>A lucide icon name</FieldDescription>
        <FieldError errors={[errors.icon]} />
      </Field>
      <Button type="submit" disabled={isSubmitting} className="sm:mt-6">
        {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
        {categoryId ? "Save" : "Add category"}
      </Button>
    </form>
  )
}
