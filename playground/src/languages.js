import esbuild from './logos/esbuild.svg?inline'
import Rollup from './logos/rollup.svg?inline'
import Rolldown from './logos/rolldown.svg?inline'
import Rspack from './logos/rspack.svg?inline'
import webpack from './logos/webpack.svg?inline'

const logos = { esbuild, Rollup, Rolldown, Rspack, webpack }
export const engines = ['esbuild', 'Rollup', 'Rolldown', 'Rspack', 'webpack']
export const threaded = (engine) => engine === 'Rolldown' || engine === 'Rspack'

export function engineMark(engine) {
  return `<img class="mark" src="${logos[engine]}" alt="" title="${engine}" width="18" height="18">`
}

// Keep the original four keys so existing drafts and completed exercises survive the upgrade.
export const taskKey = ({ id, engine }) =>
  engine === (id === '03' ? 'Rollup' : 'esbuild') ? id : id + '/' + engine

export function unavailable(id, engine) {
  if (id === '00') return `这题有体积预算，${engine} 版还没接入压缩插件。`
  if (id === '03' && engine === 'esbuild') return '这题要手动拆出第三方依赖，esbuild 没有对应的手动分组配置。'
  if (id === '03') return '这题要检查依赖分包，当前还没有适配 ' + engine + ' 的分包规则。'
  if (id === '02') return '这题要核对函数和初始化日志，当前还没有适配 ' + engine + ' 的优化结果。'
  const topics = {
    '04': '单独提取运行时代码',
    '05': '从 webpack 迁移到 Rspack',
    '06': '同时发布两种模块格式',
    '07': '编译 TSX 并生成源码映射',
    '08': '为服务端保留外部依赖',
    '09': '通过模块联邦暴露远程模块',
    10: '用模块别名消除循环依赖',
    11: '用编译期常量和插件处理产物',
    12: '编写使用 apply 和 processAssets 的插件',
    13: '用插件分析 JavaScript 产物的 AST',
    14: '用 rspack-chain 调整插件参数',
  }
  return `本题练习${topics[id]}，暂未提供 ${engine} 版本。`
}

export function languageMenu({ icon, choices, select }) {
  const trigger = document.querySelector('#language')
  const menu = document.querySelector('#languages')
  const list = menu.querySelector('[role=menu]')
  const hint = menu.querySelector('#language-hint')
  const buttons = () => [...list.querySelectorAll('button')]
  const explain = (button) => {
    const reason = button?.dataset.reason
    hint.textContent =
      reason || button?.dataset.note || '切换打包器会保留草稿和通过记录。不同打包器的配置分开保存。'
    hint.classList.toggle('locked', Boolean(reason))
  }
  function position() {
    const box = trigger.getBoundingClientRect()
    const margin = 8
    menu.style.left = Math.max(margin, Math.min(box.left, innerWidth - menu.offsetWidth - margin)) + 'px'
    const below = box.bottom + 5
    const above = box.top - menu.offsetHeight - 5
    menu.style.top =
      Math.max(
        margin,
        below + menu.offsetHeight < innerHeight
          ? below
          : above >= margin
            ? above
            : innerHeight - menu.offsetHeight - margin,
      ) + 'px'
  }
  const close = () => {
    if (menu.hidden) return
    menu.hidden = true
    trigger.setAttribute('aria-expanded', 'false')
  }
  function open() {
    list.innerHTML = ''
    for (const { engine, version, current, reason, passed, note } of choices()) {
      const row = document.createElement('button')
      row.type = 'button'
      row.tabIndex = -1
      row.dataset.engine = engine
      row.setAttribute('role', 'menuitemradio')
      row.setAttribute('aria-checked', String(current))
      row.setAttribute('aria-disabled', String(Boolean(reason)))
      if (reason) row.dataset.reason = reason
      if (note) row.dataset.note = note
      if (reason || note) row.setAttribute('aria-description', reason || note)
      const status = reason ? icon('LockKeyhole', 14) : current ? icon('Check', 16) : ''
      row.innerHTML = `${engineMark(engine)}<strong>${engine}</strong><small>${version || ''}</small>
        <span class="spacer"></span>${passed ? '<span class="done">已通过</span>' : ''}${status}`
      row.onpointerenter = row.onfocus = () => explain(row)
      row.onclick = () => {
        if (reason) return explain(row)
        close()
        trigger.focus({ preventScroll: true })
        if (!current) select(engine)
      }
      list.append(row)
    }
    menu.hidden = false
    trigger.setAttribute('aria-expanded', 'true')
    position()
    list.querySelector('[aria-checked=true]').focus({ preventScroll: true })
  }
  list.onpointerleave = () => explain(list.contains(document.activeElement) ? document.activeElement : null)
  trigger.onclick = () => (menu.hidden ? open() : close())
  trigger.onkeydown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      open()
    }
  }
  menu.onkeydown = (event) => {
    const items = buttons()
    const index = items.indexOf(document.activeElement)
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault()
      close()
      trigger.focus({ preventScroll: true })
      return
    }
    const to = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 }[event.key]
    if (to == null) return
    event.preventDefault()
    items[(to + items.length) % items.length].focus()
  }
  for (const type of ['pointerdown', 'focusin']) {
    document.addEventListener(type, (event) => {
      if (!trigger.contains(event.target) && !menu.contains(event.target)) close()
    })
  }
  window.addEventListener('resize', close)
  window.addEventListener('scroll', close)
  return {
    update(engine) {
      close()
      trigger.innerHTML = `<span>打包器</span>${engineMark(engine)}${engine}${icon('ChevronDown', 14)}`
      trigger.setAttribute('aria-label', '切换打包器，当前为 ' + engine)
    },
  }
}
