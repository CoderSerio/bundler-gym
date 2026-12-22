import { entry, pathNote } from './paths.js'
import { verdict } from './judge.js'
import { checkObject } from './rollup-case.js'
import { compile } from './runtime-cases.js'

function dependencies(engine) {
  const docs =
    engine === 'webpack'
      ? 'https://webpack.js.org/configuration/resolve/#resolvealias'
      : 'https://rspack.rs/config/resolve#resolvealias'
  return {
    id: '10',
    title: '断开循环，替换幽灵依赖',
    engine,
    level: '进阶',
    description:
      '入口能用 lodash，只因为上层目录碰巧装了它。另一处故障藏在 a 和 b 之间，b 读到的 aValue 有时是空的。请用别名把这两处引用指向项目里已有的独立实现。',
    files: {
      [entry]:
        "const { chunk } = require('lodash')\nconst a = require('./a')\nconsole.log(chunk([1, 2, 3], 2), a)\n",
      'src/a.js': "const b = require('./b')\nmodule.exports = { aValue: 'A', fromB: b.bValue }\n",
      'src/b.js': "const { aValue } = require('values')\nmodule.exports = { bValue: 'B', fromA: aValue }\n",
      'src/shared.js': "exports.aValue = 'A'\n",
      'src/chunk.js': `exports.chunk = (items, size) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size)
  )
`,
      'package.json': '{\n  "name": "report",\n  "dependencies": {}\n}\n',
      'node_modules/lodash/index.js':
        '// 模拟工作区中碰巧可用的依赖\nexports.chunk = (xs, size) => [xs.slice(0, size), xs.slice(size)]\n',
    },
    fields: ['resolve.alias'],
    starter: `${pathNote}
{
  resolve: {
    alias: {
      values: './a.js',
    },
  },
}`,
    solution: `${pathNote}
{
  resolve: {
    alias: {
      values: './shared.js',
      lodash: './chunk.js',
    },
  },
}`,
    hints: [
      '先顺着 require 看一圈。a 引用了 b，b 里的 values 又指向谁？',
      '让 values 指向只提供 aValue 的文件。另一个别名以 lodash 为键，指向导出 chunk 的本地文件。两个引入点都在 src/ 下。',
    ],
    explanation:
      '把 values 改到 shared.js，b 就可以直接读取常量。再把 lodash 映射到本地的 chunk.js，构建就不依赖上层安装的包了。真实项目如果仍要使用 lodash，应该在当前包里明确声明它。',
    titles: ['本地实现', '断开循环', '保留业务'],
    checks: [
      '使用 src/chunk.js，不引入未声明的 lodash',
      '让 b 从独立的 shared.js 读取 aValue',
      '保留入口、a 和 b 模块的业务逻辑',
    ],
    diagram: [
      ['原始依赖', '调整后'],
      ['JS', 'a → b → a', 'a → b → shared'],
      ['JS', 'lodash', 'chunk.js'],
    ],
    docs,
    knowledge: {
      title: '为什么在我的电脑上就能跑？',
      intro: '环境可能掩盖两种问题。一个模块靠安装位置碰巧可用，另一个靠加载顺序碰巧拿到了值。',
      sections: [
        {
          heading: '幽灵依赖',
          text: '项目直接用了某个包，自己的 `package.json` 却没有声明它。工作区里其他包的安装结果可能让解析成功，单独部署就可能出错。',
        },
        {
          heading: '循环加载',
          text: 'CommonJS 允许模块在执行结束前被再次引用。此时拿到的导出可能还不完整。把双方都要读的值放到独立模块，就能拆开这条环路。',
        },
        {
          heading: '用别名改变解析结果',
          text: '本题源码只读，`resolve.alias` 可以把一个导入请求改指向已备好的本地实现。这里以发起请求的模块为起点解析相对路径。',
        },
      ],
      sources: [
        { title: engine + ' · 模块别名', url: docs },
        { title: 'Node.js · CommonJS 循环加载', url: 'https://nodejs.org/api/modules.html#cycles' },
        {
          title: 'npm · 声明项目依赖',
          url: 'https://docs.npmjs.com/cli/v11/configuring-npm/package-json#dependencies',
        },
      ],
    },
  }
}

