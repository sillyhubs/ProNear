import { chatOpen } from "@/lib/booking-rules"
import prisma from "@/lib/prisma"

export type ChatAttachment = {
  id: string
  url: string
  fileName: string
  mimeType: string
  size: number
}

export type ChatMessage = {
  id: string
  body: string | null
  mine: boolean
  senderName: string
  createdAt: string
  readAt: string | null
  attachments: ChatAttachment[]
}

export type ChatPayload = { messages: ChatMessage[]; canSend: boolean }

export async function getChatAccess(bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { clientId: true, status: true, startAt: true, provider: { select: { userId: true } } },
  })
  if (!booking) return null
  if (booking.clientId !== userId && booking.provider.userId !== userId) return null
  return { canSend: chatOpen(booking) }
}

export function attachmentUrl(id: string) {
  return `/api/attachments/${id}`
}

export async function loadChat(bookingId: string, userId: string): Promise<ChatMessage[]> {
  await prisma.message.updateMany({
    where: { bookingId, senderId: { not: userId }, readAt: null },
    data: { readAt: new Date() },
  })

  const messages = await prisma.message.findMany({
    where: { bookingId },
    include: {
      sender: { select: { name: true } },
      attachments: { select: { id: true, fileName: true, mimeType: true, size: true } },
    },
    orderBy: { createdAt: "asc" },
  })

  return messages.map((m) => ({
    id: m.id,
    body: m.body,
    mine: m.senderId === userId,
    senderName: m.sender.name,
    createdAt: m.createdAt.toISOString(),
    readAt: m.readAt?.toISOString() ?? null,
    attachments: m.attachments.map((a) => ({ ...a, url: attachmentUrl(a.id) })),
  }))
}
