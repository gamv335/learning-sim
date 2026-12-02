import { openDB } from 'idb'
import type { DBSchema, IDBPDatabase, StoreValue } from 'idb'
import { newLearning } from '../learn/progress'
import type { Learning } from '../learn/progress'
import type { MentorHistory } from '../mentor/scripts'
import { newBusiness } from '../simulate/engine'
import type { Business } from '../simulate/engine'

interface Records {
  learning: Learning
  mentor: MentorHistory
  business: Business
}

export type RecordName = keyof Records
export type ProfileRecord<K extends RecordName> = Records[K]

interface ProfileSchema extends DBSchema {
  learning: { key: 'current'; value: Learning }
  mentor: { key: 'current'; value: MentorHistory }
  business: { key: 'current'; value: Business }
}

export type ProfileDatabase = IDBPDatabase<ProfileSchema>

export function openProfile(name = 'venture-lab', onChange?: () => void) {
  return openDB<ProfileSchema>(name, 1, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        void db.createObjectStore('learning').put(newLearning(), 'current')
        void db.createObjectStore('mentor').put({ conversations: [] }, 'current')
        void db.createObjectStore('business').put(newBusiness(), 'current')
      }
    },
    blocking(_currentVersion, _blockedVersion, event) {
      const db = event.target as IDBDatabase
      db.close()
      onChange?.()
    },
  })
}

export async function readRecord<K extends RecordName>(db: ProfileDatabase, name: K): Promise<Records[K]> {
  const current = await db.get(name, 'current')
  if (current === undefined) throw new Error('The saved profile could not be read.')
  return current as Records[K]
}

export async function updateRecord<K extends RecordName>(
  db: ProfileDatabase,
  name: K,
  transform: (record: Records[K]) => Records[K],
) {
  const tx = db.transaction(name, 'readwrite')
  const completion = tx.done
  // Observe a rollback even if the IndexedDB request fails before we can await it.
  void completion.catch(() => {})
  try {
    const stored = await tx.store.get('current') as Records[K] | undefined
    if (stored === undefined) throw new Error('The saved profile could not be read.')
    const next = transform(stored)
    if (next !== stored) await tx.store.put(next as StoreValue<ProfileSchema, K>, 'current')
    await completion
    return next
  } catch (error) {
    try { tx.abort() } catch { /* The request may already have rolled back. */ }
    await completion.catch(() => {})
    throw error
  }
}
