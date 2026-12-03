import { SectionNav } from "@/components/section-nav"
import { requireRole } from "@/lib/auth/session"
import { routes } from "@/lib/routes"

const items = [
  { href: routes.providerDashboard, label: "Dashboard" },
  { href: routes.providerBookings, label: "Bookings" },
  { href: routes.providerRequests, label: "Requests" },
  { href: routes.providerServices, label: "Services" },
  { href: routes.providerAvailability, label: "Availability" },
  { href: routes.providerProfile, label: "Profile" },
]

export default async function ProviderLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireRole("provider")

  return (
    <>
      <SectionNav items={items} />
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </>
  )
}
