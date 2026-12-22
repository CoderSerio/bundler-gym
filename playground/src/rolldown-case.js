import { esbuildCases } from './esbuild-cases.js'
import { verdict } from './judge.js'
import { knowledge } from './knowledge.js'
import { entry, outputDir, pathNote, checkOutputDir, checkRelativePath, checkFileTemplate } from './paths.js'
import { buildVendor, checkObject, vendor } from './rollup-case.js'
import { rollupCases, runRollup, virtualFiles } from './rollup-more.js'

const docs = 'https://rolldown.rs/reference/OutputOptions.'
const naming = [
  { title: 'Rolldown · 入口文件命名', url: docs + 'entryFileNames' },
  { title: 'Rolldown · 资源文件命名', url: docs + 'assetFileNames' },
]
const minification = { title: 'Rolldown · 压缩与死代码消除', url: docs + 'minify' }

export function rolldownCases(sources) {
  const [page] = esbuildCases(sources)
  const [cache, tree] = rollupCases(sources)
  return [
    {
      ...page,
      engine: 'Rolldown',
      fields: ['output.entryFileNames', 'output.assetFileNames', 'output.minify'],
      starter: `${pathNote}
{
  output: {
    entryFileNames: '[name].js',
    assetFileNames: '[name][extname]',
    minify: false,
  },
}`,
      solution: `${pathNote}
{
  output: {
    entryFileNames: 'bundle.js',
    assetFileNames: 'bundle[extname]',
    minify: true,
  },
}`,
      hints: [
        '入口脚本和样式表分别由 entryFileNames 和 assetFileNames 命名。两者都要保留扩展名。',
        '文件名对了但体积仍超标？试试打开 output.minify，再比较脚本的大小。',
      ],
      explanation:
        '把入口命名为 bundle.js。练习插件将样式表交给 Rolldown 作为资源输出，[extname] 会补上 .css。开启 minify 把脚本压缩到预算内。',
      docs: docs + 'entryFileNames',
      knowledge: {
        ...knowledge['00'],
        sections: [
          {
            heading: '样式表从哪儿来？',
            text: '入口导入了 `styles.css`。练习内置一个插件，把这份 CSS 原样交给 Rolldown 输出。脚本和样式表各有一套命名规则。',
          },
          ...knowledge['00'].sections.slice(1),
        ],
        sources: [...naming, minification],
      },
    },
    {
      ...cache,
      engine: 'Rolldown',
      explanation:
        '在 entryFileNames 中加入 [hash]，欢迎语变化后就会得到新的脚本地址。CSS 由练习插件作为资源输出，内容没变，assetFileNames 中的哈希也会保持不变。',
      docs: docs + 'entryFileNames',
      knowledge: {
        ...knowledge['01'],
        sections: [
          ...knowledge['01'].sections.slice(0, 2),
          {
            heading: '哪一条规则给 CSS 命名？',
            text: 'Rolldown 用 `entryFileNames` 给入口脚本命名。练习插件把 CSS 作为资源输出，对应的是 `assetFileNames`。两个模板里的 `[hash]` 分别根据各自产物计算。',
          },
        ],
        sources: [knowledge['01'].sources[0], ...naming],
      },
    },
    {
      ...tree,
      engine: 'Rolldown',
      files: sources['02'],
      explanation:
        'Rolldown 默认启用 treeshake。移除错误的纯函数声明，就能保留旧模块的日志，同时删除未使用的 sub 和 heavyUnused。',
      docs: 'https://rolldown.rs/reference/InputOptions.treeshake',
      knowledge: {
        ...knowledge['02'],
        sections: [
          ...knowledge['02'].sections.slice(0, 2),
          {
            heading: '日志为什么消失了？',
            text: '把 `console.log` 列入 `manualPureFunctions`，相当于告诉 Rolldown 这次调用没有副作用。练习关闭了输出阶段的压缩，让你能单独观察 `treeshake` 的效果。',
          },
        ],
        sources: [
          { title: 'Rolldown · 删除未使用的代码', url: 'https://rolldown.rs/in-depth/dead-code-elimination' },
          {
            title: 'Rolldown · Tree shaking 设置',
            url: 'https://rolldown.rs/reference/InputOptions.treeshake',
          },
          minification,
        ],
      },
    },
    {
      ...vendor,
      engine: 'Rolldown',
      fields: ['output.entryFileNames', 'output.chunkFileNames', 'output.codeSplitting.groups'],
      description: vendor.description.replace('Rollup', 'Rolldown'),
      starter: `${pathNote}
{
  output: {
    entryFileNames: '[name]-[hash].js',
    chunkFileNames: '[name].js',
    codeSplitting: { groups: [] },
  },
}`,
      solution: `${pathNote}
{
  output: {
    entryFileNames: '[name]-[hash].js',
    chunkFileNames: '[name]-[hash].js',
    codeSplitting: {
      groups: [{ name: 'vendor', test: 'node_modules' }],
    },
  },
}`,
      hints: [
        '在 output.codeSplitting.groups 里加一条分组规则。用 name 命名分包，用 test 匹配 tiny-format 所在的目录。',
        '拆开后再看看升级依赖那一轮。chunkFileNames 决定分包的文件名会不会变化。',
      ],
      explanation:
        '用 test 匹配路径中带 node_modules 的模块，把它们放进 vendor 分包。给入口和分包都加上 [hash]，改文案时就能继续复用缓存里的依赖。',
      docs: docs + 'codeSplitting',
      knowledge: {
        ...knowledge['03'],
        sections: [
          {
            heading: '按模块路径分组',
            text: '`codeSplitting.groups` 定义分包规则。这里的 `test` 用字符串匹配模块路径。例如 `node_modules` 可以匹配到价格工具，匹配不到业务入口。',
          },
          ...knowledge['03'].sections.slice(1),
        ],
        sources: [
          { title: 'Rolldown · 手动分包', url: 'https://rolldown.rs/in-depth/manual-code-splitting' },
          { title: 'Rolldown · 分组规则', url: docs + 'codeSplitting' },
          naming[0],
          { title: 'Rolldown · 分包命名', url: docs + 'chunkFileNames' },
        ],
      },
    },
  ]
}

