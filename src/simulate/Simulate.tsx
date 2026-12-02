import { ArrowLeft, ArrowRight, ChartNoAxesColumn, Clock3, FlaskConical, Lightbulb, MessageCircle, Package, RotateCcw, Shirt, Trophy, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ActionLink, Heading, Issue, Reflection } from '../app/ui'
import type { Drafts, Update } from '../app/state'
import { credits, example, shortDate } from '../scenario'
import {
  acknowledgeResults, buyStock, DecisionError, ensureRun, newBusiness, quoteSale,
  reflectOnResult, startSale,
} from './engine'
import type { Activity, Business, Milestone, Result, SaleInputs } from './engine'

export interface SimForm {
  order: string
  quantity: string
  price: string
  marketing: string
  comparison: string
}

export interface FormProps {
  form: SimForm
  change: (key: keyof SimForm, value: string) => void
}

interface Props extends FormProps {
  resultId?: string
  business: Business
  update: Update<'business'>
  drafts: Drafts
}

function Countdown({ finish }: { finish: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [finish])

  const remaining = Math.max(0, Math.ceil((finish - now) / 1000))
  return <span className="time-chip"><Clock3 size={15} aria-hidden="true" />
    {remaining === 0 ? 'Ready to resolve' : remaining + 's remaining'}
  </span>
}

const milestones: { id: Milestone; title: string; goal: string }[] = [
  { id: 'delivery', title: 'First delivery', goal: 'Receive your first stock order.' },
  { id: 'sale', title: 'First sale', goal: 'Sell at least one shirt.' },
  { id: 'experiment', title: 'Price or budget test', goal: 'Start another session with a different price or budget.' },
  { id: 'reflection', title: 'Decision reflection', goal: 'Write a reflection on an activity.' },
]

function ActivityReflection({ activity, business, update, drafts, during }: {
  activity: Activity; business: Business; update: Update<'business'>; drafts: Drafts; during?: boolean
}) {
  const draftKey = 'business/' + business.runId + '/' + activity.id
  return <Reflection id={'activity-' + activity.id} draft={drafts.get(draftKey, activity.reflection)}
    label={during ? 'What outcome do you expect?' : 'What would you change next time? How could you test it in your venture?'}
    onChange={(reflection) => {
      void drafts.save(draftKey, reflection, () => update((stored) => {
        ensureRun(stored, business.runId)
        return reflectOnResult(stored, activity.id, reflection, Date.now())
      }))
    }} />
}

function resultTitle(result: Result) {
  return result.kind === 'delivery' ? 'Stock delivery' : 'Sales session'
}

function ResultDetail({ result, business, update, drafts }: {
  result: Result; business: Business; update: Update<'business'>; drafts: Drafts
}) {
  const [error, setError] = useState('')
  useEffect(() => {
    if (result.reviewed) return
    void update((stored) => {
      ensureRun(stored, business.runId)
      return acknowledgeResults(stored, [result.id])
    }).catch(() => setError('The review status could not be saved.'))
  }, [result.id, result.reviewed, business.runId, update])

  return <div className="reading-column">
    <a className="back-link" href="#/simulate"><ArrowLeft size={17} aria-hidden="true" /> Simulate</a>
    <Heading title={resultTitle(result) + ' result'}>Finished {shortDate(result.finishesAt)}.</Heading>
    <section className="card result-card" aria-label="Activity result">
      {error && <Issue>{error}</Issue>}
      {result.kind === 'delivery' ? <>
        <p>{result.quantity} shirts arrived. You paid {credits(result.cost)} when you placed the order.</p>
        <dl className="metrics">
          <div><dt>Stock delivered</dt><dd>{result.quantity} shirts</dd></div>
          <div><dt>Available stock after</dt><dd>{result.stockAfter} shirts</dd></div>
          <div><dt>Cash after</dt><dd>{credits(result.cashAfter)}</dd></div>
        </dl>
      </> : <>
        <p>You offered {result.inputs.quantity} shirts at {credits(result.inputs.price)} each. The model estimated demand for {result.outcome.demand} shirts.
          {result.outcome.unsold > 0 && ' The ' + result.outcome.unsold + ' unsold shirts returned to available stock.'}</p>
        <dl className="metrics result-metrics">
          <div><dt>Units sold</dt><dd>{result.outcome.sold}</dd></div>
          <div><dt>Revenue</dt><dd>{credits(result.outcome.revenue)}</dd></div>
          <div><dt>Cost of goods sold</dt><dd>{credits(result.outcome.costOfGoods)}</dd></div>
          <div><dt>Marketing cost</dt><dd>{credits(result.inputs.marketing)}</dd></div>
          <div><dt>Session profit</dt><dd>{credits(result.outcome.profit)}</dd></div>
          <div><dt>Available stock after</dt><dd>{result.stockAfter} shirts</dd></div>
          <div><dt>Cash after</dt><dd>{credits(result.cashAfter)}</dd></div>
        </dl>
        <p className="muted">Revenue was added to cash when the session ended. The supplier order reduced cash when you bought the stock.</p>
      </>}
      <h2>Optional reflection</h2>
      <ActivityReflection activity={result} {...{ business, update, drafts }} />
    </section>
    <div className="lesson-connections">
      <a className="button button-secondary" href={'#/learn/lesson/' + (result.kind === 'delivery' ? 'keeping-cash-available' : 'cash-and-profit')}>
        <FlaskConical size={17} aria-hidden="true" /> Review the related lesson
      </a>
      <a className="button button-secondary" href={'#/mentor/result/' + result.id}>
        <MessageCircle size={17} aria-hidden="true" /> Discuss with Business Mentor
      </a>
    </div>
  </div>
}

