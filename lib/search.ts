import type { Prisma } from "@/generated/prisma/client"
import { haversineKm, nepalDayOfWeek, type LatLng } from "@/lib/geo"
import prisma from "@/lib/prisma"
import type { Sort } from "@/lib/search-options"

export type SearchParams = {
  q?: string
  category?: string
  location: LatLng | null
  radiusKm: number
  sort: Sort
}

export async function getProviderRatings(providerIds: string[]) {
  const reviews = await prisma.review.findMany({
    where: { booking: { providerId: { in: providerIds } } },
    select: { rating: true, booking: { select: { providerId: true } } },
  })
  const map = new Map<string, { sum: number; count: number }>()
  for (const r of reviews) {
    const cur = map.get(r.booking.providerId) ?? { sum: 0, count: 0 }
    cur.sum += r.rating
    cur.count += 1
    map.set(r.booking.providerId, cur)
  }
  return (id: string) => {
    const r = map.get(id)
    return r ? { avg: r.sum / r.count, count: r.count } : { avg: null, count: 0 }
  }
}

export async function searchProviders({ q, category, location, radiusKm, sort }: SearchParams) {
  const term = q?.trim()
  const serviceWhere: Prisma.ProviderServiceWhereInput = {
    isActive: true,
    category: { isActive: true, ...(category ? { slug: category } : {}) },
    ...(term
      ? {
          OR: [
            { title: { contains: term, mode: "insensitive" } },
            { description: { contains: term, mode: "insensitive" } },
            { category: { name: { contains: term, mode: "insensitive" } } },
          ],
        }
      : {}),
  }

  const providers = await prisma.providerProfile.findMany({
    where: {
      verifyStatus: "VERIFIED",
      user: { OR: [{ banned: false }, { banned: null }] },
      services: { some: serviceWhere },
    },
    include: {
      user: { select: { name: true } },
      services: {
        where: serviceWhere,
        include: { category: { select: { name: true } } },
        orderBy: { rate: "asc" },
      },
      availability: { select: { dayOfWeek: true } },
    },
  })

  const rating = await getProviderRatings(providers.map((p) => p.id))
  const today = nepalDayOfWeek()

  const rows = providers
    .map((p) => {
      const distanceKm = location ? haversineKm(location, p) : null
      const r = rating(p.id)
      return {
        id: p.id,
        name: p.businessName ?? p.user.name,
        type: p.type,
        address: p.address,
        lat: p.lat,
        lng: p.lng,
        distanceKm,
        outsideArea: distanceKm !== null && distanceKm > p.serviceRadiusKm,
        avgRating: r.avg,
        reviewCount: r.count,
        minPrice: Number(p.services[0]?.rate ?? 0),
        worksToday: p.availability.some((a) => a.dayOfWeek === today),
        serviceCount: p.services.length,
        services: p.services.slice(0, 3).map((s) => ({
          id: s.id,
          title: s.title,
          category: s.category.name,
          pricingModel: s.pricingModel,
          rate: Number(s.rate),
        })),
      }
    })
    .filter((p) => p.distanceKm === null || p.distanceKm <= radiusKm)

  const maxPrice = Math.max(1, ...rows.map((r) => r.minPrice))
  const scored = rows.map((r) => {
    const distanceScore = r.distanceKm === null ? 0.5 : 1 - r.distanceKm / radiusKm
    const ratingScore = (r.avgRating ?? 3) / 5
    const priceScore = 1 - r.minPrice / maxPrice
    const score =
      0.4 * distanceScore + 0.3 * ratingScore + 0.2 * priceScore + 0.1 * (r.worksToday ? 1 : 0)
    return { ...r, score }
  })

  const compare: Record<Sort, (a: (typeof scored)[number], b: (typeof scored)[number]) => number> = {
    recommended: (a, b) => b.score - a.score,
    distance: (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
    price: (a, b) => a.minPrice - b.minPrice,
    rating: (a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0) || b.reviewCount - a.reviewCount,
  }

  return scored.sort(compare[sort])
}

export type SearchResult = Awaited<ReturnType<typeof searchProviders>>[number]
