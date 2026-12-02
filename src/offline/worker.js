/* global BUILD */
const worker = self
const prefix = 'venture-lab-'
const shellName = prefix + 'shell-' + BUILD.version
const packName = prefix + 'pack-' + BUILD.version
const readyMarker = '/.venture-lab-offline-ready'
const knownPaths = new Set(BUILD.files)
let downloading

async function complete(cache, paths) {
  const checks = await Promise.all(paths.map((path) => cache.match(path)))
  return checks.every(Boolean)
}

async function ready() {
  const cache = await caches.open(packName)
  return complete(cache, [...BUILD.files, readyMarker])
}

async function cachePack() {
  if (downloading) return downloading
  downloading = (async () => {
    const cache = await caches.open(packName)
    // Cache.addAll commits the requested responses as a batch.
    const shell = await caches.open(shellName)
    const missing = await Promise.all(BUILD.files.map(async (path) => {
      const cached = await shell.match(path)
      if (cached) {
        await cache.put(path, cached)
        return null
      }
      return new Request(path, { cache: 'reload' })
    }))
    await cache.addAll(missing.filter(Boolean))
    await cache.put(readyMarker, new Response('ready'))
    return ready()
  })().finally(() => { downloading = undefined })
  return downloading
}

worker.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const versionCaches = await caches.keys()
    const shell = await caches.open(shellName)
    if (!await complete(shell, BUILD.shell)) {
      await shell.addAll(BUILD.shell.map((path) => new Request(path, { cache: 'reload' })))
    }

    const previousPacks = versionCaches.filter((name) => name.startsWith(prefix + 'pack-') && name !== packName)
    for (const name of previousPacks) {
      if (await (await caches.open(name)).match(readyMarker)) {
        await cachePack()
        break
      }
    }
  })())
})

worker.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    // The previous build remains available to tabs that are still open during a reload.
    for (const type of ['shell', 'pack']) {
      const current = type === 'shell' ? shellName : packName
      const previous = names.filter((name) => name.startsWith(prefix + type + '-') && name !== current)
      await Promise.all(previous.slice(0, -1).map((name) => caches.delete(name)))
    }
    await worker.clients.claim()
  })())
})

worker.addEventListener('message', (event) => {
  if (event.data?.type === 'ACTIVATE') {
    event.waitUntil(worker.skipWaiting())
    return
  }
  const port = event.ports[0]
  if (!port) return
  if (event.data?.type !== 'STATUS' && event.data?.type !== 'DOWNLOAD') return
  const action = event.data.type === 'STATUS' ? ready() : cachePack()
  event.waitUntil(action.then((isReady) => {
    port.postMessage({ ready: isReady })
  }).catch(() => {
    port.postMessage({ error: 'The offline bundle could not be saved.' })
  }))
})

worker.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== worker.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const shell = await caches.open(shellName)
      return await shell.match('/index.html') ?? fetch(request)
    })())
    return
  }

  if (knownPaths.has(url.pathname) || url.pathname.startsWith('/assets/')) {
    event.respondWith((async () => {
      const currentPack = await (await caches.open(packName)).match(url.pathname)
      const currentShell = await (await caches.open(shellName)).match(url.pathname)
      return currentPack ?? currentShell ?? await caches.match(url.pathname) ?? fetch(request)
    })())
  }
})
