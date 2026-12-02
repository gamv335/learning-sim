import { readFile, readdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'

const types: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
}

export async function serveBuild() {
  const root = resolve('dist')
  const worker = await readFile(resolve(root, 'sw.js'), 'utf8')
  const learnAsset = (await readdir(resolve(root, 'assets'))).find((name) => name.startsWith('Learn-'))
  let secondVersion = false
  let failDownload = false

  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://127.0.0.1')
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname))
    if (!file.startsWith(root + sep)) {
      response.writeHead(404).end()
      return
    }
    if (failDownload && pathname === '/assets/' + learnAsset) {
      response.writeHead(503).end()
      return
    }
    try {
      let content: Buffer | string
      if (pathname === '/sw.js') {
        content = secondVersion ? worker.replace(/"version":"([^"]+)"/, '"version":"$1-update"') : worker
      } else {
        content = await readFile(file)
      }
      response.writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      }).end(content)
    } catch {
      response.writeHead(404).end()
    }
  })

  await new Promise<void>((fulfil, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', fulfil)
  })
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('The test preview did not start.')

  return {
    url: 'http://127.0.0.1:' + address.port,
    setDownloadFailure(value: boolean) { failDownload = value },
    releaseUpdate() { secondVersion = true },
    async close() {
      server.closeAllConnections()
      await new Promise<void>((fulfil, reject) => server.close((error) => error ? reject(error) : fulfil()))
    },
  }
}
