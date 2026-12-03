import { NextResponse, type NextRequest } from "next/server"

import { appUrl, decodeCallback, verifyCallback } from "@/lib/esewa"
import prisma from "@/lib/prisma"
import { reconcilePayment } from "@/lib/payments"
import { routes } from "@/lib/routes"

function redirectTo(path: string) {
  return NextResponse.redirect(`${appUrl()}${path}`, 303)
}

export async function GET(request: NextRequest) {
  const callback = decodeCallback(request.nextUrl.searchParams.get("data") ?? "")
  if (!callback) return redirectTo(`${routes.clientPayments}?payment=invalid`)

  const payment = await prisma.payment.findUnique({
    where: { transactionUuid: callback.transaction_uuid },
    select: { id: true, bookingId: true, transactionUuid: true, amount: true, status: true },
  })
  if (!payment) return redirectTo(`${routes.clientPayments}?payment=invalid`)

  const bookingPath = `${routes.clientBookings}/${payment.bookingId}`
  if (!verifyCallback(callback)) return redirectTo(`${bookingPath}?payment=invalid`)

  const status = await reconcilePayment(payment, callback)
  return redirectTo(`${bookingPath}?payment=${status.toLowerCase()}`)
}