function validate(task, config) {
  checkObject(config, '配置', ['input', 'output'])
  const { input = entry, output = {} } = config
  if (input !== entry && input !== './' + entry) throw Error(`入口已预设为 ${entry}，请删除自定义入口。`)
  checkObject(output, 'output', ['dir', ...task.fields.map((field) => field.split('.')[1])])
  checkOutputDir(output.dir)
  for (const key of ['entryFileNames', 'assetFileNames', 'chunkFileNames']) {
    if (key in output) checkFileTemplate(output[key], key)
  }
  if ('minify' in output && typeof output.minify !== 'boolean') throw Error('minify 需要填写 true 或 false。')
  if ('codeSplitting' in output && typeof output.codeSplitting !== 'boolean') {
    checkObject(output.codeSplitting, 'codeSplitting', ['groups'])
    const { groups = [] } = output.codeSplitting
    if (!Array.isArray(groups)) throw Error('groups 需要填写分组规则组成的数组。')
    for (const group of groups) {
      checkObject(group, '分组规则', ['name', 'test'])
      checkRelativePath(group.name, '分组名称')
      if (typeof group.test !== 'string' || !group.test)
        throw Error('分组规则的 test 需要填写路径中的一段字符串。')
    }
  }
}

export async function runRolldown(rolldown, task, config) {
  const bundle = (options) => rolldown({ cwd: '/', ...options })
  if (task.id === '01' || task.id === '02') return runRollup(bundle, task, config)
  validate(task, config)
  if (task.id === '03') return buildVendor(bundle, config)

  const build = await bundle({ input: entry, plugins: [virtualFiles(task.files, task.engine)] })
  try {
    const { output } = await build.generate({ ...config.output, dir: outputDir })
    const files = output.map((file) => {
      checkRelativePath(file.fileName, '文件名')
      return { path: outputDir + '/' + file.fileName, text: file.type === 'chunk' ? file.code : file.source }
    })
    const js = output.find((file) => file.isEntry)
    const css = output.find((file) => file.type === 'asset')
    const bytes = files.reduce((total, file) => total + new TextEncoder().encode(file.text).length, 0)
    return {
      builds: [{ label: '首次构建', files }],
      checks: [
        verdict(js.fileName === 'bundle.js' && !js.imports.length, outputDir + '/' + js.fileName),
        verdict(css?.fileName === 'bundle.css', css ? outputDir + '/' + css.fileName : '未生成样式表'),
        verdict(css && bytes <= 560, '实际体积 ' + bytes + ' B'),
      ],
    }
  } finally {
    await build.close()
  }
}
