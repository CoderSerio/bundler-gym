import { build, initialize } from 'esbuild-wasm'
import { rollup } from '@rollup/browser'
import { runEsbuild } from './esbuild-cases.js'
import { runVendor } from './rollup-case.js'
import { runRollup } from './rollup-more.js'
import { runRolldown } from './rolldown-case.js'
import { runRspack } from './rspack-case.js'
import { runWebpack } from './webpack-case.js'
import { parseConfig } from './config.js'

let ready, webpackReady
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

async function compile(task, config) {
  if (task.engine === 'esbuild') {
    await (ready ??= initWasm())
    return runEsbuild(build, task, config)
  }
  if (task.engine === 'webpack') return runWebpack(await (webpackReady ??= initWebpack()), task, config)
  if (task.engine === 'Rollup') {
    return task.id === '03' ? runVendor(rollup, config) : runRollup(rollup, task, config)
  }
  // Download only the selected compiler. Do not include threaded binaries in file:// builds.
  if (import.meta.env.MODE !== 'offline') {
    if (task.engine === 'Rolldown') {
      const { rolldown } = await import('@rolldown/browser')
      return runRolldown(rolldown, task, config)
    }
    if (task.engine === 'Rspack') return runRspack(await import('@rspack/browser'), task, config)
  }
  throw Error('当前环境无法运行此打包器。')
}

self.onmessage = async ({ data: { task, source } }) => {
  try {
    const config = parseConfig(source)
    const start = performance.now()
    const result = await compile(task, config)
    self.postMessage({ ...result, elapsed: Math.round(performance.now() - start) })
  } catch (error) {
    self.postMessage({ error: error.errors?.[0]?.text || error.message || String(error) })
  }
}
