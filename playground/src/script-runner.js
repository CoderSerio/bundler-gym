import variant from '@jitl/quickjs-singlefile-browser-release-sync'
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core'
import { runPlugin } from './plugin-judge.js'
import { runChain } from './chain-runner.js'

function explain(error, filename) {
  const message = String(error?.message ?? error).slice(0, 340)
  if (message.includes('interrupted')) return Error('执行超时，请检查循环或递归是否有终止条件。')
  if (/out of memory/i.test(message)) return Error('代码超出练习的内存限制。')
  if (message.includes('could not load module')) return Error('本题不能导入外部模块。请使用题目提供的 API。')
  const line = String(error?.stack)
    .split(filename + ':')[1]
    ?.match(/^\d+/)?.[0]
  return Error((line ? '第 ' + line + ' 行 · ' : '') + message)
}

function openSession(QuickJS, helpers, task, source, logs) {
  const vm = QuickJS.newContext()
  vm.runtime.setMemoryLimit(16 * 1024 * 1024)
  vm.runtime.setMaxStackSize(512 * 1024)
  let deadline = Date.now() + 1200
  vm.runtime.setInterruptHandler(() => Date.now() > deadline)
  const handles = []
  function keep(handle) {
    handles.push(handle)
    return handle
  }
  function close() {
    for (const handle of handles.reverse()) handle.dispose()
    vm.dispose()
  }
  try {
    const dispatch = keep(
      vm.unwrapResult(vm.evalCode(helpers + '\nGym.createSession()', 'gym.js', { type: 'global' })),
    )
    const exports = keep(vm.unwrapResult(vm.evalCode(source, task.filename, { type: 'module' })))
    const answer = keep(vm.getProp(exports, 'default'))
    if (vm.typeof(answer) !== 'function')
      throw Error(
        task.id === '14'
          ? '请用 export default 导出同步的 bundlerChain 函数。'
          : '请用 export default 导出插件类。',
      )
    return {
      close,
      call(action, args = {}) {
        deadline = Date.now() + 1000
        const input = vm.newString(JSON.stringify({ action, ...args }))
        try {
          const result = vm.unwrapResult(vm.callFunction(dispatch, vm.undefined, answer, input))
          const text = result.consume((value) => {
            if (vm.typeof(value) !== 'string') throw Error('回调没有返回有效数据。')
            return vm.getString(value)
          })
          if (text.length > 65536) throw Error('插件返回的数据过长，请只生成题目要求的清单。')
          const response = JSON.parse(text)
          if (Array.isArray(response?.logs)) {
            for (const line of response.logs)
              if (logs.length < 20 && typeof line === 'string') logs.push(line.slice(0, 400))
          }
          return response?.value
        } catch (error) {
          // Rspack may wrap hook errors in its own stack. Keep the line from the submitted module.
          this.failure = explain(error, task.filename)
          throw this.failure
        } finally {
          input.dispose()
        }
      },
    }
  } catch (error) {
    close()
    throw explain(error, task.filename)
  }
}

// Only validated text assets can make the return trip to the real compilation.
function attachPlugin(session, options, engine) {
  const name = 'GymPlugin'
  let emitted = false
  return {
    usedParser: false,
    apply(compiler) {
      const api = compiler.webpack
      session.call('apply', { options, engine, summarize: api.Compilation.PROCESS_ASSETS_STAGE_SUMMARIZE })
      compiler.hooks.thisCompilation.tap(name, (compilation) => {
        const stages = session.call('compilation')
        if (!Array.isArray(stages) || stages.length > 8) throw Error('请检查 processAssets 钩子。')
        stages.forEach((stage, index) => {
          if (!Number.isInteger(stage) || Math.abs(stage) > 10000)
            throw Error('请检查 processAssets 的 stage。')
          compilation.hooks.processAssets.tap({ name, stage }, () => {
            const files = compilation
              .getAssets()
              .map(({ name, source }) => ({ name, text: source.source().toString() }))
            const result = session.call('process', { index, files })
            if (!Array.isArray(result?.emitted)) throw Error('请用 emitAsset 输出清单。')
            this.usedParser ||= result.usedParser === true
            for (const { name: filename, text } of result.emitted) {
              if (emitted) throw Error('本题只需要一份 JSON 清单。')
              if (
                typeof filename !== 'string' ||
                !/^[\w.-]{1,100}\.json$/.test(filename) ||
                typeof text !== 'string' ||
                text.length > 16384
              )
                throw Error('请输出一个位于 output/ 根目录的小型 .json 文件。')
              compilation.emitAsset(filename, new api.sources.RawSource(text))
              emitted = true
            }
          })
        })
      })
    },
  }
}

// Keep the WASM engine warm, but never share globals or plugin state between builds.
export async function makeScriptRunner(helpers) {
  const QuickJS = await newQuickJSWASMModuleFromVariant(variant)
  return async function run(module, task, source) {
    if (source.length > 16384) throw Error('请将本题代码控制在 16,384 个字符以内。')
    const sessions = []
    const logs = []
    function create() {
      const session = openSession(QuickJS, helpers, task, source, logs)
      sessions.push(session)
      return session
    }
    try {
      const result =
        task.id === '14'
          ? await runChain(module, task, (isProd) => create().call('chain', { isProd }))
          : await runPlugin(module, task, (options) => attachPlugin(create(), options, task.engine))
      return { ...result, logs }
    } catch (error) {
      const failure = sessions.find((session) => session.failure)?.failure ?? error
      throw Object.assign(Error(String(failure?.message || failure).slice(0, 500)), { logs })
    } finally {
      for (const session of sessions) session.close()
    }
  }
}
