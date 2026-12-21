import { RspackChain } from 'rspack-chain'
import { defaults } from './chain-case.js'

// This constructor stays inside QuickJS. The worker recreates the actual plugin
// from primitive options and never passes a guest object to the compiler.
class I18nPlugin {
  constructor(options) {
    this.options = options
  }
}

export function configure(callback, isProd) {
  const chain = new RspackChain()
  const { script, filename, prefix } = defaults
  chain.output.filename(script)
  chain.plugin('i18n').use(I18nPlugin, [{ filename, prefix }])
  const result = callback(chain, { isProd })
  if (typeof result?.then === 'function') throw Error('本题请使用同步的 bundlerChain 回调。')

  const config = chain.toConfig()
  const plugin = config.plugins?.[0]
  if (config.plugins?.length !== 1 || !(plugin instanceof I18nPlugin) || !chain.plugins.has('i18n'))
    throw Error("请保留已有的 i18n 插件，用 chain.plugin('i18n').tap 调整参数。")
  const options = plugin.options
  if (!options || typeof options !== 'object' || Array.isArray(options))
    throw Error('tap 需要返回构造参数数组，第一个参数是插件选项对象。')
  if (
    Object.keys(config).some((key) => !['output', 'plugins'].includes(key)) ||
    Object.keys(config.output ?? {}).some((key) => key !== 'filename') ||
    Object.keys(options).some((key) => !['filename', 'prefix'].includes(key))
  )
    throw Error('本题只需要修改脚本名和已有插件的选项。')

  return { script: config.output?.filename, filename: options.filename, prefix: options.prefix }
}
