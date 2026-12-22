import { verdict } from './judge.js'
import { entry, outputDir, pathNote, checkRelativePath } from './paths.js'
import { checkObject } from './rollup-case.js'

function exercises(engine) {
  const webpack = engine === 'webpack'
  const docs = webpack ? 'https://webpack.js.org/configuration/' : 'https://rspack.rs/config/'
  const section = (name) => docs + name + (webpack ? '/' : '')
  const runtime = section('optimization') + '#optimizationruntimechunk'
  const federation = 'https://webpack.js.org/plugins/module-federation-plugin/'
  const plugin = webpack ? 'ModuleFederationPlugin' : 'ModuleFederationPluginV1'
  const pluginDocs = webpack ? federation : 'https://rspack.rs/plugins/webpack/module-federation-plugin-v1'
  return [
    {
      id: '04',
      engine,
      title: '让运行时代码单独缓存',
      level: '进阶',
      description:
        '商店只改了首页标题，负责加载模块的运行时代码却也跟着重新下载了。请把运行时拆出来，让浏览器只更新变动的业务脚本。',
      files: {
        [entry]: "import { title } from './app.js'\n\ndocument.querySelector('h1').textContent = title\n",
        'src/app.js': "export const title = 'Summer sale'\n",
      },
      starter: `${pathNote}
{
  optimization: { runtimeChunk: false },
  output: { filename: '[name].[fullhash:8].js' },
}`,
      solution: `${pathNote}
{
  optimization: { runtimeChunk: 'single' },
  output: { filename: '[name].[contenthash:8].js' },
}`,
      fields: ['optimization.runtimeChunk', 'output.filename'],
      hints: [
        '先用 runtimeChunk 拆出运行时，再比较两轮构建。两个文件是不是共用了一个哈希？',
        '让文件名包含各自产物的内容哈希。只改标题时，两个文件里只有一个应该换名。',
      ],
      explanation:
        'single 把运行时拆成独立文件。配合 [contenthash]，改标题后只有入口脚本换名。保留 [fullhash] 会把整个构建的变化带到运行时文件名里。',
      checks: [
        '运行时和业务脚本分开输出',
        '标题变化后，业务脚本内容和路径都更新',
        '运行时内容和路径都保持稳定',
      ],
      titles: ['拆出运行时', '业务更新', '复用运行时'],
      diagram: [
        ['首次构建', '修改标题后'],
        ['JS', 'index.a1b2.js', 'index.7f3e.js'],
        ['JS', 'runtime.9c3d.js', 'runtime.9c3d.js'],
      ],
      docs: runtime,
      knowledge: {
        title: '运行时为什么值得单独缓存？',
        intro: '页面拿到打包后的脚本，还需要一段代码来查找、启动和缓存模块。这段代码通常称为运行时。',
        sections: [
          {
            heading: '把加载逻辑分出去',
            text: '默认情况下，入口里可能同时包含运行时和业务代码。`runtimeChunk` 可以把运行时提取出来，多个入口还可以共用一份。',
          },
          {
            heading: '拆开后还要各自命名',
            text: '`[fullhash]` 反映整次构建的变化，`[contenthash]` 跟踪具体产物的变化。文件已经拆开，命名规则仍可能让它们一起失效。',
          },
          {
            heading: '什么时候应该换名？',
            text: '这里仅修改标题，模块关系没有变化。如果项目新增了异步分包，运行时记录的加载路径也可能改变，那时更新它的文件名是合理的。',
          },
        ],
        sources: [
          { title: engine + ' · 提取运行时', url: runtime },
          {
            title: engine + ' · 文件名与缓存',
            url: webpack
              ? 'https://webpack.js.org/guides/caching/#extracting-boilerplate'
              : docs + 'filename-placeholders',
          },
        ],
      },
    },
    {
      id: '05',
      engine,
      title: '迁移时保留样式和调试能力',
      level: '进阶',
      description:
        '团队正从 webpack 迁移到 Rspack。开发页面仍引用 app.css，调试时只需定位到源码行。请保留样式路径，并让 app.js 指向一份独立的行级 Source Map。',
      files: {
        [entry]:
          "import './styles.css'\n\nconst app = document.querySelector('#app')\napp.textContent = 'Migration demo'\n",
        'src/styles.css': '#app { padding: 24px; }\n',
      },
      starter: `${pathNote}
{
  output: { cssFilename: 'styles.css' },
  devtool: 'source-map',
}`,
      solution: `${pathNote}
{
  output: { cssFilename: 'app.css' },
  devtool: 'cheap-module-source-map',
}`,
      fields: ['output.cssFilename', 'devtool'],
      hints: [
        '入口脚本名已预设为 app.js。用 cssFilename 让样式表沿用旧页面引用的文件名。',
        'devtool 的 cheap 修饰符会省略列映射。要单独输出映射文件，请避免 inline 选项。',
      ],
      explanation:
        'cssFilename 保留页面使用的 app.css。cheap-module-source-map 生成独立的行级映射，并能处理 loader 提供的映射。这里的示例没有转译步骤，cheap-source-map 也能通过。',
      checks: [
        '输出 app.css 并保留页面样式',
        'app.js 引用独立的 app.js.map',
        '映射保留入口源码，只记录行级位置',
      ],
      titles: ['样式路径', '独立映射', '行级调试'],
      diagram: [
        ['迁移前', '开发环境目标'],
        ['CSS', 'styles.css', 'app.css'],
        ['JS', '行和列', '只映射行'],
      ],
      docs: section('devtool'),
      knowledge: {
        title: '更换打包器后，调试还能对上行号吗？',
        intro: `这是迁移练习的${webpack ? ' webpack 对照版' : ' Rspack 目标版'}。先固定页面依赖的文件路径，再比较调试产物。本题使用开发模式和普通 JavaScript。`,
        sections: [
          {
            heading: '保留页面已有的引用',
            text: '打包器可以从脚本里的 `import` 找到 CSS。`output.cssFilename` 决定入口样式的产物名，页面中的链接也需要与它一致。',
          },
          {
            heading: '从产物找到源码',
            text: '浏览器根据脚本末尾的 `sourceMappingURL` 查找映射文件。文件里的 `sources` 和 `sourcesContent` 分别保存源文件位置与内容。',
          },
          {
            heading: '开发环境可以只映射行',
            text: '完整映射能精确到列。`cheap` 省略列信息，减少生成映射的工作。若还要追溯 loader 转译前的代码，可以组合 `module`。',
          },
        ],
        sources: [
          { title: engine + ' · devtool 与调试精度', url: section('devtool') },
          { title: engine + ' · 样式表命名', url: section('output') + '#outputcssfilename' },
        ],
      },
    },
    {
      id: '09',
      filename: 'federation.options.json5',
      engine,
      title: '发布一个远程按钮',
      level: '进阶',
      description: `主应用约定从 remoteEntry.js 加载 remoteApp，再请求 ./RemoteButton。请填写 ${plugin} 的选项，让远程应用按约定发布按钮。本题只构建发布端。`,
      files: {
        [entry]: "console.log('Remote application')\n",
        'src/RemoteButton.js':
          "export default function makeButton() {\n  const button = document.createElement('button')\n  button.textContent = 'Add to cart'\n  return button\n}\n",
        'src/Badge.js': "export default function makeBadge() {\n  return document.createElement('span')\n}\n",
      },
      starter: `${pathNote}
// ${plugin} 的选项
{
  name: 'shop',
  filename: 'shop.js',
  exposes: { './Button': './src/Badge.js' },
}`,
      solution: `${pathNote}
// ${plugin} 的选项
{
  name: 'remoteApp',
  filename: 'remoteEntry.js',
  exposes: { './RemoteButton': './src/RemoteButton.js' },
}`,
      fields: ['name', 'filename', 'exposes'],
      hints: [
        '入口文件名和容器名称各有用途。一个供浏览器下载，另一个供主应用查找容器。',
        'exposes 左边写主应用请求的公开名称，右边写项目中的模块路径。检查项目文件，找到真正创建按钮的模块。',
      ],
      explanation:
        '发布端在 remoteEntry.js 中注册名为 remoteApp 的容器。exposes 将 ./RemoteButton 映射到按钮源码，主应用可以按约定取到组件，无需知道它在源码中的目录。',
      checks: [
        '生成容器入口 remoteEntry.js',
        '入口注册的容器名为 remoteApp',
        '公开 ./RemoteButton，且分包中包含真正的按钮',
      ],
      titles: ['入口文件', '容器名称', '按钮分包'],
      diagram: [
        ['当前发布', '主应用约定'],
        ['JS', 'shop.js', 'remoteEntry.js'],
        ['JS', './Button', './RemoteButton'],
      ],
      docs: pluginDocs,
      knowledge: {
        title: '主应用怎么找到远程组件？',
        intro: `模块联邦允许独立构建的应用在运行时共享模块。练习预先创建了 ${plugin}，编辑器只需要填写它的选项。`,
        sections: [
          {
            heading: '先下载容器入口',
            text: '`filename` 决定容器入口文件的发布路径。容器提供查询模块的接口，组件代码可以留在另一个分包中。',
          },
          {
            heading: '再查找约定的容器',
            text: '这里使用脚本方式加载。主应用下载入口后，按 `name` 查找容器。文件路径和容器名称需要分别对齐。',
          },
          {
            heading: '公开名和文件名可以不同',
            text: '`exposes` 的键是对外公开的模块名，值是项目中的模块路径。只要公开名保持不变，发布端就能调整内部目录结构。',
          },
        ],
        sources: [
          { title: engine + ' · ' + plugin, url: pluginDocs },
          { title: 'webpack · 公开模块 exposes', url: federation + '#exposes' },
        ],
      },
    },
  ]
}

