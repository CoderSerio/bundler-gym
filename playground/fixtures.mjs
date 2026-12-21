import { readFileSync, readdirSync } from 'node:fs'

export function readCases() {
  const sources = {}
  for (const name of ['00-basic', '01-cache', '02-tree-shaking']) {
    const dir = new URL('../cases/' + name + '/src/', import.meta.url)
    const files = {}
    for (const path of readdirSync(dir, { recursive: true })) {
      if (!/\.(?:c?js|css)$/.test(path)) continue
      files['src/' + path.replaceAll('\\', '/')] = readFileSync(new URL(path, dir), 'utf8')
    }
    sources[name.slice(0, 2)] = files
  }
  return sources
}
