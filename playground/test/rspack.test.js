import assert from 'node:assert/strict'
import test from 'node:test'
import { readCases } from '../fixtures.mjs'
import { rspackCases, runRspack } from '../src/rspack-case.js'

// The actual WASM compiler runs inside a cross-origin isolated browser worker.
// Invalid options must fail before touching its shared virtual file system.
test('Rspack 拦截自定义目录和题外选项，只在哈希长度占位符里允许冒号', async () => {
  const [basic, cache] = rspackCases(readCases())
  const check = (task, config) => runRspack({ builtinMemFs: {} }, task, config)
  await assert.rejects(check(cache, { output: { path: '/other' } }), /path/)
  await assert.rejects(check(cache, { output: { cssFilename: '../[contenthash:8].css' } }), /output/)
  await assert.rejects(check(cache, { output: { filename: 'x:[contenthash:8].js' } }), /output/)
  await assert.rejects(check(cache, { output: { filename: 'foo.js?cache=1.js' } }), /文件路径/)
  await assert.rejects(check(cache, { optimization: { minimize: true } }), /optimization/)
  await assert.rejects(check(basic, { optimization: { minimize: 'true' } }), /minimize/)
  await assert.rejects(check(basic, { plugins: [] }), /plugins/)
})
