import { redirect } from "next/navigation"

import { ProviderProfileForm } from "@/components/provider/provider-profile-form"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"

export default async function ProviderOnboardingPage() {
  const { user } = await requireRole("provider")
  const profile = await prisma.providerProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  })
  if (profile) redirect(routes.providerDashboard)

  return (
    <main className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold">Welcome, {user.name}</h1>
      <p className="mb-6 text-muted-foreground">
        Tell clients about yourself. An admin verifies every provider before their services go live.
      </p>
      <ProviderProfileForm submitLabel="Create profile" />
    </main>
  )
}
