"use server"

import { revalidatePath } from "next/cache"

import { fail, firstIssue, type ActionResult } from "@/lib/action-result"
import { requireRole } from "@/lib/auth/session"
import { calculateAmount, toDbAmount } from "@/lib/billing"
import { canClientCancel, canComplete, canRespond, canStart } from "@/lib/booking-rules"
import prisma from "@/lib/prisma"
import {
  BLOCKING_STATUSES,
  fitsAvailability,
  isWithinBookingWindow,
  nepalDateTimeToUtc,
  openSlots,
} from "@/lib/scheduling"
import { bookingSchema, slotQuerySchema, type BookingValues } from "@/lib/validations/booking"

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

const SLOT_TAKEN = "That time slot was just taken. Please pick another."

class QuoteChanged extends Error {}

function isWriteConflict(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2034"
}

async function bookableService(serviceId: string) {
  return prisma.providerService.findFirst({
    where: {
      id: serviceId,
      isActive: true,
      category: { isActive: true },
      provider: {
        verifyStatus: "VERIFIED",
        user: { OR: [{ banned: false }, { banned: null }] },
      },
    },
    include: { provider: { include: { availability: true } } },
  })
}

function findConflict(tx: Tx, providerId: string, startAt: Date, endAt: Date, excludeId?: string) {
  return tx.booking.findFirst({
    where: {
      providerId,
      status: { in: [...BLOCKING_STATUSES] },
      startAt: { lt: endAt },
      endAt: { gt: startAt },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  })
}

function revalidateBookings(id?: string) {
  revalidatePath("/client", "layout")
  revalidatePath("/provider", "layout")
  if (id) {
    revalidatePath(`/client/bookings/${id}`)
    revalidatePath(`/provider/bookings/${id}`)
  }
}

export async function getOpenSlots(input: {
  serviceId: string
  date: string
  hours: number
}): Promise<ActionResult<{ slots: string[] }>> {
  await requireRole("client")
  const parsed = slotQuerySchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)
  const { serviceId, date, hours } = parsed.data

  const service = await bookableService(serviceId)
  if (!service) return fail("This service is not available")

  const dayStart = nepalDateTimeToUtc(date, "00:00")
  const dayEnd = nepalDateTimeToUtc(date, "23:59")
  const busy = await prisma.booking.findMany({
    where: {
      providerId: service.providerId,
      status: { in: [...BLOCKING_STATUSES] },
      startAt: { lt: dayEnd },
      endAt: { gt: dayStart },
    },
    select: { startAt: true, endAt: true },
  })

  return {
    ok: true,
    slots: openSlots({
      availability: service.provider.availability,
      date,
      durationMinutes: hours * 60,
      busy,
    }),
  }
}

export async function createBooking(input: BookingValues): Promise<ActionResult<{ id: string }>> {
  const { user } = await requireRole("client")
  const parsed = bookingSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)
  const v = parsed.data

  const quote = v.requestId
    ? await prisma.customRequest.findFirst({
        where: { id: v.requestId, clientId: user.id, status: "QUOTED" },
        select: { id: true, providerId: true, serviceId: true, quotedPrice: true, estimatedHours: true },
      })
    : null
  if (v.requestId && (!quote?.serviceId || !quote.quotedPrice || !quote.estimatedHours)) {
    return fail("This quote is no longer available")
  }

  const service = await bookableService(quote?.serviceId ?? v.serviceId)
  if (!service) return fail("This service is not available")
  if (quote && service.providerId !== quote.providerId) return fail("This quote is no longer available")

  const durationMinutes = (quote?.estimatedHours ?? v.hours) * 60
  const startAt = nepalDateTimeToUtc(v.date, v.startTime)
  const endAt = new Date(startAt.getTime() + durationMinutes * 60_000)

  if (!isWithinBookingWindow(startAt)) {
    return fail("Pick a time at least 30 minutes from now and within the next 30 days")
  }
  if (!fitsAvailability(service.provider.availability, v.date, v.startTime, durationMinutes)) {
    return fail("The provider is not working at that time")
  }

  const pricingModel = quote ? ("FIXED" as const) : service.pricingModel
  const rate = quote?.quotedPrice ?? service.rate
  const amount = calculateAmount({ pricingModel, rate, minHours: service.minHours, durationMinutes })

  try {
    const booking = await prisma.$transaction(
      async (tx) => {
        if (await findConflict(tx, service.providerId, startAt, endAt)) return null
        const duplicate = await tx.booking.findFirst({
          where: {
            clientId: user.id,
            providerId: service.providerId,
            status: { in: ["PENDING", ...BLOCKING_STATUSES] },
            startAt: { lt: endAt },
            endAt: { gt: startAt },
          },
          select: { id: true },
        })
        if (duplicate) return "duplicate" as const

        const created = await tx.booking.create({
          data: {
            clientId: user.id,
            providerId: service.providerId,
            serviceId: service.id,
            startAt,
            endAt,
            address: v.address,
            lat: v.lat,
            lng: v.lng,
            notes: v.notes || null,
            pricingModel,
            rate,
            serviceFee: toDbAmount(amount.serviceFee),
            pickupFee: toDbAmount(amount.pickupFee),
            totalAmount: toDbAmount(amount.total),
            ...(v.needPickup
              ? { pickup: { create: { pickupAddress: v.pickupAddress, dropoffAddress: v.dropoffAddress } } }
              : {}),
          },
          select: { id: true },
        })

        if (quote) {
          const { count } = await tx.customRequest.updateMany({
            where: { id: quote.id, status: "QUOTED" },
            data: { status: "ACCEPTED", bookingId: created.id },
          })
          if (count === 0) throw new QuoteChanged()
        }
        return created
      },
      { isolationLevel: "Serializable" }
    )

    if (!booking) return fail(SLOT_TAKEN)
    if (booking === "duplicate") return fail("You already have a booking with this provider at that time")

    revalidateBookings()
    if (quote) {
      revalidatePath("/client/requests", "layout")
      revalidatePath("/provider/requests", "layout")
    }
    return { ok: true, id: booking.id }
  } catch (error) {
    if (error instanceof QuoteChanged) return fail("This quote is no longer available")
    if (isWriteConflict(error)) return fail(SLOT_TAKEN)
    throw error
  }
}