function pluginTask(engine) {
  const docs =
    engine === 'webpack'
      ? 'https://webpack.js.org/configuration/optimization/#optimizationnodeenv'
      : 'https://rspack.rs/config/optimization#optimizationnodeenv'
  return {
    id: '11',
    title: '让调试文案留在开发环境',
    engine,
    level: '进阶',
    description:
      '翻译团队收到的清单里多了一条调试文案。项目内置了文案收集插件，会扫描构建后的脚本。请切换编译期环境，并把正式脚本发布为 app.js，让插件只收集用户会看到的文案。',
    files: {
      [entry]: `const t = key => key
document.title = t('shop.title')
document.querySelector('button').textContent = t('cart.add')

if (process.env.NODE_ENV !== 'production') {
  console.log(t('debug.panel'))
}
`,
    },
    fields: ['optimization.nodeEnv', 'output.filename'],
    starter: `${pathNote}
{
  optimization: { nodeEnv: 'development' },
  output: { filename: '[name].js' },
}`,
    solution: `${pathNote}
{
  optimization: { nodeEnv: 'production' },
  output: { filename: 'app.js' },
}`,
    hints: [
      '对照 src/index.js 和 output/i18n.keys.json。哪个条件会让 debug.panel 出现在脚本里？',
      'nodeEnv 在编译时替换 process.env.NODE_ENV。脚本的完整名称由 output.filename 控制。',
    ],
    explanation:
      '把 nodeEnv 设为 production，打包器就能在构建时排除调试分支。插件在脚本生成后扫描 t 调用，因此清单也会跟着变化。再把脚本名改成 app.js。',
    titles: ['发布脚本', '调试分支', '文案清单'],
    checks: [
      '发布 output/app.js，保留页面标题与购物车按钮',
      '脚本中没有调试文案和调试日志',
      'i18n.keys.json 只包含 shop.title 和 cart.add',
    ],
    diagram: [
      ['开发构建', '正式发布'],
      ['JS', 'index.js', 'app.js'],
      ['JSON', '3 条文案', '2 条文案'],
    ],
    docs,
    knowledge: {
      title: '插件什么时候读取代码？',
      intro: '扫描原始文件可以看到所有文案。扫描发布脚本只会看到构建后仍然存在的调用。时机决定了结果。',
      sections: [
        {
          heading: '编译时常量',
          text: '`optimization.nodeEnv` 借助 DefinePlugin 替换 `process.env.NODE_ENV`。当条件能在构建时确定，打包器就能移除不会执行的分支。',
        },
        {
          heading: '从模块到产物',
          text: 'Loader 可以转换单个输入模块。插件可以参与整个构建，本题的插件在 `processAssets` 阶段读取脚本，再用 `emitAsset` 发出清单。',
        },
        {
          heading: '这个例子的范围',
          text: '练习只处理参数为固定字符串的 `t()` 调用，并关闭压缩以便阅读。真实项目还要考虑动态文案、变量改名和不同的语法形式。',
        },
      ],
      sources: [
        { title: engine + ' · 编译环境常量', url: docs },
        {
          title: engine + ' · 处理构建产物',
          url:
            engine === 'webpack'
              ? 'https://webpack.js.org/contribute/writing-a-plugin/'
              : 'https://rspack.rs/api/plugin-api/compilation-hooks#processassets',
        },
      ],
    },
  }
}

export function advancedCases() {
  return [dependencies, pluginTask].flatMap((make) => ['webpack', 'Rspack'].map(make))
}

