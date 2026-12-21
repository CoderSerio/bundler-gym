import { build } from 'esbuild'

// Only these trusted helpers and the learner's ES module run inside QuickJS.
// Bundle npm libraries as plain source so the guest needs no module loader.
export async function buildPluginGuest() {
  const bundle = await build({
    entryPoints: ['src/plugin-guest.js'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'Gym',
    platform: 'browser',
    minify: true,
  })
  return bundle.outputFiles[0].text
}
