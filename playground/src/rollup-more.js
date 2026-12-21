import { esbuildCases } from './esbuild-cases.js'
import { judgeCache, judgeTree } from './judge.js'
import { knowledge } from './knowledge.js'
import { entry, outputDir, pathNote, checkOutputDir, checkRelativePath, checkFileTemplate } from './paths.js'
import { checkObject } from './rollup-case.js'

const docs = 'https://rollupjs.org/configuration-options/#'
const names = ['entryFileNames', 'assetFileNames']

// This fixture uses ESM throughout so students need no CommonJS plugin.
function esmFiles(files) {
  const { 'src/utils/legacy.cjs': legacy, ...rest } = files
  return {
    ...rest,
    [entry]: files[entry]
      .replace(/\/\/ TODO:.*\n/, '')
      .replace('const legacy = require("./utils/legacy.cjs")', 'import * as legacy from "./utils/legacy.js"'),
    'src/utils/legacy.js': legacy.replace(/\/\/ TODO:.*\n/, '').replace('module.exports.', 'export const '),
  }
}

export function rollupCases(sources) {
  const [, cache, tree] = esbuildCases(sources)
  return [
    {
      ...cache,
      engine: 'Rollup',
      fields: names.map((name) => 'output.' + name),
      starter: `${pathNote}
{
  output: {
    entryFileNames: '[name].js',
    assetFileNames: '[name]-[hash][extname]',
  },
}`,
      solution: `${pathNote}
{
  output: {
    entryFileNames: '[name]-[hash].js',
    assetFileNames: '[name]-[hash][extname]',
  },
}`,
      hints: [
        '比较三轮构建的文件名。样式表已经有内容哈希了，入口脚本呢？',
        'entryFileNames 决定入口脚本的文件名。试试在 .js 前组合 [name] 和 [hash]。',
      ],
      explanation:
        'Rollup 分开命名入口和资源。给 entryFileNames 加上 [hash]，改动欢迎语时就会生成新的脚本地址。CSS 保持原样，assetFileNames 里的 [hash] 也保持不变。',
      docs: docs + 'output-entryfilenames',
      knowledge: {
        ...knowledge['01'],
        sections: [
          ...knowledge['01'].sections.slice(0, 2),
          {
            heading: 'Rollup 如何区分 JS 和 CSS？',
            text: '入口脚本按 `entryFileNames` 命名。练习内置了一个插件，用 `emitFile` 把 CSS 单独输出为资源，文件名由 `assetFileNames` 决定。`[extname]` 会保留带点的扩展名。',
          },
        ],
        sources: [
          knowledge['01'].sources[0],
          { title: 'Rollup · 入口文件命名', url: docs + 'output-entryfilenames' },
          { title: 'Rollup · 资源文件命名', url: docs + 'output-assetfilenames' },
          { title: 'Rollup · 插件输出资源', url: 'https://rollupjs.org/plugin-development/#this-emitfile' },
        ],
      },
    },
    {
      ...tree,
      engine: 'Rollup',
      fields: ['treeshake', 'treeshake.manualPureFunctions'],
      files: esmFiles(tree.files),
      starter: `${pathNote}
{
  treeshake: {
    manualPureFunctions: ['console.log'],
  },
}`,
      solution: `${pathNote}
{
  treeshake: true,
}`,
      hints: [
        '在构建产物里找找初始化日志。关闭 treeshake 可以找回它，但还会带回哪些函数？',
        'manualPureFunctions 声明哪些函数可以当作纯函数。打印日志会改变控制台的内容，这个声明准确吗？',
      ],
      explanation:
        'Rollup 默认启用 treeshake。移除错误的纯函数声明，就能保留日志，同时让 Rollup 删除未使用的 sub 和 heavyUnused。保留默认配置也可以通过。',
      docs: docs + 'treeshake',
      knowledge: {
        ...knowledge['02'],
        sections: [
          ...knowledge['02'].sections.slice(0, 2),
          {
            heading: '为什么日志也被删了？',
            text: '这版练习把旧模块改写成了 ES 模块 `legacy.js`，保留了原有的初始化日志。`manualPureFunctions` 会让 Rollup 按名称信任纯函数声明。如果把 `console.log` 列进去，返回值无人使用时，日志调用就可能被删掉。',
          },
        ],
        sources: [
          { title: 'Rollup · Tree shaking 设置', url: docs + 'treeshake' },
          { title: 'Rollup · 手动声明纯函数', url: docs + 'treeshake-manualpurefunctions' },
        ],
      },
    },
  ]
}

