"use server"

import { revalidatePath } from "next/cache"

import { fail, firstIssue, type ActionResult } from "@/lib/action-result"
import { requireRole } from "@/lib/auth/session"
import { toDbAmount } from "@/lib/billing"
import prisma from "@/lib/prisma"
import { nepalDateTimeToUtc, nepalToday } from "@/lib/scheduling"
import {
  customRequestSchema,
  quoteSchema,
  type CustomRequestValues,
  type QuoteValues,
} from "@/lib/validations/request"

function revalidateRequests() {
  revalidatePath("/client", "layout")
  revalidatePath("/provider", "layout")
}

export async function createCustomRequest(input: CustomRequestValues): Promise<ActionResult<{ id: string }>> {
  const { user } = await requireRole("client")
  const parsed = customRequestSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)
  const v = parsed.data

  if (v.preferredDate && v.preferredDate < nepalToday()) return fail("Preferred date can't be in the past")

  const service = await prisma.providerService.findFirst({
    where: {
      id: v.serviceId,
      providerId: v.providerId,
      isActive: true,
      provider: { verifyStatus: "VERIFIED", user: { OR: [{ banned: false }, { banned: null }] } },
    },
    select: { id: true },
  })
  if (!service) return fail("This provider is not taking requests for that service")

  const open = await prisma.customRequest.count({
    where: { clientId: user.id, providerId: v.providerId, status: { in: ["REQUESTED", "QUOTED"] } },
  })
  if (open >= 3) return fail("You already have 3 open requests with this provider. Wait for a reply first.")

  const request = await prisma.customRequest.create({
    data: {
      clientId: user.id,
      providerId: v.providerId,
      serviceId: v.serviceId,
      description: v.description,
      materials: v.materials || null,
      preferredAt: v.preferredDate ? nepalDateTimeToUtc(v.preferredDate, "00:00") : null,
    },
    select: { id: true },
  })
  revalidateRequests()
  return { ok: true, id: request.id }
}

export async function withdrawRequest(id: string): Promise<ActionResult> {
  const { user } = await requireRole("client")
  const { count } = await prisma.customRequest.updateMany({
    where: { id, clientId: user.id, status: { in: ["REQUESTED", "QUOTED"] } },
    data: { status: "DECLINED" },
  })
  if (count === 0) return fail("This request can no longer be changed")
  revalidateRequests()
  return { ok: true }
}

async function providerRequest(id: string) {
  const { user } = await requireRole("provider")
  return prisma.customRequest.findFirst({
    where: { id, provider: { userId: user.id } },
    select: { id: true, status: true },
  })
}

export async function sendQuote(id: string, input: QuoteValues): Promise<ActionResult> {
  const request = await providerRequest(id)
  if (!request) return fail("Request not found")
  if (request.status !== "REQUESTED" && request.status !== "QUOTED") {
    return fail("This request is closed")
  }
  const parsed = quoteSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)

  const { count } = await prisma.customRequest.updateMany({
    where: { id, status: { in: ["REQUESTED", "QUOTED"] } },
    data: {
      status: "QUOTED",
      quotedPrice: toDbAmount(parsed.data.price),
      estimatedHours: parsed.data.hours,
      quoteNote: parsed.data.note || null,
    },
  })
  if (count === 0) return fail("The request changed. Refresh and try again.")
  revalidateRequests()
  return { ok: true }
}

export async function declineRequest(id: string, reason: string): Promise<ActionResult> {
  const request = await providerRequest(id)
  if (!request) return fail("Request not found")

  const { count } = await prisma.customRequest.updateMany({
    where: { id, status: { in: ["REQUESTED", "QUOTED"] } },
    data: { status: "DECLINED", quoteNote: reason.trim().slice(0, 500) || null, quotedPrice: null },
  })
  if (count === 0) return fail("This request is already closed")
  revalidateRequests()
  return { ok: true }
}
