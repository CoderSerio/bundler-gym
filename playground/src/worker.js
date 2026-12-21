import { build, initialize } from 'esbuild-wasm'
import { rollup } from '@rollup/browser'
import { runEsbuild } from './esbuild-cases.js'
import { runVendor } from './rollup-case.js'
import { runRollup } from './rollup-more.js'
import { runRolldown } from './rolldown-case.js'
import { runRspack } from './rspack-case.js'
import { runWebpack } from './webpack-case.js'
import { runModern } from './modern-cases.js'
import { runRuntime } from './runtime-cases.js'
import { runAdvanced } from './advanced-cases.js'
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

// Keep completed imports alive across bundler changes. The worker handles one
// build at a time, and each compilation still gets its own inputs and outputs.
async function load(engine) {
  if (engine === 'esbuild') {
    await initWasm()
    return build
  }
  if (engine === 'webpack') return initWebpack()
  if (engine === 'Rollup') return rollup
  // Threaded WASM packages are unavailable in a file:// build.
  if (import.meta.env.MODE !== 'offline') {
    if (engine === 'Rolldown') return (await import('@rolldown/browser')).rolldown
    if (engine === 'Rspack') return import('@rspack/browser')
  }
  throw Error('当前环境无法运行此打包器。')
}

async function initScripts() {
  const [{ makeScriptRunner }, helpers] = await Promise.all([
    import('./script-runner.js'),
    decompress(__GUEST_GZIP__).then((stream) => new Response(stream).text()),
  ])
  return makeScriptRunner(helpers)
}

const basics = {
  esbuild: runEsbuild,
  webpack: runWebpack,
  Rollup: (engine, task, config) =>
    task.id === '03' ? runVendor(engine, config) : runRollup(engine, task, config),
  Rolldown: runRolldown,
  Rspack: runRspack,
}
const exerciseGroups = { modern: runModern, runtime: runRuntime, advanced: runAdvanced }

self.onmessage = async ({ data: { task, source } }) => {
  let loading = false
  try {
    const scripts = task.group === 'scripts'
    const config = scripts ? source : parseConfig(source)
    const { engine } = task
    if (!runners.has(engine)) {
      loading = true
      runners.set(engine, await load(engine))
      loading = false
    }
    if (scripts && !runners.has('scripts')) {
      loading = true
      runners.set('scripts', await initScripts())
      loading = false
    }
    self.postMessage({ phase: 'building' })
    const start = performance.now()
    const run = scripts
      ? runners.get('scripts')
      : task.group === 'basics'
        ? basics[engine]
        : exerciseGroups[task.group]
    const result = await run(runners.get(engine), task, config)
    self.postMessage({ ...result, elapsed: Math.round(performance.now() - start) })
  } catch (error) {
    self.postMessage({
      error: error.errors?.[0]?.text || error.message || String(error),
      restart: loading,
      logs: error.logs,
    })
  }
}
