import { ServiceForm } from "@/components/provider/service-form"
import { requireProviderProfile } from "@/lib/provider"
import prisma from "@/lib/prisma"

export default async function NewServicePage() {
  await requireProviderProfile()
  const categories = await prisma.serviceCategory.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  })

  return (
    <main className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold">Add service</h1>
      <ServiceForm categories={categories} />
    </main>
  )
}
