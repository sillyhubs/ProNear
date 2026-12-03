import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { RequestForm } from "@/components/request/request-form"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"
import { addDays, MAX_DAYS_AHEAD, nepalToday } from "@/lib/scheduling"

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string; service?: string }>
}) {
  await requireRole("client")
  const { provider: providerId, service } = await searchParams
  if (!providerId) notFound()

  const provider = await prisma.providerProfile.findFirst({
    where: { id: providerId, verifyStatus: "VERIFIED", user: { OR: [{ banned: false }, { banned: null }] } },
    select: {
      id: true,
      businessName: true,
      user: { select: { name: true } },
      services: {
        where: { isActive: true, category: { isActive: true } },
        select: { id: true, title: true },
        orderBy: { title: "asc" },
      },
    },
  })
  if (!provider) notFound()

  const name = provider.businessName ?? provider.user.name
  const today = nepalToday()

  return (
    <main className="flex flex-col gap-6">
      <Link
        href={`/providers/${provider.id}`}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to {name}
      </Link>

      <header>
        <h1 className="text-2xl font-semibold">Request a quote from {name}</h1>
        <p className="text-muted-foreground">
          Describe the job. {name} replies with a price and how long it takes, then you pick a time.
        </p>
      </header>

      {provider.services.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          This provider has no active services, so they can&apos;t take requests right now.
        </p>
      ) : (
        <RequestForm
          providerId={provider.id}
          services={provider.services}
          defaultServiceId={provider.services.some((s) => s.id === service) ? service : undefined}
          minDate={today}
          maxDate={addDays(today, MAX_DAYS_AHEAD)}
        />
      )}
    </main>
  )
}
