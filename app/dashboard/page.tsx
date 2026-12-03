import { redirect } from "next/navigation"

import { requireUser } from "@/lib/auth/session"
import { dashboardPathFor } from "@/lib/routes"

export default async function DashboardRedirect() {
  const session = await requireUser()
  redirect(dashboardPathFor(session.user.role))
}
