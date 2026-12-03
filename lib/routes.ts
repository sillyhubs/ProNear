export const routes = {
  home: "/",
  login: "/login",
  signup: "/signup",
  dashboard: "/dashboard",
  search: "/search",
  clientProfile: "/client/profile",
  adminDashboard: "/admin/dashboard",
  adminProviders: "/admin/providers",
  adminCategories: "/admin/categories",
  adminPayments: "/admin/payments",
  adminUsers: "/admin/users",
  adminBookings: "/admin/bookings",
  clientDashboard: "/client/dashboard",
  clientBookings: "/client/bookings",
  newBooking: "/client/bookings/new",
  clientPayments: "/client/payments",
  clientRequests: "/client/requests",
  receipts: "/receipts",
  providerDashboard: "/provider/dashboard",
  providerOnboarding: "/provider/onboarding",
  providerServices: "/provider/services",
  providerAvailability: "/provider/availability",
  providerProfile: "/provider/profile",
  providerBookings: "/provider/bookings",
  providerRequests: "/provider/requests",
} as const

export const ROLES = ["client", "provider", "admin"] as const
export type Role = (typeof ROLES)[number]

export function normalizeRole(role: string | null | undefined): Role {
  return ROLES.includes(role as Role) ? (role as Role) : "client"
}

export function dashboardPathFor(role: string | null | undefined): string {
  switch (normalizeRole(role)) {
    case "admin":
      return routes.adminDashboard
    case "provider":
      return routes.providerDashboard
    default:
      return routes.clientDashboard
  }
}

export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null
  return next
}
