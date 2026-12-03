import { SectionNav } from "@/components/section-nav"
import { requireRole } from "@/lib/auth/session"
import { routes } from "@/lib/routes"

const items = [
  { href: routes.clientDashboard, label: "Dashboard" },
  { href: routes.search, label: "Find services" },
  { href: routes.clientBookings, label: "Bookings" },
  { href: routes.clientRequests, label: "Requests" },
  { href: routes.clientPayments, label: "Payments" },
  { href: routes.clientProfile, label: "Profile" },
]

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireRole("client")

  return (
    <>
      <SectionNav items={items} />
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </>
  )
}
