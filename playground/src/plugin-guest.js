import * as parser from 'acorn'
import * as walk from 'acorn-walk'
import { configure } from './chain-guest.js'

// This file runs entirely inside the guest VM. No native compiler object,
// filesystem handle or host JS callback crosses the VM boundary.
class RawSource {
  constructor(text) {
    if (typeof text !== 'string') throw Error('RawSource 需要字符串，可以先用 JSON.stringify。')
    this.text = text
  }
  source() {
    return this.text
  }
}

function tapList() {
  const taps = []
  function tap(options, fn) {
    const name = typeof options === 'string' ? options : options?.name
    if (!name || typeof name !== 'string' || typeof fn !== 'function')
      throw Error('tap 需要插件名和一个同步回调函数。')
    if (taps.length >= 8) throw Error('每个钩子最多注册 8 个回调。')
    taps.push({ stage: options.stage ?? 0, fn })
  }
  return { taps, hook: { tap } }
}

function sync(result) {
  if (result?.then) throw Error('本题只支持同步插件和回调。')
}

export function createSession() {
  const logs = []
  const log = (...args) => {
    if (logs.length < 20)
      logs.push(
        args
          .map((x) => {
            if (typeof x !== 'object') return String(x)
            try {
              return JSON.stringify(x)
            } catch {
              return String(x)
            }
          })
          .join(' ')
          .slice(0, 400),
      )
  }
  globalThis.console = { log, info: log, warn: log, error: log }
  let usedParser = false
  globalThis.walk = walk
  globalThis.acorn = {
    ...parser,
    parse(...args) {
      const ast = parser.parse(...args)
      usedParser = true
      return ast
    },
  }

  const setup = tapList()
  const processing = tapList()
  let assets, emitted
  const compilation = {
    hooks: { processAssets: processing.hook },
    get assets() {
      return assets
    },
    getAssets() {
      return Object.entries(assets).map(([name, source]) => ({ name, source }))
    },
    getAsset(name) {
      if (assets[name]) return { name, source: assets[name] }
    },
    emitAsset(name, source) {
      if (!emitted) throw Error('请在 processAssets 回调内生成清单。')
      if (!(source instanceof RawSource)) throw Error('请用 new RawSource(text) 包装清单内容。')
      if (emitted.length) throw Error('本题只需要生成一份 JSON 清单。')
      emitted.push({ name, text: source.source() })
    },
  }
  const actions = {
    chain: (callback, { isProd }) => configure(callback, isProd),
    apply(Plugin, { options, engine, summarize }) {
      if (typeof Plugin.prototype?.apply !== 'function')
        throw Error('请默认导出包含 apply(compiler) 方法的插件类。')
      const api = { sources: { RawSource }, Compilation: { PROCESS_ASSETS_STAGE_SUMMARIZE: summarize } }
      const compiler = { hooks: { thisCompilation: setup.hook }, webpack: api }
      if (engine === 'Rspack') compiler.rspack = api
      sync(new Plugin(options).apply(compiler))
    },
    compilation() {
      for (const { fn } of setup.taps) sync(fn(compilation))
      return processing.taps.map((tap) => tap.stage)
    },
    process(_, { index, files }) {
      assets = Object.fromEntries(files.map(({ name, text }) => [name, new RawSource(text)]))
      emitted = []
      sync(processing.taps[index].fn(assets))
      return { emitted, usedParser }
    },
  }
  return (answer, input) => {
    const data = JSON.parse(input)
    const value = actions[data.action](answer, data)
    return JSON.stringify({ value, logs: logs.splice(0) })
  }
}
