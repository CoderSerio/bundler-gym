import { build, initialize } from 'esbuild-wasm'
import { rollup } from '@rollup/browser'
import { esbuildCases, runEsbuild } from './esbuild-cases.js'
import { vendor, runVendor } from './rollup-case.js'
import { parseConfig } from './config.js'

let ready
async function initWasm() {
  const response = await fetch(__ESBUILD_GZIP__)
  if (!response.ok) throw Error('无法加载 esbuild，请检查网络连接后重试。')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const wasmModule = await WebAssembly.compileStreaming(
    new Response(stream, { headers: { 'Content-Type': 'application/wasm' } }),
  )
  await initialize({ wasmModule, worker: false })
}
self.onmessage = async ({ data: { id, source, fixtures } }) => {
  try {
    const config = parseConfig(source)
    const start = performance.now()
    let result
    if (id === vendor.id) {
      result = await runVendor(rollup, config)
    } else {
      await (ready ??= initWasm())
      const task = esbuildCases(fixtures).find((item) => item.id === id)
      result = await runEsbuild(build, task, config)
    }
    self.postMessage({ ...result, elapsed: Math.round(performance.now() - start) })
  } catch (error) {
    self.postMessage({ error: error.errors?.[0]?.text || error.message || String(error) })
  }
}
