import { rspackCases, runCompiler } from './rspack-case.js'

export function webpackCases(sources) {
  // webpack and Rspack share these two output options and their hash placeholders.
  const [, cache] = rspackCases(sources)
  const docs = 'https://webpack.js.org/guides/caching/#output-filenames'
  return [
    {
      ...cache,
      engine: 'webpack',
      docs,
      knowledge: {
        ...cache.knowledge,
        sources: [
          cache.knowledge.sources[0],
          { title: 'webpack · 用文件名管理缓存', url: docs },
          {
            title: 'webpack · 入口脚本命名',
            url: 'https://webpack.js.org/configuration/output/#outputfilename',
          },
          {
            title: 'webpack · 入口样式命名',
            url: 'https://webpack.js.org/configuration/output/#outputcssfilename',
          },
        ],
      },
    },
  ]
}

export async function runWebpack({ webpack, volume }, task, config) {
  if (task.id !== '01') throw Error('webpack 目前仅支持内容哈希题。')
  return runCompiler(webpack, volume, task, config, {
    target: 'web',
    experiments: { css: true },
    // The in-memory project has no installed dependencies or persistent snapshots.
    snapshot: { managedPaths: [], immutablePaths: [] },
  })
}