export async function cancelBooking(id: string): Promise<ActionResult> {
  const { user } = await requireRole("client")
  const booking = await prisma.booking.findFirst({
    where: { id, clientId: user.id },
    select: { status: true, startAt: true },
  })
  if (!booking) return fail("Booking not found")
  if (!canClientCancel(booking)) return fail("This booking can no longer be cancelled")

  const { count } = await prisma.booking.updateMany({
    where: { id, clientId: user.id, status: booking.status },
    data: { status: "CANCELLED", cancelledBy: "client" },
  })
  if (count === 0) return fail("The booking changed. Refresh and try again.")
  revalidateBookings(id)
  return { ok: true }
}

async function providerBooking(id: string) {
  const { user } = await requireRole("provider")
  return prisma.booking.findFirst({
    where: { id, provider: { userId: user.id } },
    select: { id: true, providerId: true, status: true, startAt: true, endAt: true },
  })
}

export async function acceptBooking(id: string): Promise<ActionResult> {
  const booking = await providerBooking(id)
  if (!booking) return fail("Booking not found")
  if (!canRespond(booking)) return fail("This booking can no longer be accepted")

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        if (await findConflict(tx, booking.providerId, booking.startAt, booking.endAt, id)) {
          return "conflict" as const
        }
        const { count } = await tx.booking.updateMany({
          where: { id, status: "PENDING" },
          data: { status: "ACCEPTED" },
        })
        return count === 0 ? ("changed" as const) : ("ok" as const)
      },
      { isolationLevel: "Serializable" }
    )

    if (result === "conflict") return fail("You already accepted another booking that overlaps this time")
    if (result === "changed") return fail("The booking changed. Refresh and try again.")
    revalidateBookings(id)
    return { ok: true }
  } catch (error) {
    if (isWriteConflict(error)) return fail("Another booking was updated at the same time. Try again.")
    throw error
  }
}

export async function rejectBooking(id: string, reason: string): Promise<ActionResult> {
  const booking = await providerBooking(id)
  if (!booking) return fail("Booking not found")
  if (booking.status !== "PENDING") return fail("Only pending bookings can be rejected")

  const { count } = await prisma.booking.updateMany({
    where: { id, status: "PENDING" },
    data: { status: "REJECTED", rejectionReason: reason.trim().slice(0, 300) || null },
  })
  if (count === 0) return fail("The booking changed. Refresh and try again.")
  revalidateBookings(id)
  return { ok: true }
}

export async function startBooking(id: string): Promise<ActionResult> {
  const booking = await providerBooking(id)
  if (!booking) return fail("Booking not found")
  if (!canStart(booking)) {
    return fail(
      booking.status === "ACCEPTED"
        ? "You can start the job up to 1 hour before the scheduled time"
        : "Only accepted bookings can be started"
    )
  }

  const { count } = await prisma.booking.updateMany({
    where: { id, status: "ACCEPTED", startedAt: null },
    data: { status: "IN_PROGRESS", startedAt: new Date() },
  })
  if (count === 0) return fail("This job has already been started")
  revalidateBookings(id)
  return { ok: true }
}

export async function completeBooking(id: string): Promise<ActionResult> {
  const booking = await providerBooking(id)
  if (!booking) return fail("Booking not found")
  if (!canComplete(booking)) return fail("Only jobs in progress can be completed")

  const { count } = await prisma.booking.updateMany({
    where: { id, status: "IN_PROGRESS", completedAt: null },
    data: { status: "COMPLETED", completedAt: new Date() },
  })
  if (count === 0) return fail("This job has already been completed")
  revalidateBookings(id)
  return { ok: true }
}
