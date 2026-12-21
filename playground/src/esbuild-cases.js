export function esbuildCases(sources) {
  return [
    {
      id: '00',
      title: '打包第一个页面',
      engine: 'esbuild',
      level: '入门',
      description:
        '页面准备上线了。HTML 已经写好了脚本和样式的引用路径，请把入口和它导入的 CSS 一起打包，生成两个指定文件，并控制总体积。',
      files: sources['00'],
      starter: `{
  entryPoints: ['src/index.js'],
  outdir: 'dist',
  bundle: false,
  entryNames: '[name]',
  minify: false,
}`,
      solution: `{
  entryPoints: ['src/index.js'],
  outdir: 'dist',
  bundle: true,
  entryNames: 'bundle',
  minify: true,
}`,
      hints: [
        '让 esbuild 跟着 import 查找依赖。只有处理了样式依赖，才会生成独立的 CSS。',
        '用 entryNames 控制入口文件名，扩展名由打包器补齐。minify 可以同时压缩脚本和样式。',
      ],
      explanation:
        'bundle 会收集入口依赖，遇到 CSS 就单独输出样式表。entryNames 写成 bundle 后，两个文件共用同一个名称。开启 minify 可以去除多余的空白并缩短局部变量名。',
      checks: [
        '生成 dist/bundle.js，包含页面逻辑',
        '生成 dist/bundle.css，保留页面样式',
        '两份文件合计不超过 560 B',
      ],
      docs: 'https://esbuild.github.io/api/#bundle',
    },
    {
      id: '01',
      title: '用内容哈希管理缓存',
      engine: 'esbuild',
      level: '入门',
      description:
        '首页改了欢迎语，用户刷新后却还看到旧文案。每次发布都覆盖同名文件，浏览器还在用缓存里的旧脚本。请调整文件命名，让浏览器只下载有变化的文件。',
      files: sources['01'],
      starter: `{
  entryPoints: ['src/index.js'],
  outdir: 'dist',
  bundle: true,

  // 调整入口文件的命名规则
  entryNames: '[name]',
}`,
      solution: `{
  entryPoints: ['src/index.js'],
  outdir: 'dist',
  bundle: true,
  entryNames: '[name]-[hash]',
}`,
      hints: [
        '先运行一次，切到「构建产物」，比较三次构建的 JS 和 CSS 文件名。只有第三次的 JS 内容变了。',
        'entryNames 可以组合占位符。[name] 表示入口名，[hash] 根据产物内容生成，扩展名会自动补上。',
      ],
      explanation:
        '把 [hash] 放进入口文件名。JS 内容改变时，新 URL 会让浏览器请求新版。CSS 内容保持不变，原来的 URL 仍可命中缓存。分隔符和目录可以自己选。',
      checks: [
        '源码不变时，重复构建得到相同文件名',
        '只改欢迎语后，JS 文件名随之变化',
        '样式未改动，CSS 文件名保持不变',
      ],
      docs: 'https://esbuild.github.io/api/#entry-names',
    },
    {
      id: '02',
      title: '移除没用到的函数',
      engine: 'esbuild',
      level: '进阶',
      description:
        '计算器只调用了加法，减法函数却跟着进了包。上次优化还误删了旧模块的初始化日志。请清理未使用的代码，同时保留页面依赖的行为。',
      files: sources['02'],
      starter: `{
  entryPoints: ['src/index.js'],
  outdir: 'dist',
  bundle: true,
  treeShaking: false,
  drop: ['console'],
}`,
      solution: `{
  entryPoints: ['src/index.js'],
  outdir: 'dist',
  bundle: true,
  treeShaking: true,
}`,
      hints: [
        '对比 math.js 和构建产物。add 被入口调用了，sub 和 heavyUnused 都没有被使用。',
        '启用 treeShaking，让打包器推断哪些声明可以删除。再检查 drop 是否把有用的日志也删了。',
      ],
      explanation:
        'ESM 的具名导出让 esbuild 可以移除未引用的声明。打包时默认就会开启 tree shaking，删掉显式的 false 也能通过。drop 会直接删除指定语句，初始化日志需要保留。',
      checks: [
        '保留 add 函数和入口中的调用',
        '移除 sub 和 heavyUnused 两个函数',
        '保留旧模块的初始化日志和样式',
      ],
      docs: 'https://esbuild.github.io/api/#tree-shaking',
    },
  ]
}

// Each exercise exposes a small, documented subset of the native build API.
export const options = {
  '00': ['entryPoints', 'outdir', 'bundle', 'entryNames', 'minify', 'outfile'],
  '01': ['entryPoints', 'outdir', 'bundle', 'entryNames', 'minify'],
  '02': ['entryPoints', 'outdir', 'bundle', 'treeShaking', 'drop'],
}

