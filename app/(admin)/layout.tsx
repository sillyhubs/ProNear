import { SectionNav } from "@/components/section-nav"
import { requireRole } from "@/lib/auth/session"
import { routes } from "@/lib/routes"

const items = [
  { href: routes.adminDashboard, label: "Dashboard" },
  { href: routes.adminUsers, label: "Users" },
  { href: routes.adminProviders, label: "Providers" },
  { href: routes.adminBookings, label: "Bookings" },
  { href: routes.adminCategories, label: "Categories" },
  { href: routes.adminPayments, label: "Payments" },
]

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireRole("admin")

  return (
    <>
      <SectionNav items={items} />
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </>
  )
}
