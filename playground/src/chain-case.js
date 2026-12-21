import { entry, pathNote } from './paths.js'

export const defaults = { script: 'preview.js', filename: 'preview.json', prefix: 'shop.' }
const docs = 'https://rsbuild.rs/config/tools/bundler-chain'

function chainCase(engine) {
  return {
    id: '14',
    title: '用 bundlerChain 调整插件参数',
    engine,
    level: '进阶',
    filename: 'bundler-chain.js',
    description:
      '上一关的文案插件已经接入商店，还多了按前缀筛选的功能。开发时仍需预览文件，正式发布时要给脚本和清单改名。请补全 bundlerChain 回调，在原有配置上修改，保留插件的筛选条件。',
    files: {
      [entry]: `const t = key => key

document.title = t('shop.title')
document.querySelector('button').textContent = t('shop.buy')
document.querySelector('footer').textContent = t('common.help')
document.querySelector('aside').textContent = t('shopping.total')

if (process.env.NODE_ENV !== 'production') {
  console.log(t('shop.preview'))
}
`,
      'config/base.js': `// 练习已注册文案插件。prefix 指定要收录的键名前缀。
chain.output.filename('${defaults.script}')
chain.plugin('i18n').use(I18nPlugin, [{
  filename: '${defaults.filename}',
  prefix: '${defaults.prefix}',
}])

// 接着调用你写的 bundlerChain(chain, { isProd })
`,
    },
    starter: `${pathNote}
// 已有配置见 config/base.js
export default function bundlerChain(chain, { isProd }) {
  // 仅在生产环境修改脚本名和 i18n 插件的参数
}`,
    solution: `${pathNote}
export default function bundlerChain(chain, { isProd }) {
  if (!isProd) return

  chain.output.filename('app.js')
  chain.plugin('i18n').tap(([options]) => [
    { ...options, filename: 'i18n.json' },
  ])
}`,
    fields: ['chain.output.filename', "chain.plugin('i18n').tap", 'isProd'],
    hints: [
      '先打开项目文件里的 config/base.js。isProd 为 false 时可以直接返回，把预览配置原样保留。',
      'chain.output.filename 控制脚本名。插件的 tap 接收构造参数数组，请返回一个新数组，复制第一个参数中的已有选项，再覆盖 filename。',
    ],
    explanation:
      '开发模式直接返回。生产模式先改脚本名，再按 i18n 这个 ID 找到已有插件。tap 收到的是传给构造函数的参数数组，用展开语法保留 prefix，只覆盖清单文件名。比较两轮产物，还可以看到生产构建排除了预览文案。',
    checks: [
      '开发环境保留 preview.js 和 preview.json，清单包含 shop.preview',
      '生产环境输出 app.js 和 i18n.json',
      '保留插件的 shop. 前缀过滤，正式清单只含 shop.buy 和 shop.title',
    ],
    titles: ['开发预览', '发布文件', '插件参数'],
    diagram: [
      ['开发环境', '生产环境'],
      ['JS', 'preview.js', 'app.js'],
      ['JSON', 'preview.json', 'i18n.json'],
    ],
    docs,
    knowledge: {
      title: '已有插件该怎么改？',
      intro:
        '团队共用一份构建配置时，插件的排列顺序可能变化。rspack-chain 可以给插件分配固定的 ID，后续配置通过 ID 找到它。',
      sections: [
        {
          heading: '先找到修改时机',
          text: 'Rsbuild 的 `tools.bundlerChain` 接收配置链和工具对象。每次构建都会传入当前环境，`isProd` 可以用来隔离发布逻辑。',
        },
        {
          heading: '注册和修改分两步',
          text: "基础配置用 `chain.plugin('i18n').use(I18nPlugin, [options])` 注册插件。后续用 `tap` 接收和返回整个参数数组。若只返回新的文件名，其他选项就会丢失。",
        },
        {
          heading: '两轮产物能告诉你什么',
          text: '只看脚本名无法判断插件参数是否正确。打开两份 JSON，检查预览文案是否只在开发环境出现，以及common.help 和 shopping.total 是否被过滤。',
        },
        {
          heading: '练习范围',
          text: `这里使用真实的 rspack-chain，提供 Rsbuild 回调中的同步配置和 \`isProd\`。练习只把脚本名和插件选项交给 ${engine} 构建，不启动完整的 Rsbuild 项目。`,
        },
      ],
      sources: [
        { title: 'Rsbuild · tools.bundlerChain', url: docs },
        {
          title: 'rspack-chain · 插件注册与参数修改',
          url: 'https://github.com/rstackjs/rspack-chain#plugins-modify-arguments',
        },
        {
          title: engine + ' · 脚本输出文件名',
          url:
            engine === 'webpack'
              ? 'https://webpack.js.org/configuration/output/#outputfilename'
              : 'https://rspack.rs/config/output#outputfilename',
        },
      ],
    },
  }
}

export function chainCases() {
  return ['webpack', 'Rspack'].map(chainCase)
}
