import { verdict } from './judge.js'
import { entry, outputDir } from './paths.js'
import { compile } from './runtime-cases.js'

// Preserve the original output even if the answer contains malformed JSON.
function readList(build, filename) {
  const json = build.files.filter(({ path }) => path.endsWith('.json'))
  const file = json.find(({ path }) => path === outputDir + '/' + filename)
  if (!file) return { error: '未生成 ' + filename }
  if (json.length !== 1) return { error: '只需生成 ' + filename + ' 一份清单' }
  let list
  try {
    list = JSON.parse(file.text)
  } catch {
    return { error: filename + ' 不是有效的 JSON' }
  }
  if (!Array.isArray(list) || !list.every((item) => typeof item === 'string'))
    return { error: filename + ' 应为字符串数组' }
  return { list }
}

function compare({ list, error }, expected) {
  if (error) return verdict(false, error)
  const missing = expected.filter((item) => !list.includes(item))
  if (missing.length) return verdict(false, '缺少 ' + missing.join('、'))
  const extra = list.find((item) => !expected.includes(item))
  if (extra !== undefined) return verdict(false, '多收集了 ' + JSON.stringify(extra).slice(0, 60))
  if (list.length !== expected.length) return verdict(false, '清单存在重复项，请先去重')
  if (!list.every((item, i) => item === expected[i])) return verdict(false, '请按字符串升序排列')
  return verdict(true, list.join(' · '))
}

const assetNames = (build) =>
  build.files
    .filter(({ path }) => /\.(js|css)$/.test(path))
    .map(({ path }) => path.slice(outputDir.length + 1))
    .sort()

async function manifest(module, files, makePlugin) {
  const first = await compile(
    module,
    files,
    {
      mode: 'none',
      output: { cssFilename: '[name].css' },
      plugins: [makePlugin({ filename: 'manifest.json' })],
    },
    '首次构建',
  )
  const hashed = await compile(
    module,
    files,
    {
      mode: 'none',
      output: { filename: '[name].[contenthash:6].js', cssFilename: '[name].[contenthash:6].css' },
      plugins: [makePlugin({ filename: 'assets.json' })],
    },
    '更换清单名并启用哈希',
  )
  const initial = readList(first, 'manifest.json')
  return {
    builds: [first, hashed],
    checks: [
      verdict(!initial.error, initial.error || 'manifest.json · 字符串数组'),
      initial.error
        ? verdict(false, '清单应列出 ' + assetNames(first).join('、'))
        : compare(initial, assetNames(first)),
      compare(readList(hashed, 'assets.json'), assetNames(hashed)),
    ],
  }
}

async function translations(module, files, makePlugin) {
  const filename = 'i18n.keys.json'
  const firstPlugin = makePlugin({ filename })
  const first = await compile(module, files, { mode: 'none', plugins: [firstPlugin] }, '首次构建')
  const nextFiles = {
    ...files,
    [entry]: files[entry].replaceAll('shop.title', 'checkout.title') + "\nimport('./payment.js')\n",
  }
  const nextPlugin = makePlugin({ filename })
  const next = await compile(
    module,
    nextFiles,
    { mode: 'none', plugins: [nextPlugin] },
    '更换标题并加载支付模块',
  )
  const parsed = firstPlugin.usedParser && nextPlugin.usedParser
  return {
    builds: [first, next],
    checks: [
      verdict(parsed, parsed ? '两轮均已调用 acorn.parse' : '请使用 acorn.parse 解析脚本文本'),
      compare(readList(first, filename), ['cart.add', 'shop.title']),
      compare(readList(next, filename), ['cart.add', 'checkout.title', 'payment.title', 'payment.total']),
    ],
  }
}

export async function runPlugin(module, task, makePlugin) {
  return task.id === '12'
    ? manifest(module, task.files, makePlugin)
    : translations(module, task.files, makePlugin)
}
