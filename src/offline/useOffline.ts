import { useEffect, useRef, useState } from 'react'
import { htmlPreview } from '../app/environment'

type Download = 'checking' | 'available' | 'downloading' | 'ready' | 'error' | 'unsupported'
type WorkerCommand = 'STATUS' | 'DOWNLOAD'

function ask(worker: ServiceWorker, type: WorkerCommand) {
  return new Promise<boolean>((resolve, reject) => {
    const channel = new MessageChannel()
    const timeout = window.setTimeout(() => {
      channel.port1.close()
      reject(new Error('The offline download did not respond.'))
    }, 45_000)
    channel.port1.onmessage = ({ data }) => {
      window.clearTimeout(timeout)
      channel.port1.close()
      if (data.error) reject(new Error(data.error))
      else resolve(data.ready)
    }
    worker.postMessage({ type }, [channel.port2])
  })
}

export function useOffline() {
  const workerApi = import.meta.env.PROD && !htmlPreview ? navigator.serviceWorker : undefined
  const [online, setOnline] = useState(navigator.onLine)
  const [download, setDownload] = useState<Download>(workerApi ? 'checking' : 'unsupported')
  const [registrationAttempt, setRegistrationAttempt] = useState(0)
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null)
  const [updateError, setUpdateError] = useState('')
  const [updating, setUpdating] = useState(false)
  const registration = useRef<ServiceWorkerRegistration | null>(null)
  const requestedReload = useRef(false)
  const updateTimeout = useRef<number | undefined>(undefined)

  useEffect(() => {
    const connection = () => setOnline(navigator.onLine)
    window.addEventListener('online', connection)
    window.addEventListener('offline', connection)
    return () => {
      window.removeEventListener('online', connection)
      window.removeEventListener('offline', connection)
    }
  }, [])

  useEffect(() => {
    if (!workerApi) return
    let active = true

    const inspect = () => {
      if (!active || !workerApi.controller) return
      void ask(workerApi.controller, 'STATUS').then((ready) => {
        if (active) setDownload((current) => current === 'downloading' ? current : ready ? 'ready' : 'available')
      }).catch(() => { if (active) setDownload('error') })
    }

    const controllerChanged = () => {
      if (requestedReload.current) location.reload()
      else {
        setWaiting(registration.current?.waiting ?? null)
        inspect()
      }
    }

    const updateFound = () => {
      const candidate = registration.current?.installing
      if (!candidate) return
      const observe = () => {
        if (!active) return
        setWaiting(registration.current?.waiting ?? null)
        if (candidate.state === 'redundant' && !workerApi.controller) setDownload('error')
      }
      candidate.addEventListener('statechange', observe)
      observe()
    }

    const checkForUpdate = () => {
      if (navigator.onLine && registration.current) void registration.current.update().catch(() => {})
    }

    workerApi.addEventListener('controllerchange', controllerChanged)
    window.addEventListener('focus', checkForUpdate)
    void workerApi.register('/sw.js', { updateViaCache: 'none' }).then((registered) => {
      if (!active) return
      registration.current = registered
      registered.addEventListener('updatefound', updateFound)
      setWaiting(registered.waiting)
      updateFound()
      inspect()
      return workerApi.ready.then(() => { inspect() })
    }).catch(() => { if (active) setDownload('error') })

    return () => {
      active = false
      window.clearTimeout(updateTimeout.current)
      registration.current?.removeEventListener('updatefound', updateFound)
      workerApi.removeEventListener('controllerchange', controllerChanged)
      window.removeEventListener('focus', checkForUpdate)
    }
  }, [workerApi, registrationAttempt])

  async function downloadAll() {
    setDownload('downloading')
    const worker = workerApi?.controller
    if (!worker) {
      setDownload('checking')
      setRegistrationAttempt((previous) => previous + 1)
      return
    }
    try {
      setDownload(await ask(worker, 'DOWNLOAD') ? 'ready' : 'error')
    } catch {
      setDownload('error')
    }
  }

  async function applyUpdate(flush: () => Promise<boolean>) {
    if (!waiting || updating) return
    setUpdateError('')
    setUpdating(true)
    if (!await flush()) {
      setUpdateError('Some drafts could not be saved. Retry those saves before updating.')
      setUpdating(false)
      return
    }
    requestedReload.current = true
    try {
      waiting.postMessage({ type: 'ACTIVATE' })
    } catch {
      requestedReload.current = false
      setUpdating(false)
      setUpdateError('The update could not be applied. Try again.')
      return
    }
    updateTimeout.current = window.setTimeout(() => {
      requestedReload.current = false
      setUpdating(false)
      setUpdateError('The update is taking longer than expected. Try again.')
    }, 15_000)
  }

  return { online, download, downloadAll, waiting, applyUpdate, updateError, updating }
}

export type OfflineState = ReturnType<typeof useOffline>
