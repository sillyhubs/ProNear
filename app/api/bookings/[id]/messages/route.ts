import { randomUUID } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"

import { auth } from "@/lib/auth"
import { attachmentUrl, getChatAccess, loadChat, type ChatPayload } from "@/lib/chat"
import prisma from "@/lib/prisma"
import { deleteFiles, saveFile } from "@/lib/storage"
import { extensionOf, fileError, MAX_BODY, MAX_FILES, mimeFor } from "@/lib/validations/message"

type Params = { params: Promise<{ id: string }> }

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

async function authorize(request: NextRequest, bookingId: string) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user) return { response: error("Please log in", 401) }
  const access = await getChatAccess(bookingId, session.user.id)
  if (!access) return { response: error("Booking not found", 404) }
  return { userId: session.user.id, ...access }
}

export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params
  const result = await authorize(request, id)
  if ("response" in result) return result.response

  const payload: ChatPayload = { messages: await loadChat(id, result.userId), canSend: result.canSend }
  return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } })
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params
  const result = await authorize(request, id)
  if ("response" in result) return result.response
  if (!result.canSend) return error("Chat is closed for this booking", 403)

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return error("Invalid request", 400)
  }

  const body = String(form.get("body") ?? "").trim()
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0)

  if (!body && files.length === 0) return error("Write a message or attach a file", 400)
  if (body.length > MAX_BODY) return error(`Keep messages under ${MAX_BODY} characters`, 400)
  if (files.length > MAX_FILES) return error(`Attach up to ${MAX_FILES} files at a time`, 400)
  for (const file of files) {
    const problem = fileError(file)
    if (problem) return error(problem, 400)
  }

  const saved: { id: string; fileKey: string; url: string; fileName: string; mimeType: string; size: number }[] = []
  try {
    for (const file of files) {
      const fileKey = await saveFile("attachments", extensionOf(file.name), Buffer.from(await file.arrayBuffer()))
      const attachmentId = randomUUID()
      saved.push({
        id: attachmentId,
        fileKey,
        url: attachmentUrl(attachmentId),
        fileName: file.name.slice(0, 200),
        mimeType: mimeFor(file.name)!,
        size: file.size,
      })
    }

    await prisma.message.create({
      data: {
        bookingId: id,
        senderId: result.userId,
        body: body || null,
        attachments: { create: saved },
      },
    })
  } catch (e) {
    await deleteFiles(saved.map((s) => s.fileKey))
    throw e
  }

  const payload: ChatPayload = { messages: await loadChat(id, result.userId), canSend: true }
  return NextResponse.json(payload, { status: 201 })
}
