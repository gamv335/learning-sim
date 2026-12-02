import { describe, expect, it } from 'vitest'
import { buyStock, newBusiness, quoteSale, settleBusiness, startSale } from '../src/simulate/engine'

describe('business decisions', () => {
  it('uses the teaching examples and separates cash from profit', () => {
    const ordered = buyStock(newBusiness('run'), 'order', 20, 0)
    expect(ordered).toMatchObject({ cash: 20, available: 0, reserved: 0 })
    expect(settleBusiness(ordered, 29_999)).toBe(ordered)
    const delivered = settleBusiness(ordered, 30_000)
    const selling = startSale(delivered, 'sale', { quantity: 20, price: 12, marketing: 4 }, 30_000)
    expect(selling).toMatchObject({ cash: 16, available: 0, reserved: 20 })
    const finished = settleBusiness(selling, 90_000)
    expect(finished).toMatchObject({ cash: 208, available: 4, reserved: 0 })
    expect(finished.history[0]).toMatchObject({
      id: 'sale',
      outcome: { sold: 16, unsold: 4, revenue: 192, costOfGoods: 64, profit: 124 },
    })
    expect(settleBusiness(finished, 190_000)).toBe(finished)
  })

  it('caps sales at offered stock and handles zero demand and loss', () => {
    expect(quoteSale({ quantity: 12, price: 12, marketing: 4 })).toMatchObject({ sold: 12, profit: 92 })
    expect(quoteSale({ quantity: 20, price: 12, marketing: 0 })).toMatchObject({ sold: 12, profit: 96 })
    expect(quoteSale({ quantity: 20, price: 50, marketing: 4 })).toMatchObject({ sold: 0, profit: -4 })
  })

  it('rejects unavailable cash, stock and activity slots', () => {
    const initial = newBusiness('run')
    expect(() => buyStock(initial, 'too-many', 26, 0)).toThrow(/cash/i)
    const ordered = buyStock(initial, 'order', 20, 0)
    expect(() => buyStock(ordered, 'second', 1, 0)).toThrow(/delivery/i)
    expect(() => startSale(ordered, 'sale', { quantity: 1, price: 12, marketing: 0 }, 0)).toThrow(/stock/i)
    const delivered = settleBusiness(ordered, 30_000)
    expect(() => startSale(delivered, 'sale', { quantity: 10, price: 12, marketing: 21 }, 30_000)).toThrow(/cash/i)
    const selling = startSale(delivered, 'sale', { quantity: 15, price: 12, marketing: 0 }, 30_000)
    expect(() => startSale(selling, 'another', { quantity: 5, price: 12, marketing: 0 }, 30_000)).toThrow(/session/i)
  })

  it('settles simultaneous finishes with the delivery first', () => {
    const initial = settleBusiness(buyStock(newBusiness('run'), 'first', 10, 0), 30_000)
    const selling = startSale(initial, 'sale', { quantity: 10, price: 12, marketing: 0 }, 30_000)
    const overlapping = buyStock(selling, 'second', 5, 60_000)
    const finished = settleBusiness(overlapping, 100_000)
    expect(finished.history.map(({ id }) => id)).toEqual(['sale', 'second', 'first'])
    expect(finished.history[0].stockAfter).toBe(5)
    expect(finished.history[1].stockAfter).toBe(5)
    expect(finished.cash).toBe(160)
  })
})
