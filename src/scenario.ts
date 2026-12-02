export const scenario = {
  startingCash: 100,
  startingStock: 0,
  unitCost: 4,
  currency: 'credits',
  deliverySeconds: 30,
  saleSeconds: 60,
  referencePrice: 10,
  referenceDemand: 16,
  priceSensitivity: 2,
  marketingMultiplier: 2,
}

export type Rules = typeof scenario

export const example = { quantity: 20, price: 12, marketing: 4 }

export function credits(amount: number) {
  return amount.toLocaleString('en-GB') + ' ' + (amount === 1 ? 'credit' : scenario.currency)
}

export function shortDate(time: number) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(time)
}
