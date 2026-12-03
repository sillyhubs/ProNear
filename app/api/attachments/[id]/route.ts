import { NextResponse, type NextRequest } from "next/server"

import { auth } from "@/lib/auth"
import prisma from "@/lib/prisma"
import { readStoredFile } from "@/lib/storage"
import { isImage } from "@/lib/validations/message"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user) return new NextResponse("Please log in", { status: 401 })

  const attachment = await prisma.attachment.findUnique({
    where: { id },
    select: {
      fileKey: true,
      fileName: true,
      mimeType: true,
      message: {
        select: { booking: { select: { clientId: true, provider: { select: { userId: true } } } } },
      },
    },
  })

  const booking = attachment?.message.booking
  const allowed =
    booking &&
    (booking.clientId === session.user.id ||
      booking.provider.userId === session.user.id ||
      session.user.role === "admin")
  if (!attachment?.fileKey || !allowed) return new NextResponse("Not found", { status: 404 })

  let data: Buffer
  try {
    data = await readStoredFile(attachment.fileKey)
  } catch {
    return new NextResponse("File missing", { status: 404 })
  }

  const inline = isImage(attachment.mimeType) || attachment.mimeType === "application/pdf"
  const download = request.nextUrl.searchParams.has("download")
  const disposition = inline && !download ? "inline" : "attachment"

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Length": String(data.length),
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(attachment.fileName)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  })
}
