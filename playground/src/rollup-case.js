import { entry, outputDir, pathNote, checkOutputDir, checkRelativePath, checkFileTemplate } from './paths.js'

const library = 'node_modules/tiny-format/index.js'

export const vendor = {
  id: '03',
  title: '拆分第三方依赖',
  engine: 'Rollup',
  level: '进阶',
  description:
    '商店只改了促销文案，用户却要重新下载格式化工具。请用 Rollup 把模拟依赖 tiny-format 拆成独立文件，让它只在自身更新时失效。',
  files: {
    [entry]: `import { formatPrice } from 'tiny-format'

console.log('Early bird', formatPrice(129))
`,
    [library]: `export function formatPrice(amount) {
  return '$' + amount.toFixed(2)
}
`,
  },
  starter: `${pathNote}
{
  output: {
    format: 'es',
    entryFileNames: '[name]-[hash].js',
    chunkFileNames: '[name].js',
    manualChunks: {},
  },
}`,
  solution: `${pathNote}
{
  output: {
    format: 'es',
    entryFileNames: '[name]-[hash].js',
    chunkFileNames: '[name]-[hash].js',
    manualChunks: {
      vendor: ['tiny-format'],
    },
  },
}`,
  hints: [
    '在 output.manualChunks 中，用分组名作键，把要放进这一组的包名放进数组。',
    'entryFileNames 控制入口，chunkFileNames 控制其他分包。两种文件名都需要随内容更新。',
  ],
  explanation:
    'manualChunks 把 tiny-format 单独打包。改文案时，只有入口的内容哈希会变化。升级依赖后，依赖文件名和入口中的导入路径都会更新。',
  checks: [
    '入口从独立分包导入 tiny-format',
    '修改文案后，入口文件名更新',
    '依赖文件名在修改文案时保持不变，升级依赖时更新',
  ],
  docs: 'https://rollupjs.org/configuration-options/#output-manualchunks',
}

export function checkObject(value, label, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} 需要填写对象。`)
  }
  for (const key of Object.keys(value)) {
    if (keys && !keys.includes(key))
      throw new Error(`${label} 不支持字段 ${key}，本关可用 ${keys.join('、')}。`)
  }
}

function validate(config) {
  checkObject(config, '配置', ['input', 'output'])
  const { input = entry, output } = config
  if (input !== entry && input !== './' + entry) throw new Error(`入口已预设为 ${entry}，请删除自定义入口。`)
  checkObject(output, 'output', ['format', 'entryFileNames', 'chunkFileNames', 'manualChunks', 'dir'])
  checkOutputDir(output.dir)
  if (![undefined, 'es', 'esm', 'module'].includes(output.format))
    throw new Error('本关需要输出 ES 模块，试试 format: "es"。')
  for (const key of ['entryFileNames', 'chunkFileNames']) {
    if (key in output) checkFileTemplate(output[key], key)
  }
  const { manualChunks = {} } = output
  checkObject(manualChunks, 'manualChunks')
  for (const [name, ids] of Object.entries(manualChunks)) {
    checkRelativePath(name, 'manualChunks')
    if (name in Object.prototype || !Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
      throw new Error('manualChunks 的键是分组名，值是模块名组成的数组。')
    }
  }
}

async function build(rollup, config, files, label) {
  const bundle = await rollup({
    input: entry,
    plugins: [
      {
        name: 'gym-files',
        resolveId(source) {
          const id = source === 'tiny-format' ? library : source.replace(/^\.?\//, '')
          if (!Object.hasOwn(files, id)) throw new Error(`找不到模块 ${source}，请检查题目源码里的导入路径。`)
          return '/' + id
        },
        load: (id) => files[id.slice(1)],
      },
    ],
  })
  try {
    const { output } = await bundle.generate({ ...config.output, dir: outputDir })
    const app = output.find((chunk) => chunk.isEntry)
    const dep = output.find(
      (chunk) =>
        chunk.moduleIds.length === 1 &&
        chunk.moduleIds[0] === '/' + library &&
        app.imports.includes(chunk.fileName),
    )
    // generate() returns chunk names relative to output.dir.
    const path = (chunk) => {
      checkRelativePath(chunk.fileName, '文件名')
      return outputDir + '/' + chunk.fileName
    }
    return {
      app: path(app),
      dep: dep && path(dep),
      build: { label, files: output.map((chunk) => ({ path: path(chunk), text: chunk.code })) },
    }
  } finally {
    await bundle.close()
  }
}

export async function runVendor(rollup, config) {
  validate(config)
  return buildVendor(rollup, config)
}

export async function buildVendor(rollup, config) {
  const files = vendor.files
  const first = await build(rollup, config, files, '首次构建')
  const edited = { ...files, [entry]: files[entry].replace('Early bird', 'Last chance') }
  const second = await build(rollup, config, edited, '修改文案')
  // 仅改文案无法排除固定文件名 vendor.js，再改依赖以验证缓存失效。
  const upgraded = { ...edited, [library]: files[library].replace('toFixed(2)', 'toFixed(0)') }
  const third = await build(rollup, config, upgraded, '升级依赖')
  const runs = [first, second, third]
  const split = runs.every((run) => run.dep)
  return {
    checks: [
      { pass: split, detail: split ? `${first.app} → ${first.dep}` : 'tiny-format 还和业务代码在同一文件。' },
      { pass: first.app !== second.app, detail: `${first.app} → ${second.app}` },
      {
        pass: split && first.dep === second.dep && second.dep !== third.dep,
        detail: split ? runs.map((run) => run.dep).join(' → ') : '先拆出依赖，再比较三次构建的文件名。',
      },
    ],
    builds: runs.map((run) => run.build),
  }
}
