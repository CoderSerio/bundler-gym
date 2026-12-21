import { build, initialize } from 'esbuild-wasm'
import { rollup } from '@rollup/browser'
import { runEsbuild } from './esbuild-cases.js'
import { runVendor } from './rollup-case.js'
import { runRollup } from './rollup-more.js'
import { runRolldown } from './rolldown-case.js'
import { runRspack } from './rspack-case.js'
import { runWebpack } from './webpack-case.js'
import { parseConfig } from './config.js'

const runners = new Map()
async function decompress(url) {
  const response = await fetch(url)
  if (!response.ok) throw Error('无法加载打包器，请检查网络连接后重试。')
  return response.body.pipeThrough(new DecompressionStream('gzip'))
}

async function initWebpack() {
  const stream = await decompress(__WEBPACK_GZIP__)
  const blob = await new Response(stream, { headers: { 'Content-Type': 'text/javascript' } }).blob()
  const url = URL.createObjectURL(blob)
  try {
    return await import(/* @vite-ignore */ url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function initWasm() {
  const stream = await decompress(__ESBUILD_GZIP__)
  const wasmModule = await WebAssembly.compileStreaming(
    new Response(stream, { headers: { 'Content-Type': 'application/wasm' } }),
  )
  await initialize({ wasmModule, worker: false })
}

// Keep completed imports alive across language changes. The worker handles one
// build at a time, and each compilation still gets its own inputs and outputs.
async function load(engine) {
  if (engine === 'esbuild') {
    await initWasm()
    return (task, config) => runEsbuild(build, task, config)
  }
  if (engine === 'webpack') {
    const webpack = await initWebpack()
    return (task, config) => runWebpack(webpack, task, config)
  }
  if (engine === 'Rollup') {
    return (task, config) => (task.id === '03' ? runVendor(rollup, config) : runRollup(rollup, task, config))
  }
  // Threaded WASM packages are unavailable in a file:// build.
  if (import.meta.env.MODE !== 'offline') {
    if (engine === 'Rolldown') {
      const { rolldown } = await import('@rolldown/browser')
      return (task, config) => runRolldown(rolldown, task, config)
    }
    if (engine === 'Rspack') {
      const rspack = await import('@rspack/browser')
      return (task, config) => runRspack(rspack, task, config)
    }
  }
  throw Error('当前环境无法运行此打包器。')
}

self.onmessage = async ({ data: { task, source } }) => {
  let loading = false
  try {
    const config = parseConfig(source)
    const { engine } = task
    if (!runners.has(engine)) {
      loading = true
      runners.set(engine, await load(engine))
      loading = false
    }
    self.postMessage({ phase: 'building' })
    const start = performance.now()
    const result = await runners.get(engine)(task, config)
    self.postMessage({ ...result, elapsed: Math.round(performance.now() - start) })
  } catch (error) {
    self.postMessage({ error: error.errors?.[0]?.text || error.message || String(error), restart: loading })
  }
}
