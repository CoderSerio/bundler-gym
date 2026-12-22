import { verdict } from './judge.js'
import { entry, outputDir, pathNote, checkRelativePath, checkFileTemplate } from './paths.js'
import { checkObject } from './rollup-case.js'
import { virtualFiles } from './rollup-more.js'

const esDocs = 'https://esbuild.github.io/api/#'
const rdDocs = 'https://rolldown.rs/reference/'
const ruDocs = 'https://rollupjs.org/configuration-options/#'
const titlePath = 'src/ui/Title.tsx'
const runtime = 'react/jsx-runtime'

function library(engine) {
  const typed = engine === 'Rolldown'
  const math = typed ? 'math.ts' : 'math.js'
  const docs = typed ? rdDocs + 'OutputOptions.format' : ruDocs + 'output-format'
  return {
    id: '06',
    title: '发布双格式组件库',
    engine,
    level: '进阶',
    description:
      '新项目用 import，旧项目用 require。请把同一个组件库打成两种格式，让两边都能用 Button 和 add。宿主已安装 tiny-ui，发布包里要保留对它的引用。',
    files: {
      [entry]: `import { button } from 'tiny-ui'
export { add } from './${math}'

export const Button = (label) => button(label)
`,
      ['src/' + math]: typed
        ? 'export function add(a: number, b: number) {\n  return a + b\n}\n'
        : 'export function add(a, b) {\n  return a + b\n}\n',
      'node_modules/tiny-ui/index.js': `export function button(label) {
  return '<button>' + label + '</button>'
}
`,
    },
    fields: ['external', 'output[].format', 'output[].entryFileNames'],
    starter: `${pathNote}
{
  external: [],
  output: [
    { format: 'cjs', entryFileNames: '[name].cjs' },
  ],
}`,
    solution: `${pathNote}
{
  external: ['tiny-ui'],
  output: [
    { format: 'es', entryFileNames: '[name].mjs' },
    { format: 'cjs', entryFileNames: '[name].cjs' },
  ],
}`,
    hints: [
      '在 output 数组里为两种格式各放一份配置。改后缀不会改变模块语法。',
      '打开构建产物，找找 button 的函数体。如果它还在包里，检查 external 中的包名。',
    ],
    explanation:
      'output 数组让同一份源码生成两个入口。es 版本用 export，cjs 版本用 exports。把 tiny-ui 加入 external，两个文件就分别通过 import 和 require 使用宿主的依赖。',
    checks: [
      '生成导出 Button 和 add 的 ESM 文件 index.mjs',
      '生成导出相同接口的 CommonJS 文件 index.cjs',
      '两份产物都引用外部的 tiny-ui，不包含其实现',
    ],
    titles: ['ES 模块', 'CommonJS', '外部依赖'],
    diagram: [
      ['使用方式', '发布文件'],
      ['JS', 'import', 'index.mjs'],
      ['JS', 'require', 'index.cjs'],
    ],
    docs,
    knowledge: {
      title: '为什么一个入口要打两份？',
      intro: '同一个库可能服务两代项目。源码可以共用，交付时要让加载方式、扩展名和模块语法相互匹配。',
      sections: [
        {
          heading: '扩展名告诉 Node.js 如何加载',
          text: 'Node.js 把 `.mjs` 视为 ES 模块，把 `.cjs` 视为 CommonJS。要改变实际生成的代码，还要指定 `format`。',
        },
        {
          heading: '多份输出共用一张依赖图',
          text: '用 `output` 数组给每个格式单独命名。发布 npm 包时，还可以在 `package.json` 的 `exports` 里分别指定 `import` 和 `require` 对应的入口。',
        },
        {
          heading: '由宿主提供依赖',
          text: '示例用小包 `tiny-ui` 模拟共享组件依赖。`external` 保留包名，运行时由宿主解析。发布真正的库时，还需明确声明它所依赖的包及版本。',
        },
      ],
      sources: [
        { title: engine + ' · 模块格式', url: docs },
        {
          title: engine + ' · 外部依赖',
          url: typed ? rdDocs + 'InputOptions.external' : ruDocs + 'external',
        },
        { title: 'Node.js · 模块扩展名和包入口', url: 'https://nodejs.org/api/packages.html' },
      ],
    },
  }
}

