import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import test from 'node:test'
import { readCases } from '../fixtures.mjs'
import { buildWebpackBrowser } from '../webpack-browser.mjs'
import { parseConfig } from '../src/config.js'
import { runWebpack, webpackCases } from '../src/webpack-case.js'

test('webpack 浏览器构建包逐轮更新 JS，复用 CSS，不残留前一轮产物', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'gym-webpack-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = join(dir, 'webpack.mjs')
  await writeFile(file, await buildWebpackBrowser())
  const engine = await import(pathToFileURL(file))
  const [task] = webpackCases(readCases())
  const run = (source) => runWebpack(engine, task, parseConfig(source))
  const initial = await run(task.starter)
  assert.deepEqual(
    initial.checks.map((check) => check.pass),
    [true, false, false],
  )
  const solved = await run(task.solution)
  assert.deepEqual(
    solved.checks.map((check) => check.pass),
    [true, true, true],
  )
  const nested = await run("{ output: { filename: 'assets/[contenthash].js', cssFilename: 'style.css' } }")
  assert.ok(nested.checks.every((check) => check.pass))
  for (const { files } of nested.builds) {
    assert.equal(files.length, 2)
    assert.ok(files.some(({ path, text }) => path.startsWith('output/assets/') && text.includes('Build-Gym')))
    assert.ok(files.some(({ path, text }) => path === 'output/style.css' && text.includes('padding')))
  }
  await assert.rejects(run('{ optimization: { minimize: true } }'), /optimization/)
})
