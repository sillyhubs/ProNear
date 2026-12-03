import { redirect } from "next/navigation"

import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"

export async function requireProviderProfile() {
  const { user } = await requireRole("provider")
  const profile = await prisma.providerProfile.findUnique({
    where: { userId: user.id },
  })
  if (!profile) redirect(routes.providerOnboarding)
  return { user, profile }
}
