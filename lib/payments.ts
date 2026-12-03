import type { PaymentStatus } from "@/generated/prisma/client"
import { amountsMatch, checkStatus, type EsewaCallback, type EsewaStatus } from "@/lib/esewa"
import prisma from "@/lib/prisma"

const STILL_PROCESSING = ["PENDING", "AMBIGUOUS"]

type PaymentRef = {
  id: string
  transactionUuid: string
  amount: { toString(): string }
  status: PaymentStatus
}

function snapshot(status: EsewaStatus | null, callback?: EsewaCallback) {
  return JSON.parse(JSON.stringify({ status, callback: callback ?? null, checkedAt: new Date() }))
}

export async function reconcilePayment(
  payment: PaymentRef,
  callback?: EsewaCallback
): Promise<PaymentStatus> {
  if (payment.status !== "PENDING") return payment.status

  let result: EsewaStatus
  try {
    result = await checkStatus(payment.transactionUuid, payment.amount)
  } catch {
    return "PENDING"
  }

  const complete =
    result.status === "COMPLETE" &&
    result.transaction_uuid === payment.transactionUuid &&
    amountsMatch(payment.amount, result.total_amount)

  if (complete) {
    await prisma.payment.updateMany({
      where: { id: payment.id, status: "PENDING" },
      data: {
        status: "PAID",
        esewaRefId: result.ref_id ?? callback?.transaction_code ?? null,
        paidAt: new Date(),
        rawResponse: snapshot(result, callback),
      },
    })
    return "PAID"
  }

  if (STILL_PROCESSING.includes(result.status)) return "PENDING"

  await prisma.payment.updateMany({
    where: { id: payment.id, status: "PENDING" },
    data: { status: "FAILED", rawResponse: snapshot(result, callback) },
  })
  return "FAILED"
}

export async function bookingIsPaid(bookingId: string) {
  const paid = await prisma.payment.findFirst({
    where: { bookingId, status: "PAID" },
    select: { id: true },
  })
  return !!paid
}
