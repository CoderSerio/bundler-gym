import { defineConfig } from 'vite-plus'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { buildWebpackBrowser } from './webpack-browser.mjs'
import { buildPluginGuest } from './plugin-guest.mjs'
import { readCases } from './fixtures.mjs'

const read = (path) => readFileSync(path, 'utf8')
const packages = JSON.parse(read('package-lock.json')).packages
const versions = {
  esbuild: packages['node_modules/esbuild-wasm'].version,
  Rolldown: packages['node_modules/@rolldown/browser'].version,
  Rspack: packages['node_modules/@rspack/browser'].version,
  webpack: packages['node_modules/webpack'].version,
  Rollup: packages['node_modules/@rollup/browser'].version,
}
const licenses = Object.entries(packages)
  .filter(([path, value]) => path && !value.dev)
  .map(([path, value]) => {
    const files = readdirSync(path).filter((file) => /^(?:third-party-)?license(\.md|\.txt)?$/i.test(file))
    const notices = files.map((file) => read(path + '/' + file))
    if (path === 'node_modules/@rspack/browser') {
      for (const name of readdirSync(path + '/dist').filter((name) => name.endsWith('.LICENSE.txt'))) {
        notices.push(read(path + '/dist/' + name))
      }
    }
    // Some packages only declare their SPDX license in the npm manifest.
    return path.slice(13) + '\n' + (notices.join('\n') || value.license)
  })
  .join('\n\n')

const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

export default defineConfig(async ({ mode }) => {
  const offline = mode === 'offline'
  const base = offline ? './' : '/bundler-gym/'
  // Serve compressed bytes as a binary file so Pages cannot auto-decode them twice.
  const assets = new Map([['licenses.txt', Buffer.from(licenses)]])
  function compressed(name, raw) {
    const bytes = gzipSync(raw, { level: 9 })
    if (offline) return JSON.stringify('data:application/octet-stream;base64,' + bytes.toString('base64'))
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 10)
    const file = 'assets/' + name + '-' + hash + '.gz.bin'
    assets.set(file, bytes)
    return JSON.stringify(base + file)
  }
  return {
    base,
    server: { headers },
    preview: { headers },
    publicDir: offline ? false : 'public',
    resolve: {
      alias: { '#gym-worker': resolve('src/worker.js') + (offline ? '?worker&inline' : '?worker') },
    },
    define: {
      __ESBUILD_GZIP__: compressed('esbuild', readFileSync('node_modules/esbuild-wasm/esbuild.wasm')),
      __GUEST_GZIP__: compressed('plugin-helpers', await buildPluginGuest()),
      __WEBPACK_GZIP__: compressed('webpack', await buildWebpackBrowser()),
    },
    worker: { format: offline ? 'iife' : 'es' },
    optimizeDeps: { exclude: ['@rollup/browser', '@rolldown/browser', '@rspack/browser'] },
    build: offline ? { outDir: 'dist/offline', assetsInlineLimit: 25_000_000, modulePreload: false } : {},
    plugins: [
      {
        name: 'gym-materials',
        configureServer(server) {
          for (const [file, bytes] of assets) {
            server.middlewares.use(base + file, (_req, res) => {
              res.setHeader(
                'Content-Type',
                file.endsWith('.txt') ? 'text/plain; charset=utf-8' : 'application/octet-stream',
              )
              res.end(bytes)
            })
          }
        },
        generateBundle() {
          if (!offline)
            for (const [fileName, source] of assets) this.emitFile({ type: 'asset', fileName, source })
        },
        transformIndexHtml(html) {
          const fixtures = JSON.stringify(readCases()).replaceAll('<', '\\u003c')
          const materials = [
            offline
              ? '<template id="licenses"><pre>' +
                licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
                '</pre></template>'
              : '',
            '<script type="application/json" id="fixtures">' + fixtures + '</script>',
            '<script type="application/json" id="versions">' + JSON.stringify(versions) + '</script>',
          ]
          return html.replace('<!-- gym-data -->', () => materials.join('\n'))
        },
      },
    ],
  }
})
