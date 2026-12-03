"use server"

import { revalidatePath } from "next/cache"

import { fail, firstIssue, type ActionResult } from "@/lib/action-result"
import { requireRole, requireUser } from "@/lib/auth/session"
import { sumAmounts, toDbAmount } from "@/lib/billing"
import prisma from "@/lib/prisma"
import { nepalDateTimeToUtc } from "@/lib/scheduling"
import {
  pickupRequestSchema,
  pickupScheduleSchema,
  type PickupRequestValues,
  type PickupScheduleValues,
} from "@/lib/validations/request"

const FEE_EDITABLE = ["PENDING", "ACCEPTED", "IN_PROGRESS"] as const

function revalidatePickup(bookingId: string) {
  revalidatePath(`/client/bookings/${bookingId}`)
  revalidatePath(`/provider/bookings/${bookingId}`)
  revalidatePath("/client", "layout")
  revalidatePath("/provider", "layout")
}

export async function requestPickup(bookingId: string, input: PickupRequestValues): Promise<ActionResult> {
  const { user } = await requireRole("client")
  const parsed = pickupRequestSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)

  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, clientId: user.id },
    select: { status: true, startAt: true, pickup: { select: { status: true } } },
  })
  if (!booking) return fail("Booking not found")
  if ((booking.status !== "PENDING" && booking.status !== "ACCEPTED") || booking.startAt <= new Date()) {
    return fail("Pickup can only be added before the job starts")
  }
  if (booking.pickup && booking.pickup.status !== "CANCELLED") return fail("A pickup is already requested")

  const data = { ...parsed.data, status: "REQUESTED" as const, fee: 0, scheduledAt: null }
  await prisma.pickupRequest.upsert({
    where: { bookingId },
    create: { bookingId, ...data },
    update: data,
  })
  revalidatePickup(bookingId)
  return { ok: true }
}

async function providerBookingWithPickup(bookingId: string) {
  const { user } = await requireRole("provider")
  return prisma.booking.findFirst({
    where: { id: bookingId, provider: { userId: user.id } },
    select: { status: true, serviceFee: true, pickup: { select: { status: true } } },
  })
}

export async function schedulePickup(bookingId: string, input: PickupScheduleValues): Promise<ActionResult> {
  const booking = await providerBookingWithPickup(bookingId)
  if (!booking?.pickup) return fail("Pickup not found")
  if (!(FEE_EDITABLE as readonly string[]).includes(booking.status)) {
    return fail("The pickup can't be changed after the job is completed")
  }
  if (booking.pickup.status !== "REQUESTED" && booking.pickup.status !== "SCHEDULED") {
    return fail("This pickup can no longer be rescheduled")
  }
  const parsed = pickupScheduleSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)

  const scheduledAt = nepalDateTimeToUtc(parsed.data.date, parsed.data.time)
  if (scheduledAt <= new Date()) return fail("Pick a time in the future")

  await prisma.$transaction([
    prisma.pickupRequest.update({
      where: { bookingId },
      data: { status: "SCHEDULED", scheduledAt, fee: toDbAmount(parsed.data.fee) },
    }),
    prisma.booking.update({
      where: { id: bookingId },
      data: {
        pickupFee: toDbAmount(parsed.data.fee),
        totalAmount: toDbAmount(sumAmounts(booking.serviceFee, parsed.data.fee)),
      },
    }),
  ])
  revalidatePickup(bookingId)
  return { ok: true }
}

const NEXT_STATUS = { SCHEDULED: "PICKED_UP", PICKED_UP: "DELIVERED" } as const

export async function advancePickup(bookingId: string): Promise<ActionResult> {
  const booking = await providerBookingWithPickup(bookingId)
  if (!booking?.pickup) return fail("Pickup not found")
  if (booking.status === "REJECTED" || booking.status === "CANCELLED") return fail("This booking is closed")

  const current = booking.pickup.status
  if (current !== "SCHEDULED" && current !== "PICKED_UP") return fail("Schedule the pickup first")

  const { count } = await prisma.pickupRequest.updateMany({
    where: { bookingId, status: current },
    data: { status: NEXT_STATUS[current] },
  })
  if (count === 0) return fail("The pickup changed. Refresh and try again.")
  revalidatePickup(bookingId)
  return { ok: true }
}

export async function cancelPickup(bookingId: string): Promise<ActionResult> {
  const { user } = await requireUser()
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, OR: [{ clientId: user.id }, { provider: { userId: user.id } }] },
    select: { status: true, serviceFee: true, pickup: { select: { status: true } } },
  })
  if (!booking?.pickup) return fail("Pickup not found")
  if (booking.pickup.status !== "REQUESTED" && booking.pickup.status !== "SCHEDULED") {
    return fail("The pickup is already underway")
  }
  if (!(FEE_EDITABLE as readonly string[]).includes(booking.status)) {
    return fail("The pickup can't be changed after the job is completed")
  }

  await prisma.$transaction([
    prisma.pickupRequest.update({ where: { bookingId }, data: { status: "CANCELLED", fee: 0 } }),
    prisma.booking.update({
      where: { id: bookingId },
      data: { pickupFee: 0, totalAmount: toDbAmount(sumAmounts(booking.serviceFee)) },
    }),
  ])
  revalidatePickup(bookingId)
  return { ok: true }
}
