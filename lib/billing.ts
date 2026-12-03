export type PricingModel = "FIXED" | "HOURLY"

export function billableHours(durationMinutes: number, minHours: number) {
  return Math.max(minHours, Math.ceil(durationMinutes / 30) / 2)
}

function toPaisa(amount: number | string | { toString(): string }) {
  return Math.round(Number(amount.toString()) * 100)
}

function toRupees(paisa: number) {
  return paisa / 100
}

export function calculateAmount({
  pricingModel,
  rate,
  minHours,
  durationMinutes,
  pickupFee = 0,
}: {
  pricingModel: PricingModel
  rate: number | string | { toString(): string }
  minHours: number
  durationMinutes: number
  pickupFee?: number | string | { toString(): string }
}) {
  const ratePaisa = toPaisa(rate)
  const hours = pricingModel === "HOURLY" ? billableHours(durationMinutes, minHours) : null
  const servicePaisa = hours === null ? ratePaisa : Math.round(ratePaisa * hours)
  const pickupPaisa = toPaisa(pickupFee)

  return {
    billableHours: hours,
    serviceFee: toRupees(servicePaisa),
    pickupFee: toRupees(pickupPaisa),
    total: toRupees(servicePaisa + pickupPaisa),
  }
}

export function toDbAmount(rupees: number) {
  return rupees.toFixed(2)
}

export function sumAmounts(...amounts: (number | string | { toString(): string })[]) {
  return toRupees(amounts.reduce<number>((sum, a) => sum + toPaisa(a), 0))
}
