import { esbuildCases } from './esbuild-cases.js'
import { vendor } from './rollup-case.js'
import { rollupCases } from './rollup-more.js'
import { rolldownCases } from './rolldown-case.js'
import { rspackCases } from './rspack-case.js'
import { webpackCases } from './webpack-case.js'
import { runtimeCases } from './runtime-cases.js'
import { modernCases } from './modern-cases.js'
import { advancedCases } from './advanced-cases.js'
import { pluginCases } from './plugin-cases.js'
import { chainCases } from './chain-case.js'

export const originals = [
  '00-basic',
  '01-cache',
  '02-tree-shaking',
  '03-split-vendor',
  '04-runtime-chunk',
  '05-migrate-to-rspack',
  '06-ts-lib',
  '07-swc-oxc',
  '08-ssr-bundle',
  '09-module-federation',
  '10-cycle-ghost',
  '11-plugin-loader',
]

// The first entry for each exercise is always available without WASM threads.
export function catalog(fixtures) {
  const groups = {
    basics: [
      ...esbuildCases(fixtures),
      vendor,
      ...rollupCases(fixtures),
      ...rolldownCases(fixtures),
      ...rspackCases(fixtures),
      ...webpackCases(fixtures),
    ],
    runtime: runtimeCases(),
    modern: modernCases(),
    advanced: advancedCases(),
    scripts: [...pluginCases(), ...chainCases()],
  }
  const variants = Object.entries(groups).flatMap(([group, entries]) =>
    entries.map((task) => ({ ...task, group })),
  )
  const variant = (id, engine) => variants.find((t) => t.id === id && t.engine === engine)
  const tasks = [...new Set(variants.map((t) => t.id))].sort().map((id) => variants.find((t) => t.id === id))
  return { tasks, variants, variant }
}
