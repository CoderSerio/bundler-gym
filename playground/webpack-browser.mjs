import { build } from 'esbuild'
import { defineEnv } from 'unenv'

// Prebundle the real webpack compiler for a browser worker. Only the cache exercise's
// built-in JS and CSS modules are supported. No watch mode, external loaders or minifiers.
export async function buildWebpackBrowser() {
  const { env } = defineEnv({ nodeCompat: true, resolve: true })
  const resolveDir = process.cwd()
  const modules = {
    'gym-globals': `
      export { Buffer } from '@napi-rs/wasm-runtime/fs'
      export { default as process } from 'unenv/node/process'
      export { clearImmediate, setImmediate } from 'unenv/node/timers'
    `,
    'gym-volume': `
      import { memfs } from '@napi-rs/wasm-runtime/fs'
      export const { fs, vol } = memfs()
    `,
    fs: "module.exports = require('gym-volume').fs",
    'graceful-fs': "module.exports = require('gym-volume').fs",
  }

  const result = await build({
    stdin: {
      contents: "export { default as webpack } from 'webpack'; export { vol as volume } from 'gym-volume'",
      resolveDir,
    },
    write: false,
    bundle: true,
    format: 'esm',
    platform: 'browser',
    minify: true,
    // webpack checks Compilation.constructor.name when registering hooks.
    keepNames: true,
    alias: env.alias,
    define: { __dirname: '"/"', __filename: '"/webpack.js"', global: 'globalThis' },
    external: ['minimizer-webpack-plugin'],
    inject: ['gym-globals'],
    plugins: [
      {
        name: 'gym-webpack-runtime',
        setup(context) {
          context.onResolve({ filter: /^(gym-globals|gym-volume|fs|graceful-fs)$/ }, ({ path }) => ({
            path,
            namespace: 'gym',
          }))
          context.onLoad({ filter: /.*/, namespace: 'gym' }, ({ path }) => ({
            contents: modules[path],
            resolveDir,
          }))
        },
      },
    ],
  })
  return result.outputFiles[0].contents
}