export function runtimeCases() {
  const webpack = exercises('webpack')
  const rspack = exercises('Rspack')
  return webpack.flatMap((task, index) => [task, rspack[index]])
}

function checkName(name, field, ext) {
  const normalized =
    typeof name === 'string' ? name.replace(/\[(?:content|chunk|full)hash:\d+\]/g, 'hash') : name
  checkRelativePath(normalized, field)
  if (!normalized.endsWith(ext) || /[?#]/.test(normalized))
    throw Error(field + ' 请填写以 ' + ext + ' 结尾的输出路径。')
}

function pageOptions(id, config) {
  if (id === '04') {
    checkObject(config, '配置', ['output', 'optimization'])
    const { output = {}, optimization = {} } = config
    checkObject(output, 'output', ['filename'])
    if ('filename' in output) checkName(output.filename, 'output.filename', '.js')
    checkObject(optimization, 'optimization', ['runtimeChunk'])
    const { runtimeChunk = false } = optimization
    if (![true, false, 'single', 'multiple'].includes(runtimeChunk)) {
      checkObject(runtimeChunk, 'runtimeChunk', ['name'])
      checkRelativePath(runtimeChunk.name, 'runtimeChunk.name')
    }
    return { output, optimization }
  }
  checkObject(config, '配置', ['output', 'devtool'])
  const { output = {}, devtool = false } = config
  checkObject(output, 'output', ['cssFilename'])
  if ('cssFilename' in output) checkName(output.cssFilename, 'output.cssFilename', '.css')
  if (
    devtool !== false &&
    (typeof devtool !== 'string' ||
      !/^(?:inline-|hidden-)?(?:nosources-)?(?:cheap-(?:module-)?)?source-map$/.test(devtool))
  )
    throw Error('devtool 请使用 source-map 系列选项或 false。')
  return { mode: 'development', output: { filename: 'app.js', ...output }, devtool }
}

function pluginOptions(config, files) {
  checkObject(config, '插件选项', ['name', 'filename', 'exposes'])
  const { name, filename, exposes } = config
  if (
    typeof name !== 'string' ||
    !/^[A-Za-z_$][\w$]*$/.test(name) ||
    name in Object.prototype ||
    name === 'index'
  )
    throw Error('请填写一个有效的容器名称，避免和入口 index 重名。')
  checkName(filename, 'filename', '.js')
  checkObject(exposes, 'exposes')
  const entries = Object.entries(exposes)
  if (entries.length !== 1) throw Error('本题请在 exposes 里公开一个模块。')
  const [[key, path]] = entries
  if (!/^\.\/[\w-]+(?:\/[\w-]+)*$/.test(key)) throw Error('公开名称须以 ./ 开头。')
  if (
    typeof path !== 'string' ||
    !path.startsWith('./') ||
    ![path.slice(2), path.slice(2) + '.js'].some((file) => Object.hasOwn(files, file))
  )
    throw Error('模块路径请使用 ./ 开头的项目文件路径。')
  return { name, filename, exposes }
}

export async function compile(module, files, options, label, inspect) {
  const { webpack, rspack } = module
  const volume = webpack ? module.volume : module.builtinMemFs.volume
  const compiler = webpack || rspack
  volume.reset()
  volume.fromJSON(Object.fromEntries(Object.entries(files).map(([name, text]) => ['/' + name, text])))
  const defaults = webpack
    ? { snapshot: { managedPaths: [], immutablePaths: [] }, experiments: { css: true } }
    : { module: { rules: [{ test: /\.css$/, type: 'css' }] } }
  const settings = {
    context: '/',
    target: 'web',
    mode: 'production',
    devtool: false,
    entry: { index: '/' + entry },
    ...defaults,
    ...options,
    output: { path: '/' + outputDir, filename: '[name].js', ...options.output },
    optimization: { minimize: false, ...options.optimization },
  }
  const stats = await new Promise((resolve, reject) => {
    compiler(settings, (error, stats) => {
      if (error) reject(error)
      else if (stats.hasErrors()) reject(Error(stats.toString({ all: false, errors: true })))
      else resolve(stats)
    })
  })
  inspect?.(stats)
  const artifacts = Object.entries(volume.toJSON('/' + outputDir)).map(([key, text]) => {
    const path = key.slice(1)
    checkRelativePath(path, '产物路径')
    return { path, text }
  })
  // memfs iteration order varies. Keep the primary script first in the preview.
  const rank = ({ path }) => (path.endsWith('.js') ? 0 : path.endsWith('.map') ? 2 : 1)
  artifacts.sort((a, b) => rank(a) - rank(b) || a.path.localeCompare(b.path))
  return { label, files: artifacts }
}

async function runRuntimeChunk(module, files, options) {
  const first = await compile(module, files, options, '首次构建')
  const changed = await compile(
    module,
    { ...files, 'src/app.js': files['src/app.js'].replace('Summer sale', 'Autumn sale') },
    options,
    '修改标题',
  )
  function identify(build, title) {
    const page = build.files.find((file) => file.text.includes(title))
    const runtime = build.files.find((file) => file !== page && file.text.includes('__webpack_require__'))
    // A changed hash can alter lexical order. Preserve the selected script across rounds.
    if (page && runtime) build.files = [page, runtime]
    return { page, runtime }
  }
  const a = identify(first, 'Summer sale')
  const b = identify(changed, 'Autumn sale')
  const split = a.runtime && b.runtime
  const compare = (x, y) => (x && y ? x.path + ' → ' + y.path : '未找到对应产物')
  return {
    builds: [first, changed],
    checks: [
      verdict(split, split ? a.runtime.path : '运行时还在业务脚本中'),
      verdict(
        a.page && b.page && a.page.text !== b.page.text && a.page.path !== b.page.path,
        compare(a.page, b.page),
      ),
      verdict(
        split && a.runtime.path === b.runtime.path && a.runtime.text === b.runtime.text,
        compare(a.runtime, b.runtime),
      ),
    ],
  }
}

function judgeMigration({ files }) {
  const js = files.find((f) => f.path === 'output/app.js')
  const css = files.find((f) => f.path.endsWith('.css'))
  const mapFile = files.find((f) => f.path === 'output/app.js.map')
  const map = mapFile && JSON.parse(mapFile.text)
  const source = map?.sources.findIndex((path) => path.endsWith('/' + entry))
  const linked = map && js?.text.includes('sourceMappingURL=app.js.map')
  // Each mapped line starts at column zero (VLQ 'A') with no additional segments.
  const lines = map?.mappings.split(';').filter(Boolean)
  const lineOnly = lines?.length && lines.every((line) => line.startsWith('A') && !line.includes(','))
  const original = map?.sourcesContent?.[source]?.includes('Migration demo')
  return [
    verdict(css?.path === 'output/app.css' && css.text.includes('padding'), css?.path ?? '缺少样式表'),
    verdict(linked, linked ? 'app.js → app.js.map' : '未找到脚本与独立映射的关联'),
    verdict(
      lineOnly && original,
      !original ? '未找到入口原文' : lineOnly ? '保留源码和行号' : '映射中还有列信息',
    ),
  ]
}

async function runRemote(module, files, config) {
  const params = pluginOptions(config, files)
  const Plugin = module.webpack
    ? module.webpack.container.ModuleFederationPlugin
    : module.container.ModuleFederationPluginV1
  const build = await compile(module, files, { plugins: [new Plugin(params)] }, '构建发布端')
  const container = build.files.find((f) => f.text.includes('moduleMap'))
  if (container) build.files = [container, ...build.files.filter((file) => file !== container)]
  const button = build.files.find((f) => f !== container && f.text.includes('Add to cart'))
  const exposes = container?.text.includes('"./RemoteButton":')
  const correct = /\bvar remoteApp\s*;/.test(container?.text)
  return {
    builds: [build],
    checks: [
      verdict(container?.path === 'output/remoteEntry.js', container?.path ?? '缺少容器入口'),
      verdict(correct, correct ? '已注册 remoteApp' : '容器名未对齐 remoteApp'),
      verdict(exposes && button, !exposes ? '未公开 ./RemoteButton' : (button?.path ?? '公开的模块不是按钮')),
    ],
  }
}

export async function runRuntime(module, task, config) {
  if (task.id === '09') return runRemote(module, task.files, config)
  if (task.id !== '04' && task.id !== '05') throw Error('此关不支持该打包器。')
  const options = pageOptions(task.id, config)
  if (task.id === '04') return runRuntimeChunk(module, task.files, options)
  const build = await compile(module, task.files, options, '开发构建')
  return { checks: judgeMigration(build), builds: [build] }
}