function validate(id, config) {
  const unknown = Object.keys(config).filter((k) => !options[id].includes(k))
  if (unknown.length)
    throw Error('本题不支持 ' + unknown.join('、') + '。可用字段为 ' + options[id].join('、') + '。')
  const entries = config.entryPoints
  if (
    !Array.isArray(entries) ||
    entries.length !== 1 ||
    typeof entries[0] !== 'string' ||
    !/^(?:\.\/|\/)?src\/index\.js$/.test(entries[0])
  ) {
    throw Error("请将 entryPoints 设为只包含 'src/index.js' 的数组。")
  }
  if (!config.outdir && !config.outfile) throw Error('需要指定输出目录 outdir。')
  for (const key of ['entryNames', 'outdir', 'outfile']) {
    const value = config[key]
    if (
      value !== undefined &&
      (typeof value !== 'string' ||
        !value ||
        value.length > 120 ||
        value.includes('..') ||
        /[\0-\x1f\\]/.test(value))
    ) {
      throw Error(key + ' 需要简短的项目内路径。')
    }
  }
}

function virtualFiles(files) {
  return {
    name: 'gym',
    setup(build) {
      build.onResolve({ filter: /.*/ }, ({ path, importer }) => {
        const name = new URL(path, 'https://gym.invalid' + (importer || '/')).pathname.slice(1)
        const found = [name, name + '.js'].find((key) => Object.hasOwn(files, key))
        if (!found) return { errors: [{ text: '项目里找不到 ' + path }] }
        return { path: '/' + found, namespace: 'file' }
      })
      build.onLoad({ filter: /.*/, namespace: 'file' }, ({ path }) => ({
        contents: files[path.slice(1)],
        loader: path.endsWith('.css') ? 'css' : 'js',
      }))
    },
  }
}

const verdict = (pass, detail) => ({ pass: Boolean(pass), detail })

export async function runEsbuild(build, task, config) {
  validate(task.id, config)
  const builds = []
  async function compile(files, label) {
    const result = await build({
      ...config,
      absWorkingDir: '/',
      plugins: [virtualFiles(files)],
      write: false,
      metafile: true,
      logLevel: 'silent',
    })
    const artifacts = result.outputFiles.map((file) => ({ path: file.path.slice(1), text: file.text }))
    builds.push({ label, files: artifacts })
    const byExt = (ext) => artifacts.find((f) => f.path.endsWith(ext))
    return {
      js: byExt('.js'),
      css: byExt('.css'),
      outputs: result.metafile.outputs,
      bytes: result.outputFiles.reduce((n, f) => n + f.contents.length, 0),
    }
  }

  const { files } = task
  const { js, css, outputs, bytes } = await compile(files, '首次构建')
  let checks
  if (task.id === '00') {
    const page = outputs['dist/bundle.js']
    const style = outputs['dist/bundle.css']
    checks = [
      verdict(page?.entryPoint === 'src/index.js' && page.imports.length === 0, js?.path ?? '未生成 JS'),
      verdict(
        page?.cssBundle === 'dist/bundle.css' && style?.inputs['src/styles.css']?.bytesInOutput > 0,
        css?.path ?? '没有找到独立的 CSS 文件',
      ),
      verdict(js && css && bytes <= 560, css ? '实际体积 ' + bytes + ' B' : '缺少样式表，暂时无法比较总体积'),
    ]
  } else if (task.id === '01') {
    const repeat = await compile(files, '原样重建')
    const entry = 'src/index.js'
    const changed = await compile(
      { ...files, [entry]: files[entry].replace('Build-Gym', 'Build-Gym 2.0') },
      '修改欢迎语',
    )
    const pair = (a, b) => (a && b ? a.path + ' → ' + b.path : '未生成所需文件，请检查 bundle')
    checks = [
      verdict(js && css && js.path === repeat.js?.path && css.path === repeat.css?.path, pair(js, repeat.js)),
      verdict(
        js && changed.js && js.text !== changed.js.text && js.path !== changed.js.path,
        pair(js, changed.js),
      ),
      verdict(css && css.path === changed.css?.path && css.text === changed.css.text, pair(css, changed.css)),
    ]
  } else {
    const code = js?.text || ''
    const unused = ['sub', 'heavyUnused'].filter((name) => code.includes('function ' + name + '('))
    const log = code.includes('console.log("[legacy] side effect executed")')
    checks = [
      verdict(
        code.includes('function add(') && code.includes('add(1, 2)'),
        code.includes('function add(') ? '入口调用了 add(1, 2)' : '未打包加法模块',
      ),
      verdict(
        !unused.length && code.includes('function add('),
        !code.includes('function add(')
          ? '请先打包工具模块'
          : unused.length
            ? '仍然包含 ' + unused.join('、')
            : '未发现多余函数',
      ),
      verdict(
        log && css?.text.includes('padding'),
        !log ? '初始化日志已丢失' : css ? '日志和样式均保留' : '未生成样式表',
      ),
    ]
  }
  return { checks, builds }
}