function validate(id, config) {
  const isCache = id === '01'
  checkObject(config, '配置', isCache ? ['input', 'output'] : ['input', 'treeshake'])
  const { input = entry, output = {}, treeshake = true } = config
  if (input !== entry && input !== './' + entry) throw Error(`入口已预设为 ${entry}，请删除自定义入口。`)
  if (isCache) {
    checkObject(output, 'output', ['dir', ...names])
    checkOutputDir(output.dir)
    for (const key of names) if (key in output) checkFileTemplate(output[key], key)
  } else if (typeof treeshake !== 'boolean') {
    checkObject(treeshake, 'treeshake', ['manualPureFunctions'])
    const { manualPureFunctions = [] } = treeshake
    if (!Array.isArray(manualPureFunctions) || !manualPureFunctions.every((name) => typeof name === 'string'))
      throw Error('manualPureFunctions 需要填写函数名组成的数组。')
  }
}

export function virtualFiles(files, engine = 'Rollup') {
  return {
    name: 'gym-files',
    resolveId(source, importer) {
      const path = new URL(source, 'https://gym.invalid' + (importer || '/')).pathname.slice(1)
      const id = [path, path + '.js'].find((name) => Object.hasOwn(files, name))
      if (!id) throw Error('项目里找不到 ' + source)
      return '/' + id
    },
    load(id) {
      const source = files[id.slice(1)]
      if (!id.endsWith('.css')) return source
      this.emitFile({ type: 'asset', name: id.split('/').pop(), source })
      return engine === 'Rolldown' ? { code: '', moduleType: 'js' } : ''
    },
  }
}

export async function runRollup(rollup, task, config) {
  validate(task.id, config)
  const builds = []
  async function compile(files, label) {
    const bundle = await rollup({
      input: entry,
      treeshake: config.treeshake,
      plugins: [virtualFiles(files, task.engine)],
    })
    try {
      const { output } = await bundle.generate({
        ...config.output,
        dir: outputDir,
        format: 'es',
        ...(task.engine === 'Rolldown' ? { minify: false } : {}),
      })
      const artifacts = output.map((file) => {
        checkRelativePath(file.fileName, '文件名')
        const isJS = file.type === 'chunk'
        if (isJS ? !/\.m?js$/.test(file.fileName) : !file.fileName.endsWith('.css'))
          throw Error('入口脚本需要 .js 或 .mjs 扩展名，样式表需要 .css 扩展名。')
        return { path: outputDir + '/' + file.fileName, text: isJS ? file.code : file.source }
      })
      builds.push({ label, files: artifacts })
      return {
        js: artifacts.find((file) => /\.m?js$/.test(file.path)),
        css: artifacts.find((file) => file.path.endsWith('.css')),
      }
    } finally {
      await bundle.close()
    }
  }

  const { files } = task
  const first = await compile(files, '首次构建')
  if (task.id === '02') return { checks: judgeTree(first), builds }
  const repeat = await compile(files, '原样重建')
  const changed = await compile(
    { ...files, [entry]: files[entry].replace('Build-Gym', 'Build-Gym 2.0') },
    '修改欢迎语',
  )
  return { checks: judgeCache(first, repeat, changed), builds }
}
