import { esbuildCases } from './esbuild-cases.js'
import { judgeCache, verdict } from './judge.js'
import { knowledge } from './knowledge.js'
import { checkObject } from './rollup-case.js'
import { entry, outputDir, pathNote, checkRelativePath } from './paths.js'

const filenames = ['filename', 'cssFilename']
const fields = filenames.map((name) => 'output.' + name)
const outputDocs = 'https://rspack.rs/config/output#outputfilename'
const hashDocs = 'https://rspack.rs/config/filename-placeholders'
const filenameSources = [
  { title: 'Rspack · 入口脚本命名', url: outputDocs },
  { title: 'Rspack · 入口样式命名', url: 'https://rspack.rs/config/output#outputcssfilename' },
]

export function rspackCases(sources) {
  const [basic, cache] = esbuildCases(sources)
  return [
    {
      ...basic,
      engine: 'Rspack',
      fields: [...fields, 'optimization.minimize'],
      starter: `${pathNote}
{
  output: {
    filename: '[name].js',
    cssFilename: '[name].css',
  },
  optimization: { minimize: false },
}`,
      solution: `${pathNote}
{
  output: {
    filename: 'bundle.js',
    cssFilename: 'bundle.css',
  },
  optimization: { minimize: true },
}`,
      hints: [
        '练习已启用 Rspack 的 CSS 支持。在 output 中分别指定脚本和样式表的完整文件名。',
        '两个文件名都对了，但体积仍然超标？检查 optimization.minimize 有没有关掉压缩。',
      ],
      explanation:
        'filename 和 cssFilename 分别决定入口脚本和样式表的名称。练习使用生产模式，开启 minimize 或删除显式的 false，就能压缩这两份文件。',
      docs: outputDocs,
      knowledge: {
        ...knowledge['00'],
        sections: [
          {
            heading: '从入口找到依赖',
            text: '入口导入了 `styles.css`。练习已启用 Rspack 内置的 CSS 处理规则，会把样式单独输出为一个文件。',
          },
          knowledge['00'].sections[1],
          {
            heading: '脚本和样式都可以压缩',
            text: '生产模式默认启用 `optimization.minimize`，由 SWC 压缩脚本、Lightning CSS 压缩样式。这里计算两份产物的字节数，浏览器下载时可能还有传输压缩。',
          },
        ],
        sources: [
          ...filenameSources,
          { title: 'Rspack · 内置 CSS 支持', url: 'https://rspack.rs/guide/languages/css' },
          { title: 'Rspack · 压缩设置', url: 'https://rspack.rs/config/optimization#optimizationminimize' },
        ],
      },
    },
    {
      ...cache,
      engine: 'Rspack',
      fields,
      starter: `${pathNote}
{
  output: {
    filename: '[name].js',
    cssFilename: '[name]-[fullhash:8].css',
  },
}`,
      solution: `${pathNote}
{
  output: {
    filename: '[name]-[contenthash:8].js',
    cssFilename: '[name]-[contenthash:8].css',
  },
}`,
      hints: [
        '对比第一轮和第三轮。改了欢迎语的脚本没换名，没改的样式表却换了名。看看它们用了什么占位符。',
        '[fullhash] 跟着整次构建变化。要让 JS 和 CSS 各自更新，可以分别使用 [contenthash]。',
      ],
      explanation:
        '用 [contenthash:8] 取每种产物内容哈希的前 8 个字符。改动欢迎语时，脚本获得新地址，样式仍可命中缓存。',
      docs: hashDocs,
      knowledge: {
        ...knowledge['01'],
        sections: [
          knowledge['01'].sections[0],
          {
            heading: '哈希反映了谁的变化？',
            text: '`[fullhash]` 代表整次构建。只改脚本，也会影响用它命名的 CSS。`[contenthash]` 分开计算 JS 和 CSS 的内容哈希，后面加上 `:8` 可以截取前 8 个字符。',
          },
          knowledge['01'].sections[1],
        ],
        sources: [
          knowledge['01'].sources[0],
          { title: 'Rspack · 文件名占位符与哈希长度', url: hashDocs },
          ...filenameSources,
        ],
      },
    },
  ]
}

function validate(id, config) {
  const basic = id === '00'
  checkObject(config, '配置', basic ? ['output', 'optimization'] : ['output'])
  const { output = {}, optimization = {} } = config
  checkObject(output, 'output', filenames)
  for (const key of filenames) {
    if (!(key in output)) continue
    const name = output[key]
    // A colon is valid inside a length modifier such as [contenthash:8].
    const path = typeof name === 'string' ? name.replace(/\[(?:content|chunk|full)hash:\d+\]/g, 'hash') : name
    checkRelativePath(path, 'output.' + key)
    if ((key === 'filename' ? !/\.m?js$/.test(path) : !path.endsWith('.css')) || /[?#]/.test(path))
      throw Error('请填写文件路径。入口脚本使用 .js 或 .mjs，样式表使用 .css。')
  }
  checkObject(optimization, 'optimization', ['minimize'])
  if ('minimize' in optimization && typeof optimization.minimize !== 'boolean')
    throw Error('optimization.minimize 需要填写 true 或 false。')
}

export function runRspack({ rspack, builtinMemFs }, task, config) {
  return runCompiler(rspack, builtinMemFs.volume, task, config, {
    module: { rules: [{ test: /\.css$/, type: 'css' }] },
  })
}

// Both compilers have a callback API and operate on a private memfs volume.
// Only the two output names and the first task's minimize switch are user-controlled.
export async function runCompiler(compiler, volume, task, config, defaults) {
  validate(task.id, config)
  const builds = []
  async function compile(files, label) {
    // All compilations in the same worker share this volume, including earlier submissions.
    volume.reset()
    volume.fromJSON(Object.fromEntries(Object.entries(files).map(([name, text]) => ['/' + name, text])))
    const options = {
      mode: 'production',
      context: '/',
      devtool: false,
      entry: { index: '/' + entry },
      ...defaults,
      output: { path: '/' + outputDir, ...config.output },
      optimization: task.id === '00' ? config.optimization : { minimize: false },
    }
    await new Promise((resolve, reject) => {
      compiler(options, (error, stats) => {
        if (error) reject(error)
        else if (stats.hasErrors()) reject(Error(stats.toString({ all: false, errors: true })))
        else resolve()
      })
    })
    const artifacts = Object.entries(volume.toJSON('/' + outputDir)).map(([key, text]) => {
      const path = key.slice(1)
      checkRelativePath(path, '产物路径')
      return { path, text }
    })
    builds.push({ label, files: artifacts })
    return {
      js: artifacts.find(({ path }) => /\.m?js$/.test(path)),
      css: artifacts.find(({ path }) => path.endsWith('.css')),
    }
  }

  const { files } = task
  const first = await compile(files, '首次构建')
  if (task.id === '00') {
    const { js, css } = first
    const bytes = builds[0].files.reduce((sum, file) => sum + new TextEncoder().encode(file.text).length, 0)
    return {
      checks: [
        verdict(js?.path === 'output/bundle.js' && js.text.includes('appendChild'), js?.path ?? '未生成 JS'),
        verdict(css?.path === 'output/bundle.css' && css.text.includes('padding'), css?.path ?? '未生成 CSS'),
        verdict(js && css && bytes <= 560, '实际体积 ' + bytes + ' B'),
      ],
      builds,
    }
  }
  const repeat = await compile(files, '原样重建')
  const changed = await compile(
    { ...files, [entry]: files[entry].replace('Build-Gym', 'Build-Gym 2.0') },
    '修改欢迎语',
  )
  return { checks: judgeCache(first, repeat, changed), builds }
}
