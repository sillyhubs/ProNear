import { getSession } from "@/lib/auth/session"
import { parseLatLng, type LatLng } from "@/lib/geo"
import prisma from "@/lib/prisma"

export async function getViewerLocation(params: {
  lat?: string
  lng?: string
}): Promise<{ location: LatLng | null; source: "url" | "profile" | null }> {
  const fromUrl = parseLatLng(params.lat, params.lng)
  if (fromUrl) return { location: fromUrl, source: "url" }

  const session = await getSession()
  if (!session?.user) return { location: null, source: null }

  const profile = await prisma.clientProfile.findUnique({
    where: { userId: session.user.id },
    select: { lat: true, lng: true },
  })
  if (profile?.lat != null && profile?.lng != null) {
    return { location: { lat: profile.lat, lng: profile.lng }, source: "profile" }
  }
  return { location: null, source: null }
}
