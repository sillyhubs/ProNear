"use server"

import { revalidatePath } from "next/cache"

import { fail, type ActionResult } from "@/lib/action-result"
import { requireRole } from "@/lib/auth/session"
import { canPay } from "@/lib/booking-rules"
import { buildPaymentForm, newTransactionUuid } from "@/lib/esewa"
import prisma from "@/lib/prisma"
import { reconcilePayment } from "@/lib/payments"

function revalidatePayments(bookingId: string) {
  revalidatePath("/client", "layout")
  revalidatePath("/provider", "layout")
  revalidatePath("/admin/payments")
  revalidatePath(`/client/bookings/${bookingId}`)
}

export async function startEsewaPayment(
  bookingId: string
): Promise<ActionResult<{ action: string; fields: Record<string, string> }>> {
  const { user } = await requireRole("client")
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, clientId: user.id },
    select: {
      id: true,
      status: true,
      totalAmount: true,
      payments: { where: { status: { in: ["PENDING", "PAID"] } } },
    },
  })
  if (!booking) return fail("Booking not found")
  if (booking.payments.some((p) => p.status === "PAID")) return fail("This booking is already paid")
  if (!canPay(booking.status, false)) return fail("You can pay once the provider marks the job completed")

  for (const pending of booking.payments) {
    const result = await reconcilePayment(pending)
    if (result === "PAID") {
      revalidatePayments(bookingId)
      return fail("Your earlier payment went through. Refresh the page to see the receipt.")
    }
    if (result === "PENDING") {
      return fail("An earlier payment is still being processed by eSewa. Check its status in a few minutes.")
    }
  }

  const transactionUuid = newTransactionUuid()
  await prisma.payment.create({
    data: { bookingId, amount: booking.totalAmount, transactionUuid, status: "PENDING" },
  })

  const form = buildPaymentForm({
    amount: booking.totalAmount,
    transactionUuid,
    failureQuery: new URLSearchParams({ tx: transactionUuid }).toString(),
  })
  return { ok: true, ...form }
}

export async function recheckPayment(paymentId: string): Promise<ActionResult<{ status: string }>> {
  const { user } = await requireRole("client")
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, booking: { clientId: user.id } },
    select: { id: true, bookingId: true, transactionUuid: true, amount: true, status: true },
  })
  if (!payment) return fail("Payment not found")

  const status = await reconcilePayment(payment)
  revalidatePayments(payment.bookingId)
  return { ok: true, status }
}
