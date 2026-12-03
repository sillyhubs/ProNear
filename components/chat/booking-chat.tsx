"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Download, FileText, Loader2, Lock, Paperclip, Send, X } from "lucide-react"
import { Fragment, useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import type { ChatAttachment, ChatMessage, ChatPayload } from "@/lib/chat"
import { formatNepalDate, formatNepalTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  ACCEPT_ATTRIBUTE,
  fileError,
  formatBytes,
  isImage,
  MAX_BODY,
  MAX_FILES,
} from "@/lib/validations/message"

const POLL_MS = 4000

async function readJson(response: Response) {
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error ?? "Something went wrong")
  return data as ChatPayload
}

function AttachmentView({ file, mine }: { file: ChatAttachment; mine: boolean }) {
  if (isImage(file.mimeType)) {
    return (
      <a href={file.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg">
        <img src={file.url} alt={file.fileName} loading="lazy" className="max-h-60 w-full object-cover" />
      </a>
    )
  }
  return (
    <a
      href={`${file.url}?download`}
      className={cn(
        "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
        mine ? "border-primary-foreground/30 hover:bg-primary-foreground/10" : "bg-background hover:bg-muted"
      )}
    >
      <FileText className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{file.fileName}</span>
      <span className="shrink-0 text-xs opacity-70">{formatBytes(file.size)}</span>
      <Download className="size-4 shrink-0" aria-hidden />
    </a>
  )
}

function MessageBubble({ message, showSeen }: { message: ChatMessage; showSeen: boolean }) {
  const date = new Date(message.createdAt)
  return (
    <li className={cn("flex flex-col gap-1", message.mine ? "items-end" : "items-start")}>
      <div
        className={cn(
          "flex max-w-[85%] flex-col gap-2 rounded-2xl px-3 py-2 sm:max-w-[70%]",
          message.mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted"
        )}
      >
        {!message.mine && <span className="text-xs font-medium opacity-70">{message.senderName}</span>}
        {message.attachments.map((a) => (
          <AttachmentView key={a.id} file={a} mine={message.mine} />
        ))}
        {message.body && <p className="text-sm break-words whitespace-pre-wrap">{message.body}</p>}
      </div>
      <span className="px-1 text-xs text-muted-foreground tabular-nums">
        {formatNepalTime(date)}
        {showSeen && " · Seen"}
      </span>
    </li>
  )
}

export function BookingChat({ bookingId, closedReason }: { bookingId: string; closedReason?: string }) {
  const queryClient = useQueryClient()
  const queryKey = ["chat", bookingId]
  const [body, setBody] = useState("")
  const [files, setFiles] = useState<File[]>([])
  const fileInput = useRef<HTMLInputElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  const chat = useQuery({
    queryKey,
    queryFn: () => fetch(`/api/bookings/${bookingId}/messages`, { cache: "no-store" }).then(readJson),
    refetchInterval: POLL_MS,
  })

  const send = useMutation({
    mutationFn: () => {
      const form = new FormData()
      form.set("body", body)
      files.forEach((f) => form.append("files", f))
      return fetch(`/api/bookings/${bookingId}/messages`, { method: "POST", body: form }).then(readJson)
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKey, data)
      setBody("")
      setFiles([])
    },
    onError: (e) => toast.error(e.message),
  })

  const messages = chat.data?.messages ?? []
  const canSend = chat.data?.canSend ?? false
  const lastMine = [...messages].reverse().find((m) => m.mine)
  const allFiles = messages.flatMap((m) => m.attachments)

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length])

  function addFiles(list: FileList | null) {
    if (!list) return
    const picked = Array.from(list)
    for (const f of picked) {
      const problem = fileError(f)
      if (problem) {
        toast.error(problem)
        return
      }
    }
    const next = [...files, ...picked]
    if (next.length > MAX_FILES) {
      toast.error(`Attach up to ${MAX_FILES} files at a time`)
      return
    }
    setFiles(next)
  }

  function submit(e?: React.FormEvent) {
    e?.preventDefault()
    if (send.isPending || (!body.trim() && files.length === 0)) return
    send.mutate()
  }

  let lastDay = ""

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-semibold">Messages</h2>
      <div className="flex flex-col overflow-hidden rounded-xl border">
        <div ref={scroller} className="h-96 overflow-y-auto p-4">
          {chat.isLoading ? (
            <p className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Loading messages…
            </p>
          ) : chat.isError ? (
            <p className="flex h-full items-center justify-center text-sm text-destructive">{chat.error.message}</p>
          ) : messages.length === 0 ? (
            <p className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
              No messages yet. Ask a question or share photos of the job.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {messages.map((m) => {
                const day = formatNepalDate(new Date(m.createdAt))
                const divider = day !== lastDay
                lastDay = day
                return (
                  <Fragment key={m.id}>
                    {divider && (
                      <li className="py-1 text-center text-xs text-muted-foreground" aria-hidden>
                        {day}
                      </li>
                    )}
                    <MessageBubble message={m} showSeen={m.id === lastMine?.id && !!m.readAt} />
                  </Fragment>
                )
              })}
            </ul>
          )}
        </div>

        {chat.isSuccess && !canSend ? (
          <p className="flex items-center gap-2 border-t bg-muted/40 p-3 text-sm text-muted-foreground">
            <Lock className="size-4 shrink-0" aria-hidden />
            {closedReason ?? "Chat is closed for this booking."}
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-2 border-t p-3">
            {files.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center gap-1.5 rounded-full bg-muted py-1 pr-1 pl-3 text-xs">
                    <span className="max-w-40 truncate">{f.name}</span>
                    <span className="text-muted-foreground">{formatBytes(f.size)}</span>
                    <button
                      type="button"
                      onClick={() => setFiles(files.filter((_, j) => j !== i))}
                      className="rounded-full p-0.5 hover:bg-background"
                      aria-label={`Remove ${f.name}`}
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-end gap-2">
              <input
                ref={fileInput}
                type="file"
                multiple
                accept={ACCEPT_ATTRIBUTE}
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files)
                  e.target.value = ""
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={() => fileInput.current?.click()}
                disabled={!chat.isSuccess || send.isPending}
                aria-label="Attach files"
              >
                <Paperclip aria-hidden />
              </Button>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault()
                    submit()
                  }
                }}
                maxLength={MAX_BODY}
                rows={1}
                placeholder="Write a message…"
                aria-label="Message"
                disabled={!chat.isSuccess}
                className="max-h-32 min-h-9 flex-1 resize-none rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              />
              <Button
                type="submit"
                size="icon-lg"
                disabled={send.isPending || (!body.trim() && files.length === 0)}
                aria-label="Send"
              >
                {send.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Enter to send, Shift + Enter for a new line. Images, PDF, Word, Excel or text, up to 10 MB each.
            </p>
          </form>
        )}
      </div>

      {allFiles.length > 0 && (
        <details className="rounded-xl border p-4">
          <summary className="cursor-pointer text-sm font-medium">Shared files ({allFiles.length})</summary>
          <ul className="mt-3 flex flex-col gap-2">
            {allFiles.map((f) => (
              <li key={f.id}>
                <a
                  href={isImage(f.mimeType) ? f.url : `${f.url}?download`}
                  target={isImage(f.mimeType) ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm hover:underline"
                >
                  <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{f.fileName}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(f.size)}</span>
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
