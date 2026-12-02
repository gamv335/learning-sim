import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { openProfile, readRecord, updateRecord } from '../src/storage/profile'
import { completeLesson, saveReflection, visitLesson } from '../src/learn/progress'
import { lessons } from '../src/learn/content'
import { buyStock, newBusiness, settleBusiness, startSale } from '../src/simulate/engine'

const connections: Awaited<ReturnType<typeof openProfile>>[] = []
async function connect(name: string) {
  const db = await openProfile(name)
  connections.push(db)
  return db
}

afterEach(() => {
  connections.splice(0).forEach((db) => db.close())
})

describe('IndexedDB profile', () => {
  it('reopens saved drafts, dates and resume position', async () => {
    const name = 'learning'
    const first = await connect(name)
    const lesson = lessons[1]
    await updateRecord(first, 'learning', (record) => {
      const visited = visitLesson(record, lesson.id)
      return completeLesson(saveReflection(visited, lesson.id, 'Retain cash for marketing'), lesson.id, 123)
    })
    first.close()
    const reopened = await connect(name)
    expect(await readRecord(reopened, 'learning')).toMatchObject({
      lastLesson: lesson.id,
      lessons: { [lesson.id]: { reflection: 'Retain cash for marketing', completedAt: 123 } },
    })
  })

  it('settles once across concurrent connections and reopening', async () => {
    const first = await connect('business')
    const second = await connect('business')
    const purchases = await Promise.allSettled([
      updateRecord(first, 'business', (state) => buyStock(state, 'order-one', 20, 0)),
      updateRecord(second, 'business', (state) => buyStock(state, 'order-two', 20, 0)),
    ])
    expect(purchases.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected'])
    await updateRecord(first, 'business', (state) => startSale(state, 'sale', { quantity: 20, price: 12, marketing: 4 }, 30_000))

    await Promise.all([
      updateRecord(first, 'business', (state) => settleBusiness(state, 90_000)),
      updateRecord(second, 'business', (state) => settleBusiness(state, 90_000)),
    ])
    const reopened = await connect('business')
    const finished = await readRecord(reopened, 'business')
    expect(finished).toMatchObject({ cash: 208, available: 4, reserved: 0 })
    expect(finished.history).toHaveLength(2)
  })

  it('leaves committed data usable after a failed write and resets only the business', async () => {
    const db = await connect('recovery')
    const lesson = lessons[0]
    await updateRecord(db, 'learning', (state) => visitLesson(state, lesson.id))
    await updateRecord(db, 'business', (state) => buyStock(state, 'order', 20, 0))
    await expect(updateRecord(db, 'business', (state) => {
      const invalid = { ...state, unserialisable: () => {} }
      return invalid
    })).rejects.toThrow()
    expect(await readRecord(db, 'business')).toMatchObject({ cash: 20 })
    await updateRecord(db, 'business', (state) => settleBusiness(state, 30_000))
    expect(await readRecord(db, 'business')).toMatchObject({ cash: 20, available: 20 })
    await updateRecord(db, 'business', () => newBusiness('replacement'))
    expect(await readRecord(db, 'business')).toMatchObject({ cash: 100, history: [] })
    expect((await readRecord(db, 'learning')).lastLesson).toBe(lesson.id)
  })
})
