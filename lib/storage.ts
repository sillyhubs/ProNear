import { randomUUID } from "node:crypto"
import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

const ROOT = path.resolve(process.env.UPLOAD_DIR ?? ".uploads")
const KEY_PATTERN = /^[a-z]+\/[a-f0-9-]{36}\.[a-z0-9]{1,5}$/

function pathFor(key: string) {
  if (!KEY_PATTERN.test(key)) throw new Error("Invalid file key")
  return path.join(ROOT, key)
}

export async function saveFile(folder: string, extension: string, data: Buffer) {
  const key = `${folder}/${randomUUID()}${extension}`
  const target = pathFor(key)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, data)
  return key
}

export async function readStoredFile(key: string) {
  return readFile(pathFor(key))
}

export async function deleteFiles(keys: string[]) {
  await Promise.all(keys.map((key) => rm(pathFor(key), { force: true })))
}
