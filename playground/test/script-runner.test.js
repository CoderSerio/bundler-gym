import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildWebpackBrowser } from '../webpack-browser.mjs'
import { buildPluginGuest } from '../plugin-guest.mjs'
import { makeScriptRunner } from '../src/script-runner.js'
import { pluginCases } from '../src/plugin-cases.js'
import { chainCases } from '../src/chain-case.js'

const [manifest, translations, chain] = [...pluginCases(), ...chainCases()].filter(
  (task) => task.engine === 'webpack',
)
let run
before(async () => {
  const dir = await mkdtemp(join(tmpdir(), 'gym-plugins-'))
  try {
    const file = join(dir, 'webpack.mjs')
    await writeFile(file, await buildWebpackBrowser())
    const engine = await import(pathToFileURL(file))
    const runner = await makeScriptRunner(await buildPluginGuest())
    run = (task, source) => runner(engine, task, source)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

async function checks(task, source) {
  return (await run(task, source)).checks.map((check) => check.pass)
}

test('12 读取真实的产物名，每轮传入不同的插件选项', async () => {
  assert.deepEqual(await checks(manifest, manifest.starter), [false, false, false])
  const fixed = manifest.solution.replace(
    'this.filename = options.filename',
    "this.filename = 'manifest.json'",
  )
  assert.deepEqual(await checks(manifest, fixed), [true, true, false])
  const answer = manifest.solution.replace('Object.keys(assets)', 'compilation.getAssets().map(a => a.name)')
  const result = await run(manifest, answer)
  assert.ok(result.checks.every((check) => check.pass))
  const { files } = result.builds[1]
  assert.deepEqual(
    JSON.parse(files.find((f) => f.path === 'output/assets.json').text),
    files
      .filter((f) => !f.path.endsWith('.json'))
      .map((f) => f.path.slice(7))
      .sort(),
  )
  await assert.rejects(
    run(
      manifest,
      manifest.solution.replace('this.filename = options.filename', "this.filename = '../escape.json'"),
    ),
    /根目录/,
  )
})

test('13 解析生成的脚本，排除对象方法、相似文本和非字符串，跨异步分包合并', async () => {
  assert.deepEqual(await checks(translations, translations.starter), [false, false, false])
  const onlyEntry = translations.solution.replace("file.endsWith('.js')", "file === 'index.js'")
  assert.deepEqual(await checks(translations, onlyEntry), [true, true, false])
  const result = await run(translations, translations.solution)
  assert.ok(result.checks.every((check) => check.pass))
  const json = result.builds.map((build) =>
    JSON.parse(build.files.find((f) => f.path === 'output/i18n.keys.json').text),
  )
  assert.deepEqual(json, [
    ['cart.add', 'shop.title'],
    ['cart.add', 'checkout.title', 'payment.title', 'payment.total'],
  ])
})

test('14 执行链式回调，分别检查开发、生产和已配置的前缀', async () => {
  assert.deepEqual(await checks(chain, chain.starter), [true, false, true])
  assert.deepEqual(await checks(chain, chain.solution.replace('...options, ', '')), [true, true, false])
  assert.deepEqual(await checks(chain, chain.solution.replace('if (!isProd) return', '')), [
    false,
    true,
    true,
  ])
  assert.deepEqual(await checks(chain, chain.solution), [true, true, true])
})

test('手写代码无法直接访问宿主，每轮运行独立，日志按顺序收集', async () => {
  const { logs } = await run(
    manifest,
    `export default class Plugin {
    apply() {
      console.log(typeof self, typeof fetch, typeof process,typeof postMessage, typeof globalThis.seen)
      globalThis.seen = true
    }
  }`,
  )
  assert.deepEqual(logs, Array(2).fill('undefined undefined undefined undefined undefined'))
  await assert.rejects(run(manifest, "import dep from 'external'"), /不能导入/)
})

test('插件回调报错可定位，循环被中断后仍能重新构建', async () => {
  await assert.rejects(run(manifest, 'export default class Bad {\n broken( }'), /第 2 行/)
  const broken = manifest.solution.replace(
    'const files = Object.keys(assets).sort()',
    "throw Error('示例错误')",
  )
  await assert.rejects(run(manifest, broken), /第 \d+ 行 · 示例错误/)
  await assert.rejects(run(manifest, 'export default class Plugin {apply() {while (true) {}}}'), /执行超时/)
  assert.deepEqual(await checks(manifest, manifest.solution), [true, true, true])
})
