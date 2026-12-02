import { scenario } from '../scenario'
import type { Rules } from '../scenario'

export interface SaleInputs {
  quantity: number
  price: number
  marketing: number
}

interface ActivityTimes {
  id: string
  startedAt: number
  finishesAt: number
  reflection?: string
}

interface Delivery extends ActivityTimes {
  kind: 'delivery'
  quantity: number
  cost: number
}

interface Sale extends ActivityTimes {
  kind: 'sale'
  inputs: SaleInputs
  rules: Rules
}

export type Activity = Delivery | Sale
export type SaleOutcome = ReturnType<typeof quoteSale>
export type Milestone = 'delivery' | 'sale' | 'experiment' | 'reflection'

interface Resolution {
  cashAfter: number
  stockAfter: number
  reviewed: boolean
}

export type Result = (Delivery | (Sale & { outcome: SaleOutcome })) & Resolution

export interface Business {
  runId: string
  rules: Rules
  cash: number
  available: number
  reserved: number
  pending: Activity[]
  history: Result[]
  milestones: Partial<Record<Milestone, number>>
}

export class DecisionError extends Error {}

export function newBusiness(runId: string = crypto.randomUUID()): Business {
  return {
    runId,
    rules: { ...scenario },
    cash: scenario.startingCash,
    available: scenario.startingStock,
    reserved: 0,
    pending: [],
    history: [],
    milestones: {},
  }
}

export function quoteSale({ quantity, price, marketing }: SaleInputs, rules = scenario) {
  const priceDemand = rules.referenceDemand + rules.priceSensitivity * (rules.referencePrice - price)
  const marketingDemand = Math.floor(rules.marketingMultiplier * Math.sqrt(marketing))
  const demand = Math.max(0, priceDemand + marketingDemand)
  const sold = Math.min(demand, quantity)
  const revenue = sold * price
  const costOfGoods = sold * rules.unitCost
  return {
    priceDemand, marketingDemand, demand, sold, unsold: quantity - sold,
    revenue, costOfGoods, profit: revenue - costOfGoods - marketing,
  }
}

function knownActivity(state: Business, id: string) {
  return state.pending.some((item) => item.id === id) || state.history.some((item) => item.id === id)
}

function whole(value: number, minimum: number) {
  return Number.isSafeInteger(value) && value >= minimum
}

export function buyStock(state: Business, id: string, quantity: number, now: number): Business {
  const ready = settleBusiness(state, now)
  if (knownActivity(ready, id)) return ready
  if (ready.pending.some(({ kind }) => kind === 'delivery')) {
    throw new DecisionError('Wait for the current delivery before ordering again.')
  }
  if (!whole(quantity, 1)) throw new DecisionError('Enter a whole number of shirts from 1.')
  const cost = quantity * ready.rules.unitCost
  if (cost > ready.cash) throw new DecisionError('There is not enough cash for this order.')

  const delivery: Delivery = {
    id, kind: 'delivery', quantity, cost, startedAt: now,
    finishesAt: now + ready.rules.deliverySeconds * 1000,
  }
  return { ...ready, cash: ready.cash - cost, pending: [...ready.pending, delivery] }
}

export function startSale(state: Business, id: string, inputs: SaleInputs, now: number): Business {
  const ready = settleBusiness(state, now)
  if (knownActivity(ready, id)) return ready
  if (ready.pending.some(({ kind }) => kind === 'sale')) {
    throw new DecisionError('Wait for the current sales session to finish.')
  }
  const { quantity, price, marketing } = inputs
  if (!whole(quantity, 1) || !whole(price, 1) || !whole(marketing, 0)) {
    throw new DecisionError('Enter whole numbers for the stock, price and marketing budget.')
  }
  if (quantity > ready.available) throw new DecisionError('There is not enough available stock to offer.')
  if (marketing > ready.cash) throw new DecisionError('There is not enough cash for this marketing budget.')

  const { revenue, profit } = quoteSale(inputs, ready.rules)
  if (!Number.isSafeInteger(ready.cash - marketing + revenue) || !Number.isSafeInteger(profit)) {
    throw new DecisionError('Choose a smaller price or stock offer.')
  }

  const sale: Sale = {
    id, kind: 'sale', inputs: { ...inputs }, rules: { ...ready.rules }, startedAt: now,
    finishesAt: now + ready.rules.saleSeconds * 1000,
  }
  const lastSale = ready.history.find((item) => item.kind === 'sale')
  const changed = lastSale && (lastSale.inputs.price !== price || lastSale.inputs.marketing !== marketing)
  return {
    ...ready,
    cash: ready.cash - marketing,
    available: ready.available - quantity,
    reserved: ready.reserved + quantity,
    pending: [...ready.pending, sale],
    milestones: changed ? award(ready.milestones, 'experiment', now) : ready.milestones,
  }
}

function award(milestones: Business['milestones'], badge: Milestone, time: number) {
  return milestones[badge] === undefined ? { ...milestones, [badge]: time } : milestones
}

export function settleBusiness(state: Business, now: number): Business {
  const due = state.pending.filter((activity) => activity.finishesAt <= now)
  if (due.length === 0) return state

  due.sort((a, b) => a.finishesAt - b.finishesAt || (a.kind === 'delivery' ? -1 : 1))
  const ready: Business = {
    ...state,
    pending: state.pending.filter((activity) => activity.finishesAt > now),
    history: [...state.history],
  }

  for (const activity of due) {
    if (activity.kind === 'delivery') {
      ready.available += activity.quantity
      ready.milestones = award(ready.milestones, 'delivery', activity.finishesAt)
      ready.history.unshift({
        ...activity, reviewed: false, cashAfter: ready.cash, stockAfter: ready.available,
      })
    } else {
      const outcome = quoteSale(activity.inputs, activity.rules)
      ready.cash += outcome.revenue
      ready.available += outcome.unsold
      ready.reserved -= activity.inputs.quantity
      if (outcome.sold > 0) ready.milestones = award(ready.milestones, 'sale', activity.finishesAt)
      ready.history.unshift({
        ...activity, outcome, reviewed: false, cashAfter: ready.cash, stockAfter: ready.available,
      })
    }
  }
  return ready
}

export function ensureRun(state: Business, runId: string) {
  if (state.runId !== runId) throw new DecisionError('The business has restarted. Review the new balances.')
}

export function acknowledgeResults(state: Business, ids: string[]): Business {
  return {
    ...state,
    history: state.history.map((item) => ids.includes(item.id) ? { ...item, reviewed: true } : item),
  }
}

export function reflectOnResult(state: Business, id: string, reflection: string, now: number): Business {
  if (!knownActivity(state, id)) throw new DecisionError('This activity is no longer available.')
  return {
    ...state,
    pending: state.pending.map((item) => item.id === id ? { ...item, reflection } : item),
    history: state.history.map((item) => item.id === id ? { ...item, reflection } : item),
    milestones: reflection.trim() ? award(state.milestones, 'reflection', now) : state.milestones,
  }
}
