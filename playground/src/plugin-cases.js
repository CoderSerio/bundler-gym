import { entry, pathNote } from './paths.js'

const webpackHooks = 'https://webpack.js.org/api/compilation-hooks/#processassets'
const rspackHooks = 'https://rspack.rs/api/plugin-api/compilation-hooks#processassets'

function manifest(engine) {
  const webpack = engine === 'webpack'
  const docs = webpack
    ? 'https://webpack.js.org/contribute/writing-a-plugin/'
    : 'https://rspack.rs/guide/features/plugin'
  const sources = webpack ? 'compiler.webpack.sources' : 'compiler.rspack.sources'
  return {
    id: '12',
    title: '手写第一个打包插件',
    engine,
    level: '入门',
    filename: 'asset-list-plugin.js',
    description:
      '上线脚本需要一张文件清单。请写一个插件，把本次构建的 JS 和 CSS 文件名按升序写成 JSON 数组。每轮都会调用 new AssetListPlugin({ filename })，具体调用方式见 config/plugins.js。',
    files: {
      [entry]: "import './styles.css'\n\ndocument.title = 'Bookshop'\n",
      'config/plugins.js': `// 调用方每轮都会创建一个新实例
import AssetListPlugin from '../asset-list-plugin.js'

export function plugins(hashed) {
  const filename = hashed ? 'assets.json' : 'manifest.json'
  return [new AssetListPlugin({ filename })]
}
`,
      'src/styles.css': 'body { color: navy; }\n',
    },
    fields: [
      'constructor(options)',
      'apply(compiler)',
      'thisCompilation.tap',
      'processAssets.tap',
      sources + '.RawSource',
      'compilation.emitAsset',
    ],
    starter: `${pathNote}
export default class AssetListPlugin {
  constructor(options) {
    // 保存调用方传来的 options.filename
  }

  apply(compiler) {
    const name = 'AssetListPlugin'
    compiler.hooks.thisCompilation.tap(name, compilation => {
      // 监听 processAssets，读取并排序文件名
      // 用 emitAsset 生成 JSON 清单
    })
  }
}`,
    solution: `${pathNote}
export default class AssetListPlugin {
  constructor(options) {
    this.filename = options.filename
  }

  apply(compiler) {
    const name = 'AssetListPlugin'
    const { RawSource } = ${sources}
    compiler.hooks.thisCompilation.tap(name, compilation => {
      compilation.hooks.processAssets.tap(name, assets => {
        const files = Object.keys(assets).sort()
        const json = JSON.stringify(files, null, 2)
        compilation.emitAsset(this.filename, new RawSource(json))
      })
    })
  }
}`,
    hints: [
      '先在构造函数里保存文件名。用 compilation.hooks.processAssets.tap(name, assets => { … }) 注册同步回调。回调里的箭头函数可以读取插件实例上的 this.filename。',
      '先在回调里试试 console.log(Object.keys(assets))。此时只有 JS 和 CSS 两份产物。用 sort() 按字符串升序排列，清单自身不用列入。',
      '从 ' +
        sources +
        ' 取出 RawSource。把数组转为 JSON 文本，再调用 compilation.emitAsset(this.filename, new RawSource(text))。',
    ],
    explanation:
      '构造函数保存调用方指定的文件名。打包器调用 apply 时还没有产物，所以先注册回调。在 processAssets 阶段取出文件名、排序，再生成清单。把名称保存在实例上，两次构建就可以传入不同的选项。',
    titles: ['清单格式', '文件列表', '更换参数'],
    checks: [
      '首次构建生成 manifest.json，内容为字符串数组',
      '数组依次为 index.css、index.js，不带 output/ 前缀',
      '第二轮改用 assets.json，清单跟随带哈希的文件名更新',
    ],
    diagram: [
      ['首次构建', '启用哈希后'],
      ['JS', 'index.js', 'index.a1b2.js'],
      ['JSON', 'manifest.json', 'assets.json'],
    ],
    docs,
    knowledge: {
      title: '插件的参数从哪里来？',
      intro: '顺着一次构建看一遍。调用方传入选项，打包器把控制权交给插件，插件再选择合适的时机读写产物。',
      sections: [
        {
          heading: '第一步，记住选项',
          text: '调用方写下 `new AssetListPlugin({ filename: "manifest.json" })` 时，`constructor(options)` 就会收到这个对象。把文件名存到 `this.filename`，稍后还能取到它。',
        },
        {
          heading: '第二步，注册回调',
          text: '打包器调用 `apply(compiler)`。这里的 `compiler` 负责整个构建流程。用 `compiler.hooks.thisCompilation.tap(name, callback)` 监听每次新建的编译任务。第一个参数是插件名，回调收到的 `compilation` 只属于这次编译。',
        },
        {
          heading: '第三步，交付清单',
          text: '在 `compilation.hooks.processAssets` 上用 `tap` 注册同步回调。参数 `assets` 按文件名保存产物。将 JSON 文本包装成 `RawSource` 后，调用 `compilation.emitAsset(filename, source)`，清单就会和脚本一起输出。',
        },
      ],
      sources: [
        { title: engine + ' · 编写插件', url: docs },
        {
          title: engine + ' · thisCompilation',
          url: webpack
            ? 'https://webpack.js.org/api/compiler-hooks/#thiscompilation'
            : 'https://rspack.rs/api/plugin-api/compiler-hooks#thiscompilation',
        },
        { title: engine + ' · processAssets', url: webpack ? webpackHooks : rspackHooks },
      ],
    },
  }
}

