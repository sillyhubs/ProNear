import Link from "next/link"

import { ActionButton } from "@/components/action-button"
import { CategoryForm } from "@/components/admin/category-form"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"
import { setCategoryActive } from "@/server/actions/admin"

export default async function AdminCategoriesPage() {
  await requireRole("admin")
  const categories = await prisma.serviceCategory.findMany({
    include: { _count: { select: { services: true } } },
    orderBy: { name: "asc" },
  })

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Service categories</h1>

      <section className="rounded-xl border p-5">
        <h2 className="mb-4 font-semibold">Add category</h2>
        <CategoryForm />
      </section>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">Description</th>
              <th className="px-4 py-2.5 text-right font-medium">Services</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{c.name}</p>
                  <p className="text-muted-foreground">{c.slug}</p>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{c.description}</td>
                <td className="px-4 py-3 text-right tabular-nums">{c._count.services}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.isActive ? "ACTIVE" : "INACTIVE"} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`${routes.adminCategories}/${c.id}/edit`}>Edit</Link>
                    </Button>
                    <ActionButton
                      action={setCategoryActive.bind(null, c.id, !c.isActive)}
                      confirmMessage={
                        c.isActive
                          ? `Hide "${c.name}"? Providers can no longer add services to it.`
                          : undefined
                      }
                      successMessage={c.isActive ? "Category hidden" : "Category activated"}
                    >
                      {c.isActive ? "Deactivate" : "Activate"}
                    </ActionButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}
