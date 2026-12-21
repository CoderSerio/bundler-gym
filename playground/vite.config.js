import { defineConfig } from 'vite-plus'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { readCases } from './fixtures.mjs'

const read = (path) => readFileSync(path, 'utf8')
const packages = JSON.parse(read('package-lock.json')).packages
const versions = {
  esbuild: packages['node_modules/esbuild-wasm'].version,
  Rollup: packages['node_modules/@rollup/browser'].version,
}
const licenses = Object.entries(packages)
  .filter(([path, value]) => path && !value.dev)
  .map(([path]) => {
    const filename = readdirSync(path).find((file) => /^license(\.md)?$/i.test(file))
    return path.slice(13) + '\n' + read(path + '/' + filename)
  })
  .join('\n\n')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')

export default defineConfig(({ mode }) => {
  const offline = mode === 'offline'
  const base = offline ? './' : '/bundler-gym/'
  // Serve compressed bytes as a binary file so Pages cannot auto-decode them twice.
  const binary = gzipSync(readFileSync('node_modules/esbuild-wasm/esbuild.wasm'), { level: 9 })
  const fileName = 'assets/esbuild-' + versions.esbuild + '.gz.bin'
  return {
    base,
    resolve: {
      alias: { '#gym-worker': resolve('src/worker.js') + (offline ? '?worker&inline' : '?worker') },
    },
    define: {
      __ESBUILD_GZIP__: JSON.stringify(
        offline ? 'data:application/octet-stream;base64,' + binary.toString('base64') : base + fileName,
      ),
    },
    worker: { format: offline ? 'iife' : 'es' },
    optimizeDeps: { exclude: ['@rollup/browser'] },
    build: offline ? { outDir: 'dist/offline', assetsInlineLimit: 25_000_000, modulePreload: false } : {},
    plugins: [
      {
        name: 'gym-materials',
        configureServer(server) {
          server.middlewares.use(base + fileName, (_req, res) => {
            res.setHeader('Content-Type', 'application/octet-stream')
            res.end(binary)
          })
        },
        generateBundle() {
          if (!offline) this.emitFile({ type: 'asset', fileName, source: binary })
        },
        transformIndexHtml(html) {
          const fixtures = JSON.stringify(readCases()).replaceAll('<', '\\u003c')
          const materials = [
            '<template id="licenses"><pre>' + licenses + '</pre></template>',
            '<script type="application/json" id="fixtures">' + fixtures + '</script>',
            '<script type="application/json" id="versions">' + JSON.stringify(versions) + '</script>',
          ]
          return html.replace('<!-- gym-data -->', () => materials.join('\n'))
        },
      },
    ],
  }
})
