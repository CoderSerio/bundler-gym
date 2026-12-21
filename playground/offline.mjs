// The offline Vite build already embeds the worker, the single-threaded compilers and the font.
// Inline the remaining module and stylesheet so the page opens directly via file://.
import { readFileSync, writeFileSync } from 'node:fs'

const read = (name) => readFileSync('dist/offline/' + name, 'utf8')
const page = read('index.html')
  .replace(/<link rel="stylesheet"[^>]* href="([^"]+)">/, (_, path) => '<style>' + read(path) + '</style>')
  .replace(
    /<script type="module"[^>]* src="([^"]+)"><\/script>/,
    // HTML's script tokenizer can pair Acorn's comment regex with a later
    // <script> example in the lessons and swallow the document's closing tag.
    (_, path) =>
      '<script type="module">' + read(path).replaceAll(/<(?=!--|\/?script\b)/gi, '\\x3c') + '</script>',
  )
if (!page.includes('<style>') || !page.includes('<script type="module">'))
  throw Error('Missing inline app or styles')
writeFileSync('dist/offline/Bundler-Gym.html', page)
