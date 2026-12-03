import { RequestList, type RequestRow } from "@/components/request/request-list"
import prisma from "@/lib/prisma"
import { requireProviderProfile } from "@/lib/provider"
import { routes } from "@/lib/routes"

export default async function ProviderRequestsPage() {
  const { profile } = await requireProviderProfile()
  const requests = await prisma.customRequest.findMany({
    where: { providerId: profile.id },
    include: { service: { select: { title: true } }, client: { select: { name: true } } },
    orderBy: { updatedAt: "desc" },
  })

  const toRow = (r: (typeof requests)[number]): RequestRow => ({
    id: r.id,
    href: `${routes.providerRequests}/${r.id}`,
    title: r.service?.title ?? "Custom request",
    subtitle: r.client.name,
    description: r.description,
    status: r.status,
    quotedPrice: r.quotedPrice?.toString() ?? null,
    createdAt: r.createdAt,
  })

  const needsQuote = requests.filter((r) => r.status === "REQUESTED")
  const quoted = requests.filter((r) => r.status === "QUOTED")
  const closed = requests.filter((r) => r.status === "ACCEPTED" || r.status === "DECLINED")

  return (
    <main className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Custom requests</h1>
        <p className="text-muted-foreground">Clients asking for a price on a custom job.</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">
          Needs a quote {needsQuote.length > 0 && <span className="text-muted-foreground">({needsQuote.length})</span>}
        </h2>
        <RequestList rows={needsQuote.map(toRow)} empty="No new requests." />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Quoted, waiting for client</h2>
        <RequestList rows={quoted.map(toRow)} empty="No quotes waiting." />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Closed</h2>
        <RequestList rows={closed.map(toRow)} empty="No closed requests yet." />
      </section>
    </main>
  )
}
