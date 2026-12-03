import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { QuoteForm } from "@/components/request/quote-form"
import { QuoteSummary, RequestSummary } from "@/components/request/request-summary"
import { Button } from "@/components/ui/button"
import prisma from "@/lib/prisma"
import { requireProviderProfile } from "@/lib/provider"
import { routes } from "@/lib/routes"

export default async function ProviderRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { profile } = await requireProviderProfile()
  const request = await prisma.customRequest.findFirst({
    where: { id, providerId: profile.id },
    include: { service: { select: { title: true } }, client: { select: { name: true } } },
  })
  if (!request) notFound()

  const open = request.status === "REQUESTED" || request.status === "QUOTED"

  return (
    <main className="flex flex-col gap-6">
      <Link
        href={routes.providerRequests}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All requests
      </Link>

      <header>
        <h1 className="text-2xl font-semibold">{request.service?.title ?? "Custom request"}</h1>
        <p className="text-muted-foreground">From {request.client.name}</p>
      </header>

      {request.status === "ACCEPTED" && request.bookingId && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>The client accepted your quote and picked a time. Confirm it on the booking.</p>
          <Button asChild size="sm" variant="outline">
            <Link href={`${routes.providerBookings}/${request.bookingId}`}>View booking</Link>
          </Button>
        </div>
      )}
      {request.status === "DECLINED" && (
        <p className="rounded-xl border bg-muted/40 p-4 text-sm">This request is closed.</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <RequestSummary request={request} />
        <div className="flex flex-col gap-4">
          {open ? (
            <section className="flex flex-col gap-4 rounded-xl border p-5">
              <div>
                <h2 className="font-semibold">{request.status === "QUOTED" ? "Your quote" : "Send a quote"}</h2>
                {request.status === "QUOTED" && (
                  <p className="text-sm text-muted-foreground">
                    Waiting for the client. You can update the quote until they accept.
                  </p>
                )}
              </div>
              <QuoteForm
                requestId={request.id}
                defaultValues={
                  request.quotedPrice
                    ? {
                        price: Number(request.quotedPrice.toString()),
                        hours: request.estimatedHours ?? 1,
                        note: request.quoteNote ?? "",
                      }
                    : undefined
                }
              />
            </section>
          ) : (
            <QuoteSummary quote={request} />
          )}
        </div>
      </div>
    </main>
  )
}
