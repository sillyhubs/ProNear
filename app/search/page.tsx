import { ProvidersMap } from "@/components/map"
import { ProviderResultCard } from "@/components/search/provider-result-card"
import { SearchFilters } from "@/components/search/search-filters"
import prisma from "@/lib/prisma"
import { searchProviders } from "@/lib/search"
import { RADII, SORTS, type Sort } from "@/lib/search-options"
import { getViewerLocation } from "@/lib/viewer-location"

type Params = {
  q?: string
  category?: string
  radius?: string
  sort?: string
  lat?: string
  lng?: string
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams
  const q = params.q?.trim() ?? ""
  const category = params.category ?? ""
  const radius = RADII.includes(Number(params.radius) as (typeof RADII)[number])
    ? Number(params.radius)
    : 25
  const sort: Sort = SORTS.includes(params.sort as Sort) ? (params.sort as Sort) : "recommended"

  const [{ location, source }, categories] = await Promise.all([
    getViewerLocation(params),
    prisma.serviceCategory.findMany({
      where: { isActive: true },
      select: { slug: true, name: true },
      orderBy: { name: "asc" },
    }),
  ])

  const results = await searchProviders({
    q,
    category: category || undefined,
    location,
    radiusKm: radius,
    sort,
  })

  const locationQuery = source === "url" && location ? `?lat=${location.lat}&lng=${location.lng}` : ""
  const hrefFor = (id: string) => `/providers/${id}${locationQuery}`

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <div>
        <h1 className="text-2xl font-semibold">Find a service</h1>
        <p className="text-muted-foreground">Verified providers near you, with clear prices.</p>
      </div>

      <SearchFilters
        categories={categories}
        values={{ q, category, radius, sort }}
        location={location}
        locationSource={source}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <section className="order-2 flex flex-col gap-3 lg:order-1">
          <p className="text-sm text-muted-foreground">
            {results.length} provider{results.length === 1 ? "" : "s"} found
            {location ? ` within ${radius} km` : ""}
          </p>
          {results.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
              No providers match. Try another category, a wider distance, or a different search.
            </div>
          ) : (
            results.map((p) => <ProviderResultCard key={p.id} provider={p} href={hrefFor(p.id)} />)
          )}
        </section>

        <aside className="order-1 h-72 overflow-hidden rounded-xl border lg:sticky lg:top-20 lg:order-2 lg:h-[calc(100svh-7rem)]">
          <ProvidersMap
            userLocation={location}
            providers={results.map((p) => ({
              id: p.id,
              name: p.name,
              lat: p.lat,
              lng: p.lng,
              href: hrefFor(p.id),
              subtitle: p.services[0] ? `${p.services[0].category} · ${p.address}` : p.address,
            }))}
          />
        </aside>
      </div>
    </main>
  )
}
