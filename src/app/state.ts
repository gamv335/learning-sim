import { useCallback, useEffect, useRef, useState } from 'react'
import { readRecord, updateRecord } from '../storage/profile'
import type { ProfileDatabase, ProfileRecord, RecordName } from '../storage/profile'
import { htmlPreview } from './environment'

type RecordValue<K extends RecordName> = ProfileRecord<K>
export type Update<K extends RecordName> = (change: (record: RecordValue<K>) => RecordValue<K>) => Promise<RecordValue<K>>

export function useRecord<K extends RecordName>(db: ProfileDatabase, name: K, initial: RecordValue<K>) {
  const [record, setRecord] = useState(initial)
  const [readError, setReadError] = useState(false)
  const outgoing = useRef<BroadcastChannel>(null)
  const writeRevision = useRef(0)

  useEffect(() => {
    let active = true
    const channel = !htmlPreview && typeof BroadcastChannel !== 'undefined'
      ? new BroadcastChannel('venture-lab-profile') : null
    outgoing.current = channel
    const refresh = () => {
      const revision = writeRevision.current
      void readRecord(db, name).then((current) => {
        if (active && writeRevision.current === revision) {
          setRecord(current)
          setReadError(false)
        }
      }).catch(() => { if (active) setReadError(true) })
    }

    if (channel) channel.onmessage = ({ data }) => { if (data === name) refresh() }
    window.addEventListener('focus', refresh)
    return () => {
      active = false
      channel?.close()
      window.removeEventListener('focus', refresh)
    }
  }, [db, name])

  const update: Update<K> = useCallback(async (change) => {
    let changed = false
    const next = await updateRecord(db, name, (stored) => {
      const next = change(stored)
      changed = next !== stored
      return next
    })
    writeRevision.current += 1
    setRecord(next)
    setReadError(false)
    if (changed) outgoing.current?.postMessage(name)
    return next
  }, [db, name])
  return { record, update, readError }
}

const saved = htmlPreview ? 'Saved for this preview' : 'Saved on this device'

interface Draft {
  value: string
  status: 'Saving…' | typeof saved | 'Save failed'
  persist: () => Promise<unknown>
  job?: Promise<void>
}

export function useDrafts() {
  const active = useRef(new Map<string, Draft>())
  const [, rerender] = useState(0)

  function save(key: string, value: string, persist: () => Promise<unknown>) {
    const draft: Draft = { value, persist, status: 'Saving…' }
    active.current.set(key, draft)
    rerender((revision) => revision + 1)
    draft.job = Promise.resolve().then(persist).then(
      () => { draft.status = saved },
      () => { draft.status = 'Save failed' },
    ).then(() => {
      draft.job = undefined
      if (active.current.get(key) === draft) rerender((revision) => revision + 1)
    })
    return draft.job
  }

  function get(key: string, stored = '') {
    const draft = active.current.get(key)
    return {
      value: draft && draft.status !== saved ? draft.value : stored,
      status: draft?.status ?? (stored ? saved : ''),
      retry: draft?.status === 'Save failed' ? () => save(key, draft.value, draft.persist) : undefined,
    }
  }

  async function flush() {
    let pending = [...active.current.values()].flatMap(({ job }) => job ? [job] : [])
    while (pending.length) {
      await Promise.all(pending)
      pending = [...active.current.values()].flatMap(({ job }) => job ? [job] : [])
    }
    return ![...active.current.values()].some(({ status }) => status === 'Save failed')
  }

  function discard(prefix: string) {
    for (const key of active.current.keys()) {
      if (key.startsWith(prefix)) active.current.delete(key)
    }
    rerender((revision) => revision + 1)
  }

  return { get, save, flush, discard }
}

export type Drafts = ReturnType<typeof useDrafts>
