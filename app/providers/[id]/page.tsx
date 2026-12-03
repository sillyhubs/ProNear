import { ArrowLeft, BadgeCheck, Building2, Clock, MapPin, Phone } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { RouteMap } from "@/components/map"
import { Rating } from "@/components/rating"
import { Button } from "@/components/ui/button"
import { getSession } from "@/lib/auth/session"
import { DAY_NAMES, formatNpr } from "@/lib/format"
import { formatKm, haversineKm, nepalDayOfWeek } from "@/lib/geo"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"
import { getProviderRatings } from "@/lib/search"
import { getViewerLocation } from "@/lib/viewer-location"

export default async function ProviderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ lat?: string; lng?: string }>
}) {
  const { id } = await params
  const [provider, { location, source }, session] = await Promise.all([
    prisma.providerProfile.findFirst({
      where: {
        id,
        verifyStatus: "VERIFIED",
        user: { OR: [{ banned: false }, { banned: null }] },
      },
      include: {
        user: { select: { name: true } },
        services: {
          where: { isActive: true, category: { isActive: true } },
          include: { category: { select: { name: true } } },
          orderBy: [{ category: { name: "asc" } }, { rate: "asc" }],
        },
        availability: { orderBy: { dayOfWeek: "asc" } },
      },
    }),
    getViewerLocation(await searchParams),
    getSession(),
  ])
  if (!provider) notFound()

  const canBook = !session?.user || session.user.role === "client" || !session.user.role
  const rating = (await getProviderRatings([provider.id]))(provider.id)
  const name = provider.businessName ?? provider.user.name
  const distance = location ? haversineKm(location, provider) : null
  const today = nepalDayOfWeek()
  const backHref = source === "url" && location ? `/search?lat=${location.lat}&lng=${location.lng}` : "/search"

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <Link href={backHref} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        Back to search
      </Link>

      <header className="flex flex-col gap-2">
        <h1 className="flex flex-wrap items-center gap-2 text-3xl font-bold">
          {name}
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
            <BadgeCheck className="size-4" aria-hidden />
            Verified
          </span>
        </h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {provider.type === "COMPANY" && (
            <span className="inline-flex items-center gap-1">
              <Building2 className="size-4" aria-hidden />
              Company · {provider.user.name}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-4" aria-hidden />
            {provider.address}
            {distance !== null && ` · ${formatKm(distance)} away`}
          </span>
          <span className="inline-flex items-center gap-1">
            <Phone className="size-4" aria-hidden />
            {provider.phone}
          </span>
          <Rating avg={rating.avg} count={rating.count} />
        </div>
        {provider.bio && <p className="max-w-3xl">{provider.bio}</p>}
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Services</h2>
            {canBook && provider.services.length > 0 && (
              <Button asChild variant="outline" size="sm">
                <Link href={`${routes.clientRequests}/new?provider=${provider.id}`}>Request a custom quote</Link>
              </Button>
            )}
          </div>
          {provider.services.length === 0 ? (
            <p className="text-muted-foreground">No services available right now.</p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {provider.services.map((s) => (
                <li key={s.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium">{s.title}</p>
                    <p className="text-sm text-muted-foreground">{s.category.name}</p>
                    {s.description && <p className="mt-1 text-sm">{s.description}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">
                        {formatNpr(s.rate.toString())}
                        {s.pricingModel === "HOURLY" && <span className="font-normal text-muted-foreground">/hr</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {s.pricingModel === "HOURLY" ? `Minimum ${s.minHours} h` : "Fixed price"}
                      </p>
                    </div>
                    {canBook ? (
                      <Button asChild>
                        <Link href={`${routes.newBooking}?service=${s.id}`}>Book</Link>
                      </Button>
                    ) : (
                      <Button disabled title="Log in with a client account to book">
                        Book
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Location</h2>
            <RouteMap
              from={location}
              to={{ lat: provider.lat, lng: provider.lng }}
              toLabel={name}
              fromLabel={source === "profile" ? "Your saved address" : "You"}
            />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="flex items-center gap-1.5 text-lg font-semibold">
              <Clock className="size-5" aria-hidden />
              Working hours
            </h2>
            <ul className="divide-y rounded-xl border text-sm">
              {DAY_NAMES.map((day, i) => {
                const slot = provider.availability.find((a) => a.dayOfWeek === i)
                return (
                  <li key={day} className={i === today ? "flex justify-between p-3 font-medium" : "flex justify-between p-3"}>
                    <span>
                      {day}
                      {i === today && <span className="ml-1.5 text-xs text-primary">Today</span>}
                    </span>
                    <span className={slot ? "tabular-nums" : "text-muted-foreground"}>
                      {slot ? `${slot.startTime} – ${slot.endTime}` : "Closed"}
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        </aside>
      </div>
    </main>
  )
}
