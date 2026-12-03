"use server"

import { revalidatePath } from "next/cache"

import { firstIssue, type ActionResult } from "@/lib/action-result"
import { requireRole } from "@/lib/auth/session"
import prisma from "@/lib/prisma"
import { clientProfileSchema, type ClientProfileValues } from "@/lib/validations/client"

export async function saveClientProfile(input: ClientProfileValues): Promise<ActionResult> {
  const { user } = await requireRole("client")
  const parsed = clientProfileSchema.safeParse(input)
  if (!parsed.success) return firstIssue(parsed.error)

  const data = { ...parsed.data, phone: parsed.data.phone || null }
  await prisma.clientProfile.upsert({
    where: { userId: user.id },
    update: data,
    create: { userId: user.id, ...data },
  })
  revalidatePath("/", "layout")
  return { ok: true }
}