function component(engine) {
  const oxc = engine === 'Rolldown'
  const docs = oxc ? rdDocs + 'InputOptions.transform' : esDocs + 'jsx'
  const config = (fixed) => {
    const target = fixed ? 'es2019' : 'esnext'
    return oxc
      ? `${pathNote}
{
  transform: {
    jsx: '${fixed ? 'react-jsx' : 'react'}',
    target: '${target}',
  },
  output: { sourcemap: ${fixed} },
}`
      : `${pathNote}
{
  jsx: '${fixed ? 'automatic' : 'transform'}',
  target: '${target}',
  sourcemap: ${fixed},
}`
  }
  return {
    id: '07',
    title: '为旧浏览器编译 TSX',
    engine,
    level: '进阶',
    description:
      '欢迎组件在旧设备上报语法错误，排查时又只能看到编译后的代码。宿主提供了 React 的 JSX 运行时，但没有全局 React。请转换组件语法，并让调试器能定位到原始 TSX。',
    files: {
      [entry]: "export { Title } from './ui/Title.tsx'\n",
      [titlePath]: `type Props = { user?: { name?: string } }

export const Title = ({ user }: Props) => (
  <h1>{user?.name ?? 'Guest'}</h1>
)
`,
    },
    fields: oxc ? ['transform.jsx', 'transform.target', 'output.sourcemap'] : ['jsx', 'target', 'sourcemap'],
    starter: config(false),
    solution: config(true),
    hints: [
      oxc
        ? 'Rolldown 使用 Oxc 转换 TSX。试试 transform.jsx 的 react-jsx 模式。'
        : '查看构建产物。React.createElement 需要 React 变量，试试 JSX 的 automatic 模式。',
      '可选链和空值合并是 ES2020 语法。把编译目标设为 ES2019，再查看 JS 末尾有没有指向 .map 的注释。',
    ],
    explanation:
      (oxc ? 'react-jsx 模式让 Oxc' : 'automatic 模式让 esbuild') +
      '自动引入 react/jsx-runtime。目标设为 es2019 后，可选链和空值合并会改写为条件判断。开启 sourcemap，脚本末尾就会指向独立的映射文件。',
    checks: [
      '导出 Title，并自动从 react/jsx-runtime 导入 JSX 函数',
      '保留 Guest 回退文案，消除可选链和空值合并语法',
      '生成独立的 index.js.map 并从脚本链接到原始 TSX',
    ],
    titles: ['JSX 运行时', '语法降级', '源码映射'],
    diagram: [
      ['开发源码', '构建产物'],
      ['JS', 'Title.tsx', 'index.js'],
      ['JS', '源码位置', 'index.js.map'],
    ],
    docs,
    knowledge: {
      title: 'TSX 编译时发生了什么？',
      intro:
        (oxc ? 'Rolldown 内置 Oxc，可以' : 'esbuild 可以') +
        '移除类型标注，再把 JSX 标签改写成 JavaScript 调用。类型检查仍需单独进行。',
      sections: [
        {
          heading: '谁提供 JSX 函数？',
          text: '经典模式生成 `React.createElement` 调用，需要作用域里有 `React`。自动模式从 `react/jsx-runtime` 导入所需函数。本题已把这个运行时设为外部依赖。',
        },
        {
          heading: '编译目标决定保留哪些语法',
          text: '设置 `target` 后，编译器可以把 `?.` 和 `??` 降级为旧浏览器认识的判断表达式。缺失的浏览器 API 仍需要另行补齐。',
        },
        {
          heading: '调试器怎样找到原文件？',
          text: '脚本末尾的 `sourceMappingURL` 指向映射文件。文件里的 `sources` 记录源码路径，`mappings` 把生成代码的位置对应到源码位置。',
        },
      ],
      sources: [
        { title: engine + ' · JSX 转换', url: docs },
        {
          title: (oxc ? 'Oxc' : engine) + ' · 语法转换目标',
          url: oxc ? 'https://oxc.rs/docs/guide/usage/transformer/lowering#target' : esDocs + 'target',
        },
        {
          title: engine + ' · 源码映射',
          url: oxc ? rdDocs + 'OutputOptions.sourcemap' : esDocs + 'sourcemap',
        },
      ],
    },
  }
}

