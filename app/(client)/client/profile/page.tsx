import { ClientProfileForm } from "@/components/client/client-profile-form"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"

export default async function ClientProfilePage() {
  const { user } = await requireRole("client")
  const profile = await prisma.clientProfile.findUnique({ where: { userId: user.id } })

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-2">
      <h1 className="text-2xl font-semibold">Profile</h1>
      <p className="mb-4 text-muted-foreground">
        Your saved location is used to find nearby providers. Providers only see it after they accept your booking.
      </p>
      <ClientProfileForm
        defaultValues={
          profile
            ? {
                phone: profile.phone ?? "",
                address: profile.address ?? "",
                lat: profile.lat ?? undefined,
                lng: profile.lng ?? undefined,
              }
            : undefined
        }
      />
    </main>
  )
}
