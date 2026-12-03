import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ActionButton } from "@/components/action-button"
import { BookingForm } from "@/components/booking/booking-form"
import { QuoteSummary, RequestSummary } from "@/components/request/request-summary"
import { Button } from "@/components/ui/button"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"
import { routes } from "@/lib/routes"
import { addDays, MAX_DAYS_AHEAD, nepalToday } from "@/lib/scheduling"
import { withdrawRequest } from "@/server/actions/request"

export default async function ClientRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { user } = await requireRole("client")

  const [request, profile] = await Promise.all([
    prisma.customRequest.findFirst({
      where: { id, clientId: user.id },
      include: {
        service: { select: { id: true, title: true, isActive: true, pricingModel: true, rate: true, minHours: true } },
        provider: {
          select: {
            id: true,
            businessName: true,
            verifyStatus: true,
            user: { select: { name: true } },
            _count: { select: { availability: true } },
          },
        },
      },
    }),
    prisma.clientProfile.findUnique({ where: { userId: user.id }, select: { address: true, lat: true, lng: true } }),
  ])
  if (!request) notFound()

  const providerName = request.provider.businessName ?? request.provider.user.name
  const canBook =
    request.status === "QUOTED" &&
    request.service?.isActive &&
    request.provider.verifyStatus === "VERIFIED" &&
    request.provider._count.availability > 0 &&
    request.quotedPrice &&
    request.estimatedHours
  const today = nepalToday()

  return (
    <main className="flex flex-col gap-6">
      <Link
        href={routes.clientRequests}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All requests
      </Link>

      <header>
        <h1 className="text-2xl font-semibold">{request.service?.title ?? "Custom request"}</h1>
        <p className="text-muted-foreground">
          To{" "}
          <Link href={`/providers/${request.provider.id}`} className="hover:underline">
            {providerName}
          </Link>
        </p>
      </header>

      {request.status === "REQUESTED" && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          Waiting for {providerName} to send a quote.
        </p>
      )}
      {request.status === "DECLINED" && (
        <p className="rounded-xl border bg-muted/40 p-4 text-sm">
          This request is closed.
          {request.quoteNote && !request.quotedPrice && <> Reason from {providerName}: {request.quoteNote}</>}
        </p>
      )}
      {request.status === "ACCEPTED" && request.bookingId && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>You accepted this quote and booked a time.</p>
          <Button asChild size="sm" variant="outline">
            <Link href={`${routes.clientBookings}/${request.bookingId}`}>View booking</Link>
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <RequestSummary request={request} />
        <div className="flex flex-col gap-4">
          <QuoteSummary quote={request} />
          {(request.status === "REQUESTED" || request.status === "QUOTED") && (
            <ActionButton
              action={withdrawRequest.bind(null, request.id)}
              confirmMessage={request.status === "QUOTED" ? "Decline this quote?" : "Withdraw this request?"}
              successMessage={request.status === "QUOTED" ? "Quote declined" : "Request withdrawn"}
              size="default"
            >
              {request.status === "QUOTED" ? "Decline quote" : "Withdraw request"}
            </ActionButton>
          )}
        </div>
      </div>

      {request.status === "QUOTED" &&
        (canBook && request.service ? (
          <section className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-semibold">Accept and pick a time</h2>
              <p className="text-sm text-muted-foreground">
                Choose when {providerName} should come. They confirm the time like a normal booking.
              </p>
            </div>
            <BookingForm
              service={{
                id: request.service.id,
                pricingModel: request.service.pricingModel,
                rate: Number(request.service.rate.toString()),
                minHours: request.service.minHours,
              }}
              quote={{
                requestId: request.id,
                price: Number(request.quotedPrice!.toString()),
                hours: request.estimatedHours!,
              }}
              minDate={today}
              maxDate={addDays(today, MAX_DAYS_AHEAD)}
              defaultLocation={{
                address: profile?.address ?? "",
                lat: profile?.lat ?? undefined,
                lng: profile?.lng ?? undefined,
              }}
            />
          </section>
        ) : (
          <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
            This quote can&apos;t be booked right now. The provider may have paused the service or not set working
            hours.
          </p>
        ))}
    </main>
  )
}
