import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"

const SIGNED_FIELDS = "total_amount,transaction_uuid,product_code"

function config() {
  const productCode = process.env.ESEWA_PRODUCT_CODE
  const secretKey = process.env.ESEWA_SECRET_KEY
  const formUrl = process.env.ESEWA_FORM_URL
  const statusUrl = process.env.ESEWA_STATUS_URL
  if (!productCode || !secretKey || !formUrl || !statusUrl) {
    throw new Error("eSewa is not configured. Set the ESEWA_* variables in .env")
  }
  return { productCode, secretKey, formUrl, statusUrl }
}

export function appUrl() {
  return (process.env.APP_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "")
}

export function sign(fields: Record<string, string>, signedFieldNames: string, secretKey = config().secretKey) {
  const message = signedFieldNames
    .split(",")
    .map((name) => `${name}=${fields[name] ?? ""}`)
    .join(",")
  return createHmac("sha256", secretKey).update(message).digest("base64")
}

export function newTransactionUuid() {
  return `PN-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`
}

export function esewaAmount(amount: number | string | { toString(): string }) {
  return String(Number(amount.toString()))
}

export function parseEsewaAmount(value: string | number) {
  return Number(String(value).replace(/,/g, ""))
}

export function amountsMatch(a: number | string | { toString(): string }, b: number | string) {
  return Math.abs(Number(a.toString()) - parseEsewaAmount(b)) < 0.01
}

export function buildPaymentForm({
  amount,
  transactionUuid,
  failureQuery,
}: {
  amount: number | string | { toString(): string }
  transactionUuid: string
  failureQuery: string
}) {
  const { productCode, secretKey, formUrl } = config()
  const total = esewaAmount(amount)
  const fields: Record<string, string> = {
    amount: total,
    tax_amount: "0",
    total_amount: total,
    transaction_uuid: transactionUuid,
    product_code: productCode,
    product_service_charge: "0",
    product_delivery_charge: "0",
    success_url: `${appUrl()}/payments/esewa/success`,
    failure_url: `${appUrl()}/payments/esewa/failure?${failureQuery}`,
    signed_field_names: SIGNED_FIELDS,
  }
  fields.signature = sign(fields, SIGNED_FIELDS, secretKey)
  return { action: formUrl, fields }
}

export type EsewaCallback = {
  transaction_code?: string
  status: string
  total_amount: string
  transaction_uuid: string
  product_code: string
  signed_field_names: string
  signature: string
}

export function decodeCallback(data: string): EsewaCallback | null {
  try {
    const json = JSON.parse(Buffer.from(data, "base64").toString("utf8"))
    if (typeof json?.transaction_uuid !== "string" || typeof json?.signature !== "string") return null
    if (typeof json?.signed_field_names !== "string") return null
    const fields = Object.fromEntries(Object.entries(json).map(([k, v]) => [k, String(v)]))
    return fields as unknown as EsewaCallback
  } catch {
    return null
  }
}

export function verifyCallback(callback: EsewaCallback) {
  const { productCode, secretKey } = config()
  if (callback.product_code !== productCode) return false
  const expected = Buffer.from(
    sign(callback as unknown as Record<string, string>, callback.signed_field_names, secretKey)
  )
  const actual = Buffer.from(callback.signature)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

export type EsewaStatus = {
  status: string
  ref_id: string | null
  total_amount: string | number
  transaction_uuid: string
  product_code: string
}

export async function checkStatus(transactionUuid: string, amount: number | string | { toString(): string }) {
  const { productCode, statusUrl } = config()
  const url = new URL(statusUrl)
  url.searchParams.set("product_code", productCode)
  url.searchParams.set("total_amount", esewaAmount(amount))
  url.searchParams.set("transaction_uuid", transactionUuid)

  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10_000) })
  if (!response.ok) throw new Error(`eSewa status check failed (${response.status})`)
  return (await response.json()) as EsewaStatus
}
