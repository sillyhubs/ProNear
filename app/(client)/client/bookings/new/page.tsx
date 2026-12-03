import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { BookingForm } from "@/components/booking/booking-form"
import { requireRole } from "@/lib/auth/session"
import { formatNpr } from "@/lib/format"
import prisma from "@/lib/prisma"
import { addDays, MAX_DAYS_AHEAD, nepalToday } from "@/lib/scheduling"

export default async function NewBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>
}) {
  const { user } = await requireRole("client")
  const { service: serviceId } = await searchParams
  if (!serviceId) notFound()

  const [service, profile] = await Promise.all([
    prisma.providerService.findFirst({
      where: {
        id: serviceId,
        isActive: true,
        category: { isActive: true },
        provider: { verifyStatus: "VERIFIED", user: { OR: [{ banned: false }, { banned: null }] } },
      },
      include: {
        category: { select: { name: true } },
        provider: {
          select: {
            id: true,
            businessName: true,
            user: { select: { name: true } },
            _count: { select: { availability: true } },
          },
        },
      },
    }),
    prisma.clientProfile.findUnique({
      where: { userId: user.id },
      select: { address: true, lat: true, lng: true },
    }),
  ])
  if (!service) notFound()

  const providerName = service.provider.businessName ?? service.provider.user.name
  const today = nepalToday()

  return (
    <main className="flex flex-col gap-6">
      <Link
        href={`/providers/${service.provider.id}`}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to {providerName}
      </Link>

      <header>
        <h1 className="text-2xl font-semibold">Book {service.title}</h1>
        <p className="text-muted-foreground">
          {service.category.name} · {providerName} · {formatNpr(service.rate.toString())}
          {service.pricingModel === "HOURLY" ? "/hr" : " fixed"}
        </p>
      </header>

      {service.provider._count.availability === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          This provider has not set their working hours yet, so bookings are not open.
        </p>
      ) : (
        <BookingForm
          service={{
            id: service.id,
            pricingModel: service.pricingModel,
            rate: Number(service.rate.toString()),
            minHours: service.minHours,
          }}
          minDate={today}
          maxDate={addDays(today, MAX_DAYS_AHEAD)}
          defaultLocation={{
            address: profile?.address ?? "",
            lat: profile?.lat ?? undefined,
            lng: profile?.lng ?? undefined,
          }}
        />
      )}
    </main>
  )
}
