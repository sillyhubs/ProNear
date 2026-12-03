"use server"

import { revalidatePath } from "next/cache"

import { fail, firstIssue, type ActionResult } from "@/lib/action-result"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"
import {
  availabilitySchema,
  providerProfileSchema,
  serviceSchema,
  type AvailabilityValues,
  type ProviderProfileValues,
  type ServiceValues,
} from "@/lib/validations/provider"

async function currentProviderId() {
  const { user } = await requireRole("provider")
  const profile = await prisma.providerProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  })
  return profile?.id ?? null
}

export async function saveProviderProfile(
  input: ProviderProfileValues
): Promise<ActionResult> {
  const { user } = await requireRole("provider")
  const parsed = providerProfileSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)
  const v = parsed.data

  const data = {
    type: v.type,
    businessName: v.type === "COMPANY" ? v.businessName : null,
    bio: v.bio || null,
    phone: v.phone,
    address: v.address,
    lat: v.lat,
    lng: v.lng,
    serviceRadiusKm: v.serviceRadiusKm,
    documentUrl: v.documentUrl || null,
  }

  const existing = await prisma.providerProfile.findUnique({
    where: { userId: user.id },
    select: { verifyStatus: true },
  })

  if (!existing) {
    await prisma.providerProfile.create({ data: { userId: user.id, ...data } })
  } else {
    await prisma.providerProfile.update({
      where: { userId: user.id },
      data:
        existing.verifyStatus === "REJECTED"
          ? { ...data, verifyStatus: "PENDING", rejectionReason: null }
          : data,
    })
  }

  revalidatePath("/provider", "layout")
  revalidatePath("/admin/providers")
  return { ok: true }
}

async function validateService(input: ServiceValues) {
  const parsed = serviceSchema.safeParse(input)
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const category = await prisma.serviceCategory.findFirst({
    where: { id: parsed.data.categoryId, isActive: true },
    select: { id: true },
  })
  if (!category) return { error: fail("Choose a valid category") }
  const v = parsed.data
  return {
    data: {
      categoryId: v.categoryId,
      title: v.title,
      description: v.description || null,
      pricingModel: v.pricingModel,
      rate: v.rate,
      minHours: v.pricingModel === "HOURLY" ? v.minHours : 1,
    },
  }
}

export async function createService(input: ServiceValues): Promise<ActionResult> {
  const providerId = await currentProviderId()
  if (!providerId) return fail("Complete your provider profile first")
  const result = await validateService(input)
  if ("error" in result) return result.error!

  await prisma.providerService.create({ data: { providerId, ...result.data } })
  revalidatePath("/provider", "layout")
  return { ok: true }
}

export async function updateService(
  id: string,
  input: ServiceValues
): Promise<ActionResult> {
  const providerId = await currentProviderId()
  if (!providerId) return fail("Complete your provider profile first")
  const result = await validateService(input)
  if ("error" in result) return result.error!

  const { count } = await prisma.providerService.updateMany({
    where: { id, providerId },
    data: result.data,
  })
  if (count === 0) return fail("Service not found")
  revalidatePath("/provider", "layout")
  return { ok: true }
}

export async function setServiceActive(
  id: string,
  isActive: boolean
): Promise<ActionResult> {
  const providerId = await currentProviderId()
  if (!providerId) return fail("Complete your provider profile first")

  const { count } = await prisma.providerService.updateMany({
    where: { id, providerId },
    data: { isActive },
  })
  if (count === 0) return fail("Service not found")
  revalidatePath("/provider", "layout")
  return { ok: true }
}

export async function deleteService(id: string): Promise<ActionResult> {
  const providerId = await currentProviderId()
  if (!providerId) return fail("Complete your provider profile first")

  const service = await prisma.providerService.findFirst({
    where: { id, providerId },
    select: { _count: { select: { bookings: true } } },
  })
  if (!service) return fail("Service not found")
  if (service._count.bookings > 0) {
    return fail("This service has bookings. Deactivate it instead.")
  }

  await prisma.providerService.delete({ where: { id } })
  revalidatePath("/provider", "layout")
  return { ok: true }
}

export async function saveAvailability(
  input: AvailabilityValues
): Promise<ActionResult> {
  const providerId = await currentProviderId()
  if (!providerId) return fail("Complete your provider profile first")
  const parsed = availabilitySchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)

  const slots = parsed.data.days
    .filter((d) => d.enabled)
    .map(({ dayOfWeek, startTime, endTime }) => ({
      providerId,
      dayOfWeek,
      startTime,
      endTime,
    }))

  await prisma.$transaction([
    prisma.availability.deleteMany({ where: { providerId } }),
    prisma.availability.createMany({ data: slots }),
  ])
  revalidatePath("/provider", "layout")
  return { ok: true }
}