function translations(engine) {
  const docs = engine === 'webpack' ? webpackHooks : rspackHooks
  const sources = engine === 'webpack' ? 'compiler.webpack.sources' : 'compiler.rspack.sources'
  const plugin = (collect) => `${pathNote}
// 已提供 acorn 和 walk，可直接使用
export default class I18nPlugin {
  constructor(options) {
    this.filename = options.filename
  }

  collect(code, keys) {
${collect}
  }

  apply(compiler) {
    const name = 'I18nPlugin'
    const { RawSource } = ${sources}
    compiler.hooks.thisCompilation.tap(name, compilation => {
      compilation.hooks.processAssets.tap(name, assets => {
        const keys = new Set()
        for (const [file, source] of Object.entries(assets)) {
          if (file.endsWith('.js')) this.collect(source.source().toString(), keys)
        }
        const json = JSON.stringify([...keys].sort(), null, 2)
        compilation.emitAsset(this.filename, new RawSource(json))
      })
    })
  }
}`
  return {
    id: '13',
    title: '用 AST 提取翻译键',
    filename: 'i18n-plugin.js',
    engine,
    level: '进阶',
    description:
      '沿用第 11 题的文本匹配方式，连示例字符串里的 t(…) 也会被收进清单。请在上一题的插件基础上补全 collect(code, keys)，用抽象语法树（AST）识别真正的翻译调用。已预装 acorn 和 walk，可直接使用。',
    files: {
      [entry]: `document.title = t('shop.title')
document.querySelector('button').textContent = t('cart.add')
console.log(t('shop.title'))

// 下面几种写法都应忽略
console.log("t('demo.sample')")
window.i18n.t('widget.title')
t(window.currentKey)
t(42)
t()
`,
      'src/payment.js': `document.title = t('payment.title')
console.log(t('cart.add'), t('payment.total', { count: 2 }))
`,
    },
    fields: ['collect(code, keys)', 'acorn.parse', 'walk.simple', 'CallExpression', 'keys.add'],
    starter: plugin(`    // 用 acorn.parse 把脚本文本解析成 AST
    // 用 walk.simple 访问每个 CallExpression
    // 符合条件时调用 keys.add(翻译键)`),
    solution: plugin(`    const ast = acorn.parse(code, { ecmaVersion: 'latest' })
    walk.simple(ast, {
      CallExpression(node) {
        const { callee, arguments: args } = node
        if (callee.type !== 'Identifier' || callee.name !== 't') return
        const first = args[0]
        if (first?.type === 'Literal' && typeof first.value === 'string') {
          keys.add(first.value)
        }
      }
    })`),
    hints: [
      "从 acorn.parse(code, { ecmaVersion: 'latest' }) 得到 ast，然后调用 walk.simple(ast, { CallExpression(node) { … } })。",
      "t('hello') 的 callee 是名为 t 的 Identifier。对象方法的 callee 是 MemberExpression。字符串中的示例不会生成调用节点。",
      '检查 node.arguments[0] 是否为 Literal，且 value 是字符串。把 value 加入 keys，模板会负责跨文件去重、排序和输出。',
    ],
    explanation:
      '每次读到一个 JS 文件就解析它，访问其中的调用表达式。先看被调用的函数，再看第一个参数。所有脚本共享同一个 Set，第二轮新增的支付分包也会参与统计。清单名称由构造参数 options.filename 指定。',
    titles: ['解析脚本', '识别调用', '合并分包'],
    checks: [
      '两轮均用 acorn.parse 解析构建后的脚本',
      '只提取直接调用 t 时作为首个参数的字符串字面量，写入 i18n.keys.json',
      '第二轮更换标题并异步加载支付模块，合并所有 JS 的键、去重并升序排列',
    ],
    diagram: [
      ['脚本中的写法', '收集结果'],
      ['JS', "t('cart.add')", 'cart.add'],
      ['JS', 't(currentKey)', '忽略'],
    ],
    docs,
    knowledge: {
      title: '如何区分代码和长得像代码的文字？',
      intro:
        '试着比较 `t("ok")` 和 `"t(\'ok\')"`。前者调用函数，后者只是一段文字。解析器会将两者表示成不同的节点。',
      sections: [
        {
          heading: '读懂一棵小树',
          text: '用 `acorn.parse` 将脚本文本变成 AST。直接调用 `t("ok")` 时，调用节点类型是 `CallExpression`。它的 `callee` 是一个名字为 `t` 的 `Identifier`，`arguments[0]` 是值为 `"ok"` 的 `Literal`。',
        },
        {
          heading: '只访问感兴趣的节点',
          text: '`walk.simple(ast, visitors)` 会遍历整棵树。把处理函数放在 `visitors.CallExpression` 上，就能识别嵌套调用。检查 `callee.type` 可以排除对象方法，检查 `typeof first.value` 可以排除数字。',
        },
        {
          heading: '把多个文件合并成一份清单',
          text: '用 `source.source().toString()` 取得脚本文本。每次编译创建一个 `Set`，所有分包向里面添加键，最后统一排序。本题关闭压缩且约定翻译函数名为 `t`，实际项目还需考虑变量重命名和同名函数的作用域。',
        },
      ],
      sources: [
        { title: engine + ' · 读取构建产物', url: docs },
        {
          title: 'Acorn · 解析 JavaScript',
          url: 'https://github.com/acornjs/acorn/blob/master/acorn/README.md',
        },
        {
          title: 'acorn-walk · simple 遍历',
          url: 'https://github.com/acornjs/acorn/blob/master/acorn-walk/README.md',
        },
        {
          title: 'ESTree · 调用表达式',
          url: 'https://github.com/estree/estree/blob/master/es5.md#callexpression',
        },
      ],
    },
  }
}

export function pluginCases() {
  return [manifest, translations].flatMap((make) => ['webpack', 'Rspack'].map(make))
}
