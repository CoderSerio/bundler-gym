import './panels.css'

const storageKey = 'bundler-gym.layout.v1'
const clamp = (value, { min, max }) => Math.min(max, Math.max(min, Math.round(value)))

export function setupPanels() {
  const main = document.querySelector('main')
  const panes = [...main.querySelectorAll(':scope > .pane')]
  const mobile = matchMedia('(max-width: 880px)')
  const controls = panes.map((pane, index) => {
    pane.id ||= 'pane-' + index
    const handle = document.createElement('div')
    handle.className = 'splitter'
    handle.tabIndex = 0
    handle.setAttribute('role', 'separator')
    handle.setAttribute('aria-controls', pane.id)
    pane.after(handle)
    return handle
  })
  const joint = document.createElement('div')
  joint.className = 'splitter joint'
  joint.title = '拖动同时调整宽度和高度，双击重置布局'
  joint.setAttribute('aria-hidden', 'true')
  main.append(joint)
  main.classList.add('resizable')

  let sizes = {}
  try {
    sizes = { ...JSON.parse(localStorage.getItem(storageKey)) }
  } catch {
    // The controls also work with browser storage disabled.
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(sizes))
    } catch {
      // Keep using the in-memory layout.
    }
  }

  // On desktop, preserve the proportions of the space left after subtracting the gutters.
  // Stacked panels scroll with the page, so each can have its own independent height.
  let axes, drag
  function measure() {
    const css = getComputedStyle(main)
    const gap = Math.max(12, parseFloat(css.getPropertyValue('--gap')))
    const width = main.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - gap
    const height = main.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) - gap
    axes = mobile.matches
      ? ['题目', '编辑器', '构建结果'].map((name, i) => ({
          key: 'stack' + i,
          label: name + '高度',
          min: i === 1 ? 240 : 285,
          max: Math.max(960, innerHeight),
          unit: 1,
        }))
      : [
          { key: 'left', label: '题目宽度', min: 320, max: width - 398, unit: width, initial: 0.4 },
          { key: 'top', label: '编辑器高度', min: 200, max: height - 185, unit: height, initial: 0.58 },
        ]
    axes.forEach((axis, i) => {
      const handle = controls[i]
      axis.horizontal = axis.key === 'left'
      handle.setAttribute('aria-label', axis.label)
      handle.setAttribute('aria-orientation', axis.horizontal ? 'vertical' : 'horizontal')
      handle.setAttribute('aria-valuemin', axis.min)
      handle.setAttribute('aria-valuemax', axis.max)
      handle.title = '拖动调整' + axis.label + '，双击重置'
      render(i)
    })
  }
  function render(i) {
    const axis = axes[i]
    const stored = sizes[axis.key]
    const custom = Number.isFinite(stored)
    axis.size = clamp((custom ? stored : (axis.initial ?? axis.min)) * axis.unit, axis)
    if (mobile.matches) {
      panes[i].classList.toggle('user-height', custom)
      if (custom) panes[i].style.setProperty('--pane-height', axis.size + 'px')
      else axis.size = panes[i].offsetHeight
    } else {
      main.style.setProperty('--' + axis.key, axis.size + 'px')
    }
    controls[i].setAttribute('aria-valuenow', axis.size)
    controls[i].setAttribute('aria-valuetext', axis.size + ' 像素')
  }
  function resize(i, target) {
    const axis = axes[i]
    if (target == null) delete sizes[axis.key]
    else sizes[axis.key] = clamp(target, axis) / axis.unit
    render(i)
  }
  function stop(cancelled) {
    if (!drag) return
    const { handle, id, original } = drag
    drag = null
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id)
    handle.classList.remove('moving')
    document.body.classList.remove('resizing')
    if (cancelled) {
      sizes = original
      measure()
    } else save()
  }
  function bind(handle, indices) {
    handle.ondblclick = () => {
      indices.forEach((i) => resize(i, null))
      save()
    }
    handle.onpointerdown = (event) => {
      if (drag || !event.isPrimary || event.button !== 0) return
      event.preventDefault()
      handle.focus({ preventScroll: true })
      handle.setPointerCapture(event.pointerId)
      drag = { handle, id: event.pointerId, original: { ...sizes } }
      const offsets = indices.map((i) => axes[i].size - (axes[i].horizontal ? event.clientX : event.clientY))
      handle.classList.add('moving')
      document.body.classList.add('resizing')
      handle.onpointermove = (move) => {
        if (drag?.id !== move.pointerId || drag.handle !== handle) return
        indices.forEach((i, j) => resize(i, offsets[j] + (axes[i].horizontal ? move.clientX : move.clientY)))
      }
    }
    handle.onpointerup = (event) => {
      if (drag?.id === event.pointerId) stop(false)
    }
    handle.onpointercancel = handle.onlostpointercapture = (event) => {
      if (drag?.id === event.pointerId) stop(true)
    }
  }
  controls.forEach((handle, i) => {
    bind(handle, [i])
    handle.onkeydown = (event) => {
      if (drag || event.metaKey || event.ctrlKey || event.altKey) return
      const axis = axes[i]
      const [less, more] = axis.horizontal ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
      const step = event.shiftKey ? 40 : 10
      const target = {
        [less]: axis.size - step,
        [more]: axis.size + step,
        Home: axis.min,
        End: axis.max,
        Enter: null,
      }
      if (!Object.hasOwn(target, event.key)) return
      event.preventDefault()
      resize(i, target[event.key])
      save()
    }
  })
  bind(joint, [0, 1])
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') stop(true)
  })
  window.addEventListener('blur', () => stop(true))
  mobile.addEventListener('change', () => {
    stop(true)
    measure()
  })
  const observer = new ResizeObserver((entries) => {
    if (mobile.matches || entries.some(({ target }) => target === main)) measure()
  })
  observer.observe(main)
  panes.forEach((pane) => observer.observe(pane))
  measure()
}