async function resolveCases(module, task, config) {
  checkObject(config, '配置', ['resolve'])
  checkObject(config.resolve, 'resolve', ['alias'])
  const { alias } = config.resolve
  checkObject(alias, 'resolve.alias', ['values', 'values$', 'lodash', 'lodash$'])
  // Only the two imports in the exercise can change. Never allow loader syntax.
  for (const [key, target] of Object.entries(alias)) {
    const allowed = key.startsWith('values') ? ['a', 'shared'] : ['chunk']
    if (
      typeof target !== 'string' ||
      !allowed.some((name) =>
        ['./' + name, '/src/' + name].some((path) => target === path || target === path + '.js'),
      )
    )
      throw Error(key + ' 请指向 src 中导出相同接口的模块。')
  }
  if (!alias.values && !alias.values$) throw Error('需要用 values 别名告诉 b 从哪里读取 aValue。')
  const resources = new Set()
  const build = await compile(
    module,
    task.files,
    { mode: 'none', resolve: { alias } },
    '解析依赖',
    (stats) => {
      for (const node of stats.compilation.modules) resources.add(node.resource)
    },
  )
  const local = resources.has('/src/chunk.js') && !resources.has('/node_modules/lodash/index.js')
  const shared = resources.has('/src/shared.js')
  const business = ['index', 'a', 'b'].every((name) => resources.has('/src/' + name + '.js'))
  return {
    builds: [build],
    checks: [
      verdict(local, local ? 'src/chunk.js' : '仍在使用 node_modules/lodash'),
      verdict(shared, shared ? 'a → b → shared' : 'a → b → a 仍然成环'),
      verdict(business, business ? '入口、a 和 b 均已打包' : '业务模块缺失'),
    ],
  }
}

// The fixture only uses direct calls with literal keys. The plugin scans emitted
// JS, not user input, and is installed by the exercise rather than the editor.
const collectKeys = {
  apply(compiler) {
    const name = 'GymTranslations'
    compiler.hooks.thisCompilation.tap(name, (compilation) => {
      compilation.hooks.processAssets.tap(name, () => {
        const keys = new Set()
        for (const asset of compilation.getAssets()) {
          if (!asset.name.endsWith('.js')) continue
          const text = asset.source.source().toString()
          for (const match of text.matchAll(/\bt\(\s*['"]([\w.]+)['"]\s*\)/g)) keys.add(match[1])
        }
        compilation.emitAsset(
          'i18n.keys.json',
          new compiler.webpack.sources.RawSource(JSON.stringify([...keys].sort(), null, 2)),
        )
      })
    })
  },
}

async function runPlugin(module, task, config) {
  checkObject(config, '配置', ['output', 'optimization'])
  const { output = {}, optimization = {} } = config
  checkObject(output, 'output', ['filename'])
  checkObject(optimization, 'optimization', ['nodeEnv'])
  if (
    output.filename !== undefined &&
    (typeof output.filename !== 'string' || !/^(?:\[name\]|[\w-]+)\.js$/.test(output.filename))
  )
    throw Error('filename 请填写一个以 .js 结尾的文件名。')
  if (![undefined, false, 'development', 'test', 'production'].includes(optimization.nodeEnv))
    throw Error('nodeEnv 可选 development、test、production 或 false。')
  const build = await compile(
    module,
    task.files,
    { mode: 'none', output, optimization, plugins: [collectKeys] },
    '发布构建',
  )
  const js = build.files.find((f) => f.path.endsWith('.js'))
  const list = build.files.find((f) => f.path === 'output/i18n.keys.json')
  const keys = JSON.parse(list.text)
  const clean = !/debug\.panel|console\.log/.test(js.text)
  return {
    builds: [build],
    checks: [
      verdict(
        js.path === 'output/app.js' && js.text.includes('shop.title') && js.text.includes('cart.add'),
        js.path,
      ),
      verdict(clean, clean ? '调试分支已移除' : '脚本里仍有调试代码'),
      verdict(keys.join(',') === 'cart.add,shop.title', keys.join(' · ') || '未收集到文案'),
    ],
  }
}

export function runAdvanced(module, task, config) {
  return task.id === '10' ? resolveCases(module, task, config) : runPlugin(module, task, config)
}
