"use server"

import { revalidatePath } from "next/cache"

import { fail, firstIssue, type ActionResult } from "@/lib/action-result"
import { requireRole } from "@/lib/auth/session"
import { slugify } from "@/lib/format"
import prisma from "@/lib/prisma"
import { ROLES, routes } from "@/lib/routes"
import {
  categorySchema,
  rejectProviderSchema,
  type CategoryValues,
  type RejectProviderValues,
} from "@/lib/validations/admin"

function isUniqueError(e: unknown) {
  return (e as { code?: string } | null)?.code === "P2002"
}

export async function verifyProvider(id: string): Promise<ActionResult> {
  await requireRole("admin")
  const provider = await prisma.providerProfile.findUnique({
    where: { id },
    select: { userId: true },
  })
  if (!provider) return fail("Provider not found")

  await prisma.$transaction([
    prisma.providerProfile.update({
      where: { id },
      data: { verifyStatus: "VERIFIED", verifiedAt: new Date(), rejectionReason: null },
    }),
    prisma.notification.create({
      data: {
        userId: provider.userId,
        type: "PROVIDER_VERIFIED",
        title: "You're verified",
        body: "Your provider profile has been approved. Clients can now find and book your services.",
        link: routes.providerDashboard,
      },
    }),
  ])
  revalidatePath("/admin", "layout")
  return { ok: true }
}

export async function rejectProvider(
  id: string,
  input: RejectProviderValues
): Promise<ActionResult> {
  await requireRole("admin")
  const parsed = rejectProviderSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)

  const provider = await prisma.providerProfile.findUnique({
    where: { id },
    select: { userId: true },
  })
  if (!provider) return fail("Provider not found")

  await prisma.$transaction([
    prisma.providerProfile.update({
      where: { id },
      data: {
        verifyStatus: "REJECTED",
        verifiedAt: null,
        rejectionReason: parsed.data.reason,
      },
    }),
    prisma.notification.create({
      data: {
        userId: provider.userId,
        type: "PROVIDER_REJECTED",
        title: "Verification not approved",
        body: parsed.data.reason,
        link: routes.providerProfile,
      },
    }),
  ])
  revalidatePath("/admin", "layout")
  return { ok: true }
}

function categoryData(v: CategoryValues) {
  return {
    name: v.name,
    slug: slugify(v.name),
    description: v.description || null,
    icon: v.icon || null,
  }
}

export async function createCategory(input: CategoryValues): Promise<ActionResult> {
  await requireRole("admin")
  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)

  try {
    await prisma.serviceCategory.create({ data: categoryData(parsed.data) })
  } catch (e) {
    if (isUniqueError(e)) return fail("A category with this name already exists")
    throw e
  }
  revalidatePath("/admin", "layout")
  return { ok: true }
}

export async function updateCategory(
  id: string,
  input: CategoryValues
): Promise<ActionResult> {
  await requireRole("admin")
  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)

  try {
    await prisma.serviceCategory.update({
      where: { id },
      data: categoryData(parsed.data),
    })
  } catch (e) {
    if (isUniqueError(e)) return fail("A category with this name already exists")
    throw e
  }
  revalidatePath("/admin", "layout")
  return { ok: true }
}

export async function setCategoryActive(
  id: string,
  isActive: boolean
): Promise<ActionResult> {
  await requireRole("admin")
  await prisma.serviceCategory.update({ where: { id }, data: { isActive } })
  revalidatePath("/admin", "layout")
  return { ok: true }
}

async function otherUser(userId: string) {
  const { user } = await requireRole("admin")
  if (user.id === userId) return { error: fail("You can't change your own account here") }
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } })
  if (!target) return { error: fail("User not found") }
  return { target }
}

export async function banUser(userId: string, reason: string): Promise<ActionResult> {
  const check = await otherUser(userId)
  if ("error" in check) return check.error!

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { banned: true, banReason: reason.trim().slice(0, 300) || null, banExpires: null },
    }),
    prisma.session.deleteMany({ where: { userId } }),
  ])
  revalidatePath("/admin", "layout")
  revalidatePath("/search")
  return { ok: true }
}

export async function unbanUser(userId: string): Promise<ActionResult> {
  const check = await otherUser(userId)
  if ("error" in check) return check.error!

  await prisma.user.update({
    where: { id: userId },
    data: { banned: false, banReason: null, banExpires: null },
  })
  revalidatePath("/admin", "layout")
  revalidatePath("/search")
  return { ok: true }
}

export async function setUserRole(userId: string, role: string): Promise<ActionResult> {
  if (!(ROLES as readonly string[]).includes(role)) return fail("Invalid role")
  const check = await otherUser(userId)
  if ("error" in check) return check.error!

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { role } }),
    prisma.session.deleteMany({ where: { userId } }),
  ])
  revalidatePath("/admin", "layout")
  return { ok: true }
}
