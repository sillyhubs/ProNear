import { notFound } from "next/navigation"

import { CategoryForm } from "@/components/admin/category-form"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole("admin")
  const { id } = await params
  const category = await prisma.serviceCategory.findUnique({ where: { id } })
  if (!category) notFound()

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit category</h1>
      <section className="rounded-xl border p-5">
        <CategoryForm
          categoryId={category.id}
          defaultValues={{
            name: category.name,
            description: category.description ?? "",
            icon: category.icon ?? "",
          }}
        />
      </section>
    </main>
  )
}