const server = {
  id: '08',
  title: '打包服务端渲染入口',
  engine: 'esbuild',
  level: '进阶',
  description:
    '预览站和正式站共用一份服务端构建，正式站却一直显示预览文案。请让 Node.js 服务能用 require 加载 render，在启动后读取环境变量，并复用服务器上安装的渲染依赖。',
  files: {
    [entry]: `import { heading } from 'tiny-html'

export function render() {
  const live = process.env.NODE_ENV === 'production'
  return heading(live ? 'Shop' : 'Preview')
}
`,
    'node_modules/tiny-html/index.js': `export function heading(text) {
  return '<h1>' + text + '</h1>'
}
`,
  },
  fields: ['platform', 'format', 'external', 'packages'],
  starter: `${pathNote}
{
  platform: 'browser',
  format: 'esm',
  external: [],
}`,
  solution: `${pathNote}
{
  platform: 'node',
  format: 'cjs',
  external: ['tiny-html'],
}`,
  hints: [
    '先搜索产物中的 NODE_ENV。打包目标为 browser 时，esbuild 可能已经替你决定了环境。',
    'Node.js 的 CommonJS 消费方需要从模块拿到 render。再用 external 单独排除渲染包，或用 packages 一次排除所有包依赖。',
  ],
  explanation:
    'platform 设为 node 后，环境判断留到服务器运行时。开启打包时，Node 目标默认输出 CommonJS，因此 format 也可以省略。external 让产物在运行时加载 tiny-html。',
  checks: [
    '生成通过 CommonJS 导出 render 的脚本',
    '保留 process.env.NODE_ENV 以及两种环境的文案',
    '把 tiny-html 留给服务器加载，产物不包含其实现',
  ],
  titles: ['渲染入口', '运行时环境', '服务端依赖'],
  diagram: [
    ['NODE_ENV', '渲染文案'],
    ['JS', 'production', 'Shop'],
    ['JS', 'development', 'Preview'],
  ],
  docs: esDocs + 'platform',
  knowledge: {
    title: '同一份包能在两套环境复用吗？',
    intro:
      '服务端渲染（SSR）先在服务器生成 HTML，再由浏览器展示。本题抽出服务端入口，观察打包器如何处理运行环境和依赖。',
    sections: [
      {
        heading: '目标平台会改变默认行为',
        text: '在本题的浏览器配置里，esbuild 会把 `process.env.NODE_ENV` 替换为 `"development"`。Node 目标保留这个读取操作，服务器就能在运行时决定文案。',
      },
      {
        heading: '加载方式要与服务器匹配',
        text: '这里的服务按 CommonJS 加载 `index.js`。使用 `cjs` 格式后，可以通过 `require` 取得 `render`。真正部署时还要核对包的 `type` 字段。',
      },
      {
        heading: '外置依赖要随服务部署',
        text: '外置的 `tiny-html` 不会被复制到产物里。部署时仍要安装与服务兼容的版本，否则运行时会找不到模块。',
      },
    ],
    sources: [
      { title: 'esbuild · 目标平台', url: esDocs + 'platform' },
      { title: 'esbuild · 输出格式', url: esDocs + 'format' },
      { title: 'esbuild · 排除外部依赖', url: esDocs + 'external' },
      { title: 'esbuild · 统一处理包依赖', url: esDocs + 'packages' },
    ],
  },
}

export function modernCases() {
  return [library('Rollup'), library('Rolldown'), component('esbuild'), component('Rolldown'), server]
}