function NumberField({ label, value, min = 1, max, onChange }: {
  label: string; value: string; min?: number; max?: number; onChange: (newValue: string) => void
}) {
  return <label className="number-field">{label}
    <input inputMode="numeric" type="number" required min={min} max={max} step={1} value={value}
      onChange={(event) => onChange(event.currentTarget.value)} />
  </label>
}

function PriceComparison({ input, alternate, rules }: { input: SaleInputs; alternate: number; rules: Business['rules'] }) {
  const current = quoteSale(input, rules)
  const comparison = quoteSale({ ...input, price: alternate }, rules)
  return <dl className="comparison-grid">
    <div><dt>{credits(input.price)} per shirt</dt><dd>{current.sold} sold · {credits(current.profit)} profit</dd></div>
    <div><dt>{credits(alternate)} per shirt</dt><dd>{comparison.sold} sold · {credits(comparison.profit)} profit</dd></div>
  </dl>
}

export default function Simulate({ resultId, business, update, drafts, form, change }: Props) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [status, setStatus] = useState('')
  const { rules } = business
  const result = business.history.find(({ id }) => id === resultId)
  const unread = business.history.filter(({ reviewed }) => !reviewed)
  const delivery = business.pending.find((activity) => activity.kind === 'delivery')
  const selling = business.pending.find((activity) => activity.kind === 'sale')
  const cashQuantity = Math.floor(business.cash / rules.unitCost)
  const quantity = Number(form.order)
  const sale = { quantity: Number(form.quantity), price: Number(form.price), marketing: Number(form.marketing) }
  const comparison = Number(form.comparison)
  const offerIsValid = Number.isSafeInteger(sale.quantity) && sale.quantity > 0 && sale.quantity <= business.available
    && Number.isSafeInteger(sale.price) && sale.price > 0 && Number.isSafeInteger(sale.marketing)
    && sale.marketing >= 0 && sale.marketing <= business.cash && form.marketing !== ''
  const comparisonOffer = selling?.inputs ?? (offerIsValid ? sale : { ...example, price: rules.referencePrice })
  const needsRestart = cashQuantity === 0 && business.available === 0 && business.pending.length === 0

  async function act(changeBusiness: (state: Business) => Business, message: string) {
    setError('')
    setStatus('')
    setBusy(true)
    try {
      await update((stored) => {
        ensureRun(stored, business.runId)
        return changeBusiness(stored)
      })
      setStatus(message)
      return true
    } catch (cause) {
      setError(cause instanceof DecisionError ? cause.message : 'The business change could not be saved. Try again.')
      return false
    } finally {
      setBusy(false)
    }
  }

  function orderStock(event: FormEvent) {
    event.preventDefault()
    const id = crypto.randomUUID()
    void act((stored) => buyStock(stored, id, quantity, Date.now()), 'Stock order placed.')
  }

  function sellStock(event: FormEvent) {
    event.preventDefault()
    const id = crypto.randomUUID()
    void act((stored) => startSale(stored, id, sale, Date.now()), 'Sales session started.')
  }

  async function reset() {
    if (await act(() => newBusiness(), 'Your new business is ready.')) {
      drafts.discard('business/' + business.runId + '/')
      change('order', String(example.quantity))
      change('quantity', '')
      change('price', String(rules.referencePrice))
      change('marketing', '0')
      change('comparison', String(example.price))
      setConfirmReset(false)
    }
  }

  if (result) return <ResultDetail key={result.id} {...{ result, business, update, drafts }} />

  return <>
    <Heading eyebrow="Simulate" title="Your T-shirt business">Buy stock, test your decisions and review results from the learning model.</Heading>
    {resultId && <Issue>This result is unavailable. Your current business is below.</Issue>}
    <section className="card ledger" aria-label="Current business balances">
      <dl className="metrics">
        <div><dt><Wallet size={17} aria-hidden="true" /> Cash</dt><dd>{credits(business.cash)}</dd></div>
        <div><dt><Shirt size={17} aria-hidden="true" /> Available stock</dt><dd>{business.available} shirts</dd></div>
        <div><dt><Package size={17} aria-hidden="true" /> Reserved stock</dt><dd>{business.reserved} shirts</dd></div>
        <div><dt><Clock3 size={17} aria-hidden="true" /> Active activities</dt><dd>{business.pending.length}</dd></div>
      </dl>
    </section>

    {error && <Issue>{error}</Issue>}
    <p className="status-line action-status" role="status">{status}</p>

    {unread.length > 0 && <section className="card away-card" aria-labelledby="away-title">
      <div className="section-heading"><h2 id="away-title">While you were away</h2>
        <button type="button" className="quiet-button" disabled={busy}
          onClick={() => void act((stored) => acknowledgeResults(stored, unread.map(({ id }) => id)), 'Results marked as reviewed.')}>Dismiss</button>
      </div>
      <ul className="result-list">
        {unread.map((item) => <li key={item.id}><a href={'#/simulate/result/' + item.id}>
          <span>{item.kind === 'delivery' ? item.quantity + ' shirts arrived' : item.outcome.sold + ' shirts sold · ' + credits(item.outcome.profit) + ' profit'}</span>
          <ArrowRight size={17} aria-hidden="true" />
        </a></li>)}
      </ul>
    </section>}

    {business.pending.length > 0 && <section className="activity-section" aria-labelledby="active-title">
      <h2 id="active-title">Active activities</h2>
      <div className="two-column">
        {business.pending.map((activity) => <article className="card info-card" key={activity.id}>
          <div className="section-heading"><h3>{activity.kind === 'delivery' ? 'Stock delivery' : 'Sales session'}</h3>
            <Countdown finish={activity.finishesAt} />
          </div>
          <p>{activity.kind === 'delivery' ? activity.quantity + ' shirts on order'
            : activity.inputs.quantity + ' shirts reserved at ' + credits(activity.inputs.price) + ' each'}</p>
          <details><summary>Reflect while you wait</summary>
            <ActivityReflection {...{ activity, business, update, drafts }} during />
          </details>
        </article>)}
      </div>
    </section>}

    <div className="two-column decision-grid">
      <section className="card decision" aria-labelledby="buy-title">
        <div className="card-heading">
          <span className="tile-icon"><Package size={21} aria-hidden="true" /></span>
          <div><h2 id="buy-title">Buy stock</h2><p>{credits(rules.unitCost)} per shirt · {rules.deliverySeconds}s delivery</p></div>
        </div>
        {delivery ? <p className="muted">You can order again when this delivery arrives.</p> : <form onSubmit={orderStock}>
          <NumberField label="Shirts to order" value={form.order} max={Math.max(1, cashQuantity)} onChange={(value) => change('order', value)} />
          <p className="decision-preview">Total cost <strong>{credits(Number.isSafeInteger(quantity) && quantity > 0 ? quantity * rules.unitCost : 0)}</strong></p>
          <button className="button button-primary" disabled={busy || cashQuantity === 0}>Confirm purchase</button>
          {cashQuantity === 0 && <p className="muted">You need {credits(rules.unitCost)} to buy one shirt.</p>}
        </form>}
        <a className="text-action" href="#/learn/lesson/paying-for-stock">Open stock lesson <ArrowRight size={17} aria-hidden="true" /></a>
      </section>
      <section className="card decision" aria-labelledby="sell-title">
        <div className="card-heading">
          <span className="tile-icon"><ChartNoAxesColumn size={21} aria-hidden="true" /></span>
          <div><h2 id="sell-title">Plan a sales session</h2><p>{rules.saleSeconds}s session</p></div>
        </div>
        {selling ? <p className="muted">Plan another session after this one finishes.</p>
          : business.available === 0 ? <p className="muted">Buy stock and let it arrive to unlock your first sales session.</p>
          : <form onSubmit={sellStock}>
            <div className="field-grid">
              <NumberField label="Shirts to offer" value={form.quantity} max={business.available} onChange={(value) => change('quantity', value)} />
              <NumberField label="Price (credits)" value={form.price} onChange={(value) => change('price', value)} />
              <NumberField label="Marketing (credits)" value={form.marketing} min={0} max={business.cash} onChange={(value) => change('marketing', value)} />
            </div>
            {offerIsValid && <p className="decision-preview">Reserve <strong>{sale.quantity} shirts</strong> and spend <strong>{credits(sale.marketing)}</strong> on marketing.</p>}
            <button className="button button-primary" disabled={busy}>Start sales session</button>
          </form>}
        <a className="text-action" href="#/learn/lesson/testing-marketing">Open sales lesson <ArrowRight size={17} aria-hidden="true" /></a>
      </section>
    </div>

    <section className="card comparison" aria-labelledby="comparison-title">
      <div className="card-heading">
        <span className="tile-icon"><Lightbulb size={21} aria-hidden="true" /></span>
        <div><h2 id="comparison-title">Compare two prices</h2><p>See how price affects sales and profit at the same stock and budget.</p></div>
      </div>
      <NumberField label="Comparison price (credits)" value={form.comparison} onChange={(value) => change('comparison', value)} />
      <p className="muted">{selling ? 'Active sales session' : offerIsValid ? 'Your sales plan' : 'Illustrative offer'}
        {' · ' + comparisonOffer.quantity + ' shirts · ' + credits(comparisonOffer.marketing) + ' marketing'}</p>
      {Number.isSafeInteger(comparison) && comparison > 0
        ? <PriceComparison input={comparisonOffer} alternate={comparison} rules={rules} />
        : <p className="muted">Enter a positive whole-credit comparison price.</p>}
    </section>

    <section className="milestone-section" aria-labelledby="milestone-title">
      <h2 id="milestone-title">Business milestones</h2>
      <ul className="milestone-grid">
        {milestones.map(({ id, title, goal }) => <li key={id} className={'card milestone ' + (business.milestones[id] !== undefined ? 'earned' : '')}>
          <Trophy size={19} aria-hidden="true" /><div><strong>{title}</strong>
            <p>{business.milestones[id] !== undefined ? 'Earned ' + shortDate(business.milestones[id]!) : goal}</p></div>
        </li>)}
      </ul>
    </section>

    <section className="card history-card" aria-labelledby="history-title">
      <h2 id="history-title">Decision history</h2>
      {business.history.length === 0 ? <p>Completed deliveries and sales sessions will appear here.</p> :
        <ul className="result-list">{business.history.map((item) => <li key={item.id}><a href={'#/simulate/result/' + item.id}>
          <span><strong>{resultTitle(item)}</strong><small>{shortDate(item.finishesAt)} · {item.kind === 'delivery'
            ? item.quantity + ' shirts for ' + credits(item.cost)
            : item.outcome.sold + ' sold · ' + credits(item.outcome.profit) + ' profit'}</small></span>
          <ArrowRight size={17} aria-hidden="true" />
        </a></li>)}</ul>}
    </section>

    <section className="reset-panel" aria-label="Restart business">
      {needsRestart && <p>Your business is out of stock and cannot afford another order. Restart to try a different approach.</p>}
      {confirmReset ? <div className="card info-card">
        <h2>Restart your business?</h2>
        <p>This starts a fresh business and clears its activities, history, milestones and reflections. Your lessons and mentor conversations stay saved.</p>
        <div className="button-row">
          <button type="button" className="button button-secondary" onClick={() => setConfirmReset(false)}>Cancel</button>
          <button type="button" className="button button-danger" disabled={busy} onClick={() => void reset()}>Confirm restart</button>
        </div>
      </div> : <button type="button" className="quiet-button" onClick={() => setConfirmReset(true)}>
        <RotateCcw size={16} aria-hidden="true" /> Restart business
      </button>}
      {needsRestart && <ActionLink href="#/learn/lesson/keeping-cash-available" secondary>Review stock and cash</ActionLink>}
    </section>
  </>
}
