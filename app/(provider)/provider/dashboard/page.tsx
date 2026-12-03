import { CalendarClock, ClipboardList, MessageSquareQuote, Wrench } from "lucide-react"
import Link from "next/link"

import { VerificationBanner } from "@/components/provider/verification-banner"
import { requireProviderProfile } from "@/lib/provider"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"

export default async function ProviderDashboardPage() {
  const { user, profile } = await requireProviderProfile()

  const now = new Date()
  const [totalServices, activeServices, workingDays, newRequests, upcoming, openQuotes] = await Promise.all([
    prisma.providerService.count({ where: { providerId: profile.id } }),
    prisma.providerService.count({ where: { providerId: profile.id, isActive: true } }),
    prisma.availability.count({ where: { providerId: profile.id } }),
    prisma.booking.count({ where: { providerId: profile.id, status: "PENDING", startAt: { gt: now } } }),
    prisma.booking.count({
      where: { providerId: profile.id, status: { in: ["ACCEPTED", "IN_PROGRESS"] } },
    }),
    prisma.customRequest.count({ where: { providerId: profile.id, status: "REQUESTED" } }),
  ])

  const cards = [
    {
      href: routes.providerServices,
      Icon: Wrench,
      label: "Active services",
      value: `${activeServices} / ${totalServices}`,
      hint: totalServices === 0 ? "Add your first service" : "Manage services",
    },
    {
      href: routes.providerAvailability,
      Icon: CalendarClock,
      label: "Working days",
      value: `${workingDays} / 7`,
      hint: workingDays === 0 ? "Set your working hours" : "Edit hours",
    },
    {
      href: routes.providerBookings,
      Icon: ClipboardList,
      label: "New requests",
      value: String(newRequests),
      hint: `${upcoming} upcoming ${upcoming === 1 ? "job" : "jobs"}`,
    },
    {
      href: routes.providerRequests,
      Icon: MessageSquareQuote,
      label: "Quote requests",
      value: String(openQuotes),
      hint: openQuotes === 0 ? "No requests waiting" : "Waiting for your quote",
    },
  ]

  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Hello, {user.name}</h1>
        {profile.businessName && <p className="text-muted-foreground">{profile.businessName}</p>}
      </div>

      <VerificationBanner
        status={profile.verifyStatus}
        rejectionReason={profile.rejectionReason}
        hasDocument={!!profile.documentUrl}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ href, Icon, label, value, hint }) => (
          <Link key={label} href={href} className="rounded-xl border p-5 transition-colors hover:bg-muted/50">
            <Icon className="mb-3 size-5 text-primary" aria-hidden />
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-semibold tabular-nums">{value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
          </Link>
        ))}
      </div>
    </main>
  )
}
