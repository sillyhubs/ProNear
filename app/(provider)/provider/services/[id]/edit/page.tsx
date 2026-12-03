import { notFound } from "next/navigation"

import { ServiceForm } from "@/components/provider/service-form"
import { requireProviderProfile } from "@/lib/provider"
import prisma from "@/lib/prisma"

export default async function EditServicePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { profile } = await requireProviderProfile()

  const [service, categories] = await Promise.all([
    prisma.providerService.findFirst({ where: { id, providerId: profile.id } }),
    prisma.serviceCategory.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ])
  if (!service) notFound()

  return (
    <main className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold">Edit service</h1>
      <ServiceForm
        categories={categories}
        serviceId={service.id}
        defaultValues={{
          categoryId: service.categoryId,
          title: service.title,
          description: service.description ?? "",
          pricingModel: service.pricingModel,
          rate: Number(service.rate),
          minHours: service.minHours,
        }}
      />
    </main>
  )
}
