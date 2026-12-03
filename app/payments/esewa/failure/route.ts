import { NextResponse, type NextRequest } from "next/server"

import { appUrl } from "@/lib/esewa"
import prisma from "@/lib/prisma"
import { reconcilePayment } from "@/lib/payments"
import { routes } from "@/lib/routes"

export async function GET(request: NextRequest) {
  const tx = request.nextUrl.searchParams.get("tx") ?? ""
  const payment = tx
    ? await prisma.payment.findUnique({
        where: { transactionUuid: tx },
        select: { id: true, bookingId: true, transactionUuid: true, amount: true, status: true },
      })
    : null

  if (!payment) return NextResponse.redirect(`${appUrl()}${routes.clientPayments}?payment=failed`, 303)

  const status = await reconcilePayment(payment)
  return NextResponse.redirect(
    `${appUrl()}${routes.clientBookings}/${payment.bookingId}?payment=${status === "PAID" ? "paid" : status === "PENDING" ? "pending" : "failed"}`,
    303
  )
}
