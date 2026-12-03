import { ProviderProfileForm } from "@/components/provider/provider-profile-form"
import { VerificationBanner } from "@/components/provider/verification-banner"
import { requireProviderProfile } from "@/lib/provider"

export default async function ProviderProfilePage() {
  const { profile } = await requireProviderProfile()

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">Profile</h1>
      <VerificationBanner
        status={profile.verifyStatus}
        rejectionReason={profile.rejectionReason}
        hasDocument={!!profile.documentUrl}
      />
      <ProviderProfileForm
        submitLabel={profile.verifyStatus === "REJECTED" ? "Save and resubmit" : "Save changes"}
        defaultValues={{
          type: profile.type,
          businessName: profile.businessName ?? "",
          bio: profile.bio ?? "",
          phone: profile.phone,
          address: profile.address,
          lat: profile.lat,
          lng: profile.lng,
          serviceRadiusKm: profile.serviceRadiusKm,
          documentUrl: profile.documentUrl ?? "",
        }}
      />
    </main>
  )
}
