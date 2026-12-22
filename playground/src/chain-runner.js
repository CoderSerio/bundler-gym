import { parse } from 'acorn'
import { simple } from 'acorn-walk'
import { checkObject } from './rollup-case.js'
import { compile } from './runtime-cases.js'
import { verdict } from './judge.js'
import { defaults } from './chain-case.js'

function i18nPlugin(filename, prefix = '') {
  return {
    apply(compiler) {
      compiler.hooks.thisCompilation.tap('I18nPlugin', (compilation) => {
        compilation.hooks.processAssets.tap('I18nPlugin', () => {
          const keys = new Set()
          for (const asset of compilation.getAssets()) {
            if (!asset.name.endsWith('.js')) continue
            const ast = parse(asset.source.source().toString(), { ecmaVersion: 'latest' })
            simple(ast, {
              CallExpression({ callee, arguments: args }) {
                if (callee.type !== 'Identifier' || callee.name !== 't') return
                const key = args[0]
                if (key?.type === 'Literal' && typeof key.value === 'string' && key.value.startsWith(prefix))
                  keys.add(key.value)
              },
            })
          }
          const text = JSON.stringify([...keys].sort(), null, 2)
          compilation.emitAsset(filename, new compiler.webpack.sources.RawSource(text))
        })
      })
    },
  }
}

// Treat the serialized output from QuickJS as untrusted. Only forward three
// bounded strings to the compiler, never raw config or plugin instances.
function settings(config, mode) {
  checkObject(config, '构建参数', ['script', 'filename', 'prefix'])
  const { script, filename, prefix } = config
  if (typeof script !== 'string' || !/^[\w-][\w.-]{0,80}\.js$/.test(script))
    throw Error('请用 chain.output.filename 设置不带路径的 .js 文件名。')
  if (typeof filename !== 'string' || !/^[\w-][\w.-]{0,80}\.json$/.test(filename))
    throw Error('插件选项 filename 需要一个不带路径的 .json 文件名。')
  if (prefix !== undefined && (typeof prefix !== 'string' || prefix.length > 80))
    throw Error('插件选项 prefix 应为短字符串。')
  return { mode, output: { filename: script }, plugins: [i18nPlugin(filename, prefix)] }
}

function inspect(build) {
  const script = build.files.find((file) => file.path.endsWith('.js'))
  const json = build.files.find((file) => file.path.endsWith('.json'))
  return {
    script: script.path.slice('output/'.length),
    filename: json.path.slice('output/'.length),
    keys: JSON.parse(json.text),
  }
}

export async function runChain(module, task, configure) {
  const dev = settings(configure(false), 'development')
  const prod = settings(configure(true), 'production')
  const preview = await compile(module, task.files, dev, '开发环境')
  const release = await compile(module, task.files, prod, '生产环境')
  const a = inspect(preview)
  const b = inspect(release)
  const unchanged = a.script === defaults.script && a.filename === defaults.filename
  const previewKeys = a.keys.join(',') === 'shop.buy,shop.preview,shop.title'
  const filtered = b.keys.join(',') === 'shop.buy,shop.title'
  return {
    builds: [preview, release],
    checks: [
      verdict(
        unchanged && previewKeys,
        unchanged && !previewKeys ? '预览清单的文案有变化' : a.script + ' · ' + a.filename,
      ),
      verdict(b.script === 'app.js' && b.filename === 'i18n.json', b.script + ' · ' + b.filename),
      verdict(filtered, b.keys.join(' · ') || '正式清单为空，请检查 prefix'),
    ],
  }
}