function checkExternal(external) {
  if (external !== undefined && (!Array.isArray(external) || external.some((id) => typeof id !== 'string')))
    throw Error('external 需要填写包名组成的数组。')
}

function checkChoice(value, key, choices) {
  if (value !== undefined && !choices.includes(value))
    throw Error(key + ' 可填写 ' + choices.join('、') + '。')
}

const result = (files, checks) => ({ checks, builds: [{ label: '首次构建', files }] })

async function buildLibrary(bundle, task, config) {
  checkObject(config, '配置', ['external', 'output'])
  checkExternal(config.external)
  const outputs = Array.isArray(config.output)
    ? config.output
    : [config.output === undefined ? {} : config.output]
  if (!outputs.length || outputs.length > 2) throw Error('本题需要一至两份输出配置。')
  for (const options of outputs) {
    checkObject(options, 'output', ['format', 'entryFileNames'])
    checkChoice(options.format, 'format', ['es', 'esm', 'module', 'cjs', 'commonjs'])
    if ('entryFileNames' in options) checkFileTemplate(options.entryFileNames, 'entryFileNames')
  }
  const plugin = virtualFiles(task.files, task.engine)
  const graph = await bundle({
    ...(task.engine === 'Rolldown' ? { cwd: '/' } : {}),
    input: entry,
    external: config.external,
    plugins: [
      {
        ...plugin,
        resolveId(source, importer) {
          return source === 'tiny-ui' ? '/node_modules/tiny-ui/index.js' : plugin.resolveId(source, importer)
        },
      },
    ],
  })
  try {
    const chunks = new Map()
    for (const options of outputs) {
      const { output } = await graph.generate({ ...options, dir: outputDir })
      const chunk = output.find((file) => file.isEntry)
      checkRelativePath(chunk.fileName, '文件名')
      if (chunks.has(chunk.fileName)) throw Error('两份产物同名，请分别指定 entryFileNames。')
      chunks.set(chunk.fileName, chunk)
    }
    const files = Array.from(chunks, ([name, chunk]) => ({ path: outputDir + '/' + name, text: chunk.code }))
    function checkFormat(name, pattern) {
      const file = chunks.get(name)
      const ok =
        file && pattern.test(file.code) && file.exports.includes('Button') && file.exports.includes('add')
      return verdict(
        ok,
        !file ? '缺少 ' + name : ok ? name + ' 导出 Button 和 add' : name + ' 的模块格式与扩展名不匹配',
      )
    }
    const external =
      chunks.size === 2 && [...chunks.values()].every((chunk) => chunk.imports.includes('tiny-ui'))
    return result(files, [
      checkFormat('index.mjs', /\bexport\s*\{/),
      checkFormat('index.cjs', /\bexports\.Button\s*=/),
      verdict(
        external,
        external
          ? '两份产物均保留 tiny-ui 引用'
          : chunks.size < 2
            ? '请先生成两份产物'
            : 'tiny-ui 的实现还在产物里',
      ),
    ])
  } finally {
    await graph.close()
  }
}

async function buildOxc(rolldown, task, config) {
  checkObject(config, '配置', ['transform', 'output'])
  const { transform = {}, output = {} } = config
  checkObject(transform, 'transform', ['jsx', 'target'])
  checkObject(output, 'output', ['sourcemap'])
  if (typeof transform.jsx === 'object') {
    checkObject(transform.jsx, 'jsx', ['runtime'])
    checkChoice(transform.jsx.runtime, 'runtime', ['classic', 'automatic'])
  } else checkChoice(transform.jsx, 'jsx', ['react', 'react-jsx', 'preserve'])
  if ('target' in transform && typeof transform.target !== 'string')
    throw Error('transform.target 需要填写字符串，例如 es2019。')
  checkChoice(output.sourcemap, 'sourcemap', [false, true, 'inline', 'hidden'])
  const bundle = await rolldown({
    cwd: '/',
    input: entry,
    transform,
    external: [runtime],
    plugins: [virtualFiles(task.files, task.engine)],
  })
  try {
    const generated = await bundle.generate({ dir: outputDir, format: 'es', minify: false, ...output })
    return generated.output.map((file) => ({
      path: outputDir + '/' + file.fileName,
      text: file.type === 'chunk' ? file.code : file.source,
    }))
  } finally {
    await bundle.close()
  }
}

async function buildEsbuild(build, task, config) {
  checkObject(config, '配置', task.fields)
  checkExternal(config.external)
  const settings = task.id === '07' ? { format: 'esm', external: [runtime], ...config } : config
  const plugin = virtualFiles(task.files)
  const compilation = await build({
    ...settings,
    entryPoints: [entry],
    absWorkingDir: '/',
    bundle: true,
    outdir: outputDir,
    logLevel: 'silent',
    write: false,
    plugins: [
      {
        name: 'gym-modern',
        setup(api) {
          api.onResolve({ filter: /.*/ }, async ({ path, importer, pluginData, kind }) => {
            if (pluginData || path === runtime) return
            if (path === 'tiny-html') {
              // WASM can't walk a disk node_modules tree. Respect packages here
              // and let esbuild match individual external patterns before loading.
              if (settings.packages === 'external') return { path, external: true }
              if (settings.external?.length) {
                const resolved = await api.resolve(path, { kind, resolveDir: '/', pluginData: true })
                if (resolved.external) return { path, external: true }
              }
              return { path: '/node_modules/tiny-html/index.js' }
            }
            return { path: plugin.resolveId(path, importer) }
          })
          api.onLoad({ filter: /.*/ }, ({ path }) => ({
            contents: task.files[path.slice(1)],
            loader: path.endsWith('.tsx') ? 'tsx' : 'js',
          }))
        },
      },
    ],
  })
  return compilation.outputFiles
    .map((file) => ({ path: file.path.slice(1), text: file.text }))
    .sort((a, b) => a.path.localeCompare(b.path))
}

function judgeComponent(files) {
  const script = files.find((file) => file.path === 'output/index.js').text
  const map = files.find((file) => file.path === 'output/index.js.map')
  const sources = map && JSON.parse(map.text)
  const jsx = script.includes(runtime) && script.includes('Title') && !script.includes('React.createElement')
  const syntax = script.includes('Guest') && !script.includes('?.') && !script.includes('??')
  const linked =
    sources?.sources.some((path) => path.endsWith(titlePath)) &&
    sources.mappings &&
    script.includes('sourceMappingURL=index.js.map')
  return result(files, [
    verdict(jsx, jsx ? 'Title 使用 react/jsx-runtime' : '没有找到 JSX 运行时的导入'),
    verdict(syntax, syntax ? '保留 Guest，已转换可选链和空值合并' : '检查 ?. 和 ?? 是否已转换'),
    verdict(
      linked,
      linked ? 'index.js.map 可定位到 Title.tsx' : map ? '脚本未链接独立映射文件' : '缺少独立的 index.js.map',
    ),
  ])
}

function judgeServer(files) {
  const script = files[0].text
  const cjs = script.includes('module.exports =') && script.includes('render:')
  const dynamic = ['process.env.NODE_ENV', 'Shop', 'Preview'].every((name) => script.includes(name))
  const external = script.includes('require("tiny-html")') || script.includes('from "tiny-html"')
  return result(files, [
    verdict(cjs, cjs ? 'CommonJS 模块导出了 render' : '无法从 CommonJS 入口获取 render'),
    verdict(dynamic, dynamic ? '两种环境的文案均已保留' : '构建时已经固定了运行环境'),
    verdict(external, external ? '由服务器加载 tiny-html' : 'tiny-html 的实现被打进了入口'),
  ])
}

export async function runModern(engine, task, config) {
  if (task.id === '06') return buildLibrary(engine, task, config)
  const files =
    task.engine === 'Rolldown'
      ? await buildOxc(engine, task, config)
      : await buildEsbuild(engine, task, config)
  return task.id === '07' ? judgeComponent(files) : judgeServer(files)
}
