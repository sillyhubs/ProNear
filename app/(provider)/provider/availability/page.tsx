import { AvailabilityEditor } from "@/components/provider/availability-editor"
import { requireProviderProfile } from "@/lib/provider"
import prisma from "@/lib/prisma"

export default async function ProviderAvailabilityPage() {
  const { profile } = await requireProviderProfile()
  const slots = await prisma.availability.findMany({
    where: { providerId: profile.id },
    orderBy: { startTime: "asc" },
  })

  const days = Array.from({ length: 7 }, (_, dayOfWeek) => {
    const slot = slots.find((s) => s.dayOfWeek === dayOfWeek)
    return {
      dayOfWeek,
      enabled: !!slot,
      startTime: slot?.startTime ?? "09:00",
      endTime: slot?.endTime ?? "18:00",
    }
  })

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-2">
      <h1 className="text-2xl font-semibold">Availability</h1>
      <p className="mb-4 text-muted-foreground">
        Clients can only book time slots inside your working hours.
      </p>
      <AvailabilityEditor defaultValues={{ days }} />
    </main>
  )
}
