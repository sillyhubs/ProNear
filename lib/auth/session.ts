import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { auth } from "@/lib/auth"
import { dashboardPathFor, normalizeRole, routes, type Role } from "@/lib/routes"

export async function getSession() {
  return auth.api.getSession({ headers: await headers() })
}

export async function requireUser() {
  const session = await getSession()
  if (!session?.user) redirect(routes.login)
  return session
}

export async function requireRole(allowed: Role | Role[]) {
  const session = await requireUser()
  const role = normalizeRole(session.user.role)
  const list = Array.isArray(allowed) ? allowed : [allowed]
  if (!list.includes(role)) redirect(dashboardPathFor(role))
  return { ...session, role }
}
