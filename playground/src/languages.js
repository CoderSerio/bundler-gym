export const engines = ['esbuild', 'Rollup', 'Rolldown', 'Rspack', 'webpack']
export const threaded = (engine) => engine === 'Rolldown' || engine === 'Rspack'

const symbols = { esbuild: '»', Rollup: 'R', Rolldown: '↓', Rspack: 'R', webpack: 'W' }
export function engineMark(engine) {
  return `<b aria-hidden="true" class="mark ${engine.toLowerCase()}">${symbols[engine]}</b>`
}

// Keep the original four keys so existing drafts and completed exercises survive the upgrade.
export const taskKey = ({ id, engine }) =>
  engine === (id === '03' ? 'Rollup' : 'esbuild') ? id : id + '/' + engine

export function unavailable(id, engine) {
  if (id === '00') return `这题有体积预算，${engine} 版还没接入压缩插件。`
  if (id === '03' && engine === 'esbuild') return '这题要手动拆出第三方依赖，esbuild 没有对应的手动分组配置。'
  if (id === '03') return '这题要检查依赖分包，当前还没有适配 ' + engine + ' 的分包规则。'
  if (id === '02') return '这题要核对函数和初始化日志，当前还没有适配 ' + engine + ' 的优化结果。'
  return '这题还没有适配 ' + engine + ' 的配置和判题规则。'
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
      reason || button?.dataset.note || '会两种配置就算双语人才。每种语言的草稿都会单独保存。'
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
      trigger.innerHTML = `<span>语言</span>${engineMark(engine)}${engine}${icon('ChevronDown', 14)}`
      trigger.setAttribute('aria-label', '切换语言，当前为 ' + engine)
    },
  }
}
