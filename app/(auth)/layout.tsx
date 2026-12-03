import { redirect } from "next/navigation"

import { getSession } from "@/lib/auth/session"
import { dashboardPathFor } from "@/lib/routes"

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (session?.user) redirect(dashboardPathFor(session.user.role))

  return <>{children}</>
}
