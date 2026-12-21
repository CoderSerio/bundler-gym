export const entry = 'src/index.js'
export const outputDir = 'output'
export const pathNote = `// 默认入口 ${entry}，输出 ${outputDir}/，无需修改`

// Older esbuild drafts explicitly set outdir to "dist".
export function checkOutputDir(dir) {
  if (dir !== undefined && (typeof dir !== 'string' || !/^(?:\.?\/)?(?:output|dist)\/?$/.test(dir))) {
    throw Error('输出目录已预设为 output/，请删除自定义目录。')
  }
}

export function checkRelativePath(path, key) {
  if (
    typeof path !== 'string' ||
    path.length > 240 ||
    /[\p{Cc}\\:]/u.test(path) ||
    path.split('/').some((part) => !part || part === '.' || part === '..')
  ) {
    throw Error(key + ' 需要 output/ 内的相对路径。')
  }
}

// A colon denotes a digest length in Rollup and Rolldown templates. The
// expanded name is still checked as a plain path after each build.
export function checkFileTemplate(template, key) {
  const name = typeof template === 'string' ? template.replace(/\[hash:\d+\]/g, '[hash]') : template
  checkRelativePath(name, key)
}

// Replace only the header inserted by the original templates. Keep custom drafts intact.
export function migrateDraft(text) {
  const headers = [
    "{\n  entryPoints: ['src/index.js'],\n  outdir: 'dist',\n",
    "{\n  input: 'src/index.js',\n",
  ]
  const header = headers.find((prefix) => text.startsWith(prefix))
  return header ? pathNote + '\n{\n' + text.slice(header.length) : text
}
