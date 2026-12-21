import {
  createElement,
  Folder,
  FolderOpen,
  LockKeyhole,
  ChevronRight,
  PanelLeft,
  FileCode,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide'
import { showCode } from './editor.js'
import { outputDir } from './paths.js'

const glyph = (shape, size = 16) => createElement(shape, { width: size, height: size, 'aria-hidden': 'true' })
const bytes = (file) => new TextEncoder().encode(file.text).length + ' B'

function fileIcon(name) {
  const ext = name.split('.').pop()
  if (!['js', 'cjs', 'css'].includes(ext)) return glyph(FileCode)
  const badge = document.createElement('span')
  badge.className = 'file-icon ' + ext
  badge.textContent = ext.toUpperCase()
  badge.setAttribute('aria-hidden', 'true')
  return badge
}

// Map keys are complete paths, so src/index.js and output/index.js stay distinct.
function hierarchy(files, folders) {
  const root = new Map()
  for (const file of files) {
    const parts = file.path.split('/')
    const name = parts.pop()
    let parent = root
    let path = ''
    for (const part of parts) {
      path += (path ? '/' : '') + part
      folders.add(path)
      const key = path + '/'
      if (!parent.has(key)) parent.set(key, { name: part, path, children: new Map() })
      parent = parent.get(key).children
    }
    parent.set(file.path, { name, ...file })
  }
  return root
}

export function explorer(parent, state, project = false) {
  parent.innerHTML = `<div class="explorer">
    <aside class="directory">
      <div class="directory-head"><span>${project ? '资源管理器' : '输出文件'}</span><button class="icon fold"></button></div>
      <div class="tree" role="tree" aria-label="${project ? '项目文件' : '构建产物'}"></div>
    </aside>
    <div class="reader">
      <div class="reader-head"><button class="icon toggle-tree"></button><span class="crumbs"></span>
        <span class="file-size"></span><span class="readonly" title="只读" aria-label="只读"></span>
      </div>
      <div class="file-view" id="${project ? 'file-content' : 'artifact-content'}"></div>
    </div>
  </div>`
  const find = (selector) => parent.querySelector(selector)
  const frame = find('.explorer')
  const tree = find('.tree')
  const crumbs = find('.crumbs')
  const fold = find('.fold')
  const toggle = find('.toggle-tree')
  find('.readonly').append(glyph(LockKeyhole, 13))
  toggle.append(glyph(PanelLeft))
  function layout() {
    frame.classList.toggle('tree-hidden', Boolean(state.hidden))
    toggle.title = state.hidden ? '显示文件树' : '隐藏文件树'
    toggle.setAttribute('aria-label', toggle.title)
    toggle.setAttribute('aria-expanded', String(!state.hidden))
  }
  toggle.onclick = () => {
    state.hidden = !state.hidden
    layout()
  }
  layout()

  let view, current, roots, label, entries
  let rows = []
  const folders = new Set()
  const closed = (state.closed ??= new Set())

  function select(file) {
    state.path = file.path
    state.index = entries.findIndex((item) => item.path === file.path)
    for (const item of tree.querySelectorAll('[aria-selected]')) {
      item.setAttribute('aria-selected', String(item.dataset.path === file.path))
    }
    if (current?.path === file.path && current.text === file.text) return
    current = file
    const parts = file.path.split('/')
    crumbs.replaceChildren()
    crumbs.title = file.path
    for (const [i, part] of parts.entries()) {
      if (i) crumbs.append(glyph(ChevronRight, 12))
      const segment = document.createElement('span')
      segment.textContent = part
      crumbs.append(segment)
    }
    find('.file-size').textContent = bytes(file)
    view?.destroy()
    view = showCode(find('.file-view'), file.text, file.path)
  }

  function draw(focusPath) {
    const items = []
    function visit(nodes, depth = 1, parentPath) {
      const ordered = [...nodes.values()].sort((a, b) => Number(!!b.children) - Number(!!a.children))
      for (const node of ordered) {
        items.push({ node, depth, parentPath })
        if (node.children && !closed.has(node.path)) visit(node.children, depth + 1, node.path)
      }
    }
    visit(roots)
    const active = focusPath ?? state.path
    let activeIndex = items.findIndex(({ node }) => node.path === active)
    if (activeIndex < 0) activeIndex = items.findLastIndex(({ node }) => active?.startsWith(node.path + '/'))
    rows = items.map(({ node, depth, parentPath }, i) => {
      const row = document.createElement('button')
      row.className = 'tree-row'
      row.dataset.path = row.title = node.path
      row.setAttribute('role', 'treeitem')
      row.setAttribute('aria-label', node.name)
      row.setAttribute('aria-level', depth)
      row.style.setProperty('--depth', depth)
      row.tabIndex = i === Math.max(activeIndex, 0) ? 0 : -1
      const folder = !!node.children
      const expanded = folder && !closed.has(node.path)
      if (folder) {
        row.setAttribute('aria-expanded', String(expanded))
        row.append(glyph(ChevronRight, 13), glyph(expanded ? FolderOpen : Folder))
      } else {
        row.setAttribute('aria-selected', String(node.path === state.path))
        row.append(fileIcon(node.name))
      }
      const text = document.createElement('span')
      text.className = 'node-name'
      text.textContent = node.name
      row.append(text)
      const hint = node.path === outputDir && project ? label : !folder && !project ? bytes(node) : ''
      if (hint) {
        const small = document.createElement('small')
        small.textContent = hint
        row.append(small)
      }
      row.onfocus = () =>
        rows.forEach((item) => {
          item.tabIndex = item === row ? 0 : -1
        })
      row.onclick = () => {
        if (!folder) return select(node)
        if (expanded) closed.add(node.path)
        else closed.delete(node.path)
        draw(node.path)
      }
      row.onkeydown = (event) => {
        let target
        switch (event.key) {
          case 'ArrowDown':
            target = rows[i + 1]
            break
          case 'ArrowUp':
            target = rows[i - 1]
            break
          case 'Home':
            target = rows[0]
            break
          case 'End':
            target = rows.at(-1)
            break
          case 'ArrowRight':
            if (expanded) target = rows[i + 1]
            else if (folder) row.click()
            break
          case 'ArrowLeft':
            if (expanded) row.click()
            else target = rows.find((item) => item.dataset.path === parentPath)
            break
          default:
            return
        }
        event.preventDefault()
        target?.focus()
      }
      return row
    })
    tree.replaceChildren(...rows)
    if (focusPath) rows[activeIndex]?.focus()
    const collapse = items.some(({ node }) => node.children && !closed.has(node.path))
    fold.replaceChildren(glyph(collapse ? ChevronsDownUp : ChevronsUpDown, 15))
    fold.title = collapse ? '全部折叠' : '全部展开'
    fold.setAttribute('aria-label', fold.title)
    fold.onclick = () => {
      closed.clear()
      if (collapse) folders.forEach((path) => closed.add(path))
      draw()
    }
  }

  return {
    display(files, buildLabel) {
      entries = files
      label = buildLabel
      folders.clear()
      roots = hierarchy(files, folders)
      // Corresponding chunks keep their position even when the file hash changes.
      const prev = state.path
      const exact = files.find((f) => f.path === prev)
      const next = exact ?? files[state.index] ?? files[0]
      select(next)
      draw()
    },
    destroy() {
      view?.destroy()
    },
  }
}
