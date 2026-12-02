import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import type { Plugin, ResolvedConfig } from 'vite'

function offlineWorker(): Plugin {
  let config: ResolvedConfig
  return {
    name: 'venture-lab-offline',
    apply: 'build',
    configResolved(resolved) { config = resolved },
    async closeBundle() {
      const output = resolve(config.root, config.build.outDir)
      const entries = await readdir(output, { recursive: true, withFileTypes: true })
      const files = entries.filter((entry) => entry.isFile() && entry.name !== 'sw.js')
        .map((entry) => resolve(entry.parentPath, entry.name).slice(output.length)).sort()
      const html = await readFile(output + '/index.html', 'utf8')
      const worker = await readFile(new URL('./src/offline/worker.js', import.meta.url), 'utf8')
      const shell = [...new Set([
        '/index.html',
        '/images/workshop.jpg',
        ...Array.from(html.matchAll(/(?:src|href)="(\/[^"]+)"/g), (match) => match[1]),
        ...files.filter((file) => file.endsWith('.woff2')),
      ])]
      const digest = createHash('sha256').update(worker)
      for (const path of files) digest.update(path).update(await readFile(output + path))
      const build = { version: digest.digest('hex').slice(0, 16), shell, files }
      await writeFile(output + '/sw.js', 'const BUILD = ' + JSON.stringify(build) + '\n' + worker)
    },
  }
}

export default defineConfig({
  plugins: [react(), offlineWorker()],
  test: { include: ['tests/*.test.ts'] },
})
