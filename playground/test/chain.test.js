import assert from 'node:assert/strict'
import test from 'node:test'
import { configure } from '../src/chain-guest.js'
import { runChain } from '../src/chain-runner.js'

test('14 tap 可原地修改参数再返回，下一轮构建仍从原始配置开始', () => {
  function callback(chain, { isProd }) {
    if (!isProd) return
    chain.output.filename('app.js')
    chain.plugin('i18n').tap((args) => {
      args[0].filename = 'i18n.json'
      return args
    })
  }
  assert.deepEqual(configure(callback, true), { script: 'app.js', filename: 'i18n.json', prefix: 'shop.' })
  assert.deepEqual(configure(callback, false), {
    script: 'preview.js',
    filename: 'preview.json',
    prefix: 'shop.',
  })
})

test('14 无法删除预装插件或把沙箱中的其他配置和路径带进编译器', async () => {
  assert.throws(() => configure((chain) => chain.plugins.delete('i18n'), true), /i18n/)
  const invalid = (override) =>
    runChain(null, null, (isProd) => ({
      script: 'preview.js',
      filename: 'preview.json',
      prefix: 'shop.',
      ...(isProd ? override : {}),
    }))
  await assert.rejects(invalid({ script: '../app.js' }), /output.filename/)
  await assert.rejects(invalid({ filename: '/other.json' }), /插件选项 filename/)
  await assert.rejects(invalid({ prefix: ['shop.'] }), /prefix/)
  await assert.rejects(invalid({ plugins: [] }), /plugins/)
})
