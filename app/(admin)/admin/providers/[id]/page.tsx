import { ArrowLeft, ExternalLink } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ProviderReviewActions } from "@/components/admin/provider-review-actions"
import { StatusBadge } from "@/components/status-badge"
import { requireRole } from "@/lib/auth/session"
import { formatDate, formatNpr } from "@/lib/format"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"

export default async function AdminProviderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole("admin")
  const { id } = await params

  const provider = await prisma.providerProfile.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true, createdAt: true } },
      services: { include: { category: { select: { name: true } } }, orderBy: { title: "asc" } },
      availability: { orderBy: { dayOfWeek: "asc" } },
    },
  })
  if (!provider) notFound()

  const details: [string, React.ReactNode][] = [
    ["Owner", `${provider.user.name} (${provider.user.email})`],
    ["Type", <span key="type" className="capitalize">{provider.type.toLowerCase()}</span>],
    ["Phone", provider.phone],
    ["Address", provider.address],
    [
      "Location",
      <a
        key="map"
        href={`https://www.google.com/maps?q=${provider.lat},${provider.lng}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
      >
        {provider.lat.toFixed(5)}, {provider.lng.toFixed(5)}
        <ExternalLink className="size-3.5" aria-hidden />
      </a>,
    ],
    ["Service radius", `${provider.serviceRadiusKm} km`],
    ["Working days", `${provider.availability.length} / 7`],
    ["Joined", formatDate(provider.user.createdAt)],
  ]

  return (
    <main className="flex flex-col gap-6">
      <Link
        href={`${routes.adminProviders}?status=${provider.verifyStatus}`}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Providers
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{provider.businessName ?? provider.user.name}</h1>
        <StatusBadge status={provider.verifyStatus} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-xl border p-5">
          <h2 className="mb-4 font-semibold">Details</h2>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
            {details.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {provider.bio && <p className="mt-4 border-t pt-4 text-sm">{provider.bio}</p>}
        </section>

        <section className="flex flex-col gap-4 rounded-xl border p-5">
          <h2 className="font-semibold">Verification</h2>
          {provider.documentUrl ? (
            <a
              href={provider.documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Open verification document
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          ) : (
            <p className="text-sm text-muted-foreground">No document link submitted.</p>
          )}
          {provider.verifyStatus === "REJECTED" && provider.rejectionReason && (
            <p className="text-sm">
              <span className="text-muted-foreground">Rejected: </span>
              {provider.rejectionReason}
            </p>
          )}
          {provider.verifiedAt && (
            <p className="text-sm text-muted-foreground">Verified on {formatDate(provider.verifiedAt)}</p>
          )}
          <ProviderReviewActions providerId={provider.id} status={provider.verifyStatus} />
        </section>
      </div>

      <section className="rounded-xl border">
        <h2 className="border-b p-4 font-semibold">Services ({provider.services.length})</h2>
        {provider.services.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">No services added yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {provider.services.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-medium">{s.title}</p>
                  <p className="text-muted-foreground">{s.category.name}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums">
                    {formatNpr(s.rate.toString())}
                    {s.pricingModel === "HOURLY" && " /hr"}
                  </span>
                  <StatusBadge status={s.isActive ? "ACTIVE" : "INACTIVE"} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
