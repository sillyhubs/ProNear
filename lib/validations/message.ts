export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const MAX_FILES = 5
export const MAX_BODY = 2000

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}

export const ACCEPT_ATTRIBUTE = Object.keys(EXT_TO_MIME).join(",")

export function extensionOf(fileName: string) {
  const dot = fileName.lastIndexOf(".")
  return dot === -1 ? "" : fileName.slice(dot).toLowerCase()
}

export function mimeFor(fileName: string) {
  return EXT_TO_MIME[extensionOf(fileName)] ?? null
}

export function isImage(mimeType: string) {
  return mimeType.startsWith("image/")
}

export function fileError(file: { name: string; size: number }) {
  if (!mimeFor(file.name)) return `${file.name}: only images, PDF, Word, Excel and text files are allowed`
  if (file.size === 0) return `${file.name} is empty`
  if (file.size > MAX_FILE_BYTES) return `${file.name} is larger than 10 MB`
  return null
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
