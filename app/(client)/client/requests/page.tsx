import { RequestList, type RequestRow } from "@/components/request/request-list"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"

export default async function ClientRequestsPage() {
  const { user } = await requireRole("client")
  const requests = await prisma.customRequest.findMany({
    where: { clientId: user.id },
    include: {
      service: { select: { title: true } },
      provider: { select: { businessName: true, user: { select: { name: true } } } },
    },
    orderBy: { updatedAt: "desc" },
  })

  const toRow = (r: (typeof requests)[number]): RequestRow => ({
    id: r.id,
    href: `${routes.clientRequests}/${r.id}`,
    title: r.service?.title ?? "Custom request",
    subtitle: r.provider.businessName ?? r.provider.user.name,
    description: r.description,
    status: r.status,
    quotedPrice: r.quotedPrice?.toString() ?? null,
    createdAt: r.createdAt,
  })

  const open = requests.filter((r) => r.status === "REQUESTED" || r.status === "QUOTED")
  const closed = requests.filter((r) => r.status === "ACCEPTED" || r.status === "DECLINED")

  return (
    <main className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Custom requests</h1>
        <p className="text-muted-foreground">
          Ask a provider for a price on a job that isn&apos;t a standard service. Start from any provider&apos;s page.
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Open</h2>
        <RequestList rows={open.map(toRow)} empty="No open requests." />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Closed</h2>
        <RequestList rows={closed.map(toRow)} empty="No closed requests yet." />
      </section>
    </main>
  )
}
