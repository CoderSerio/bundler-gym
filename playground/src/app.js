import GymWorker from '#gym-worker'
import {
  List,
  LockKeyhole,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Sun,
  Moon,
  FileText,
  GraduationCap,
  BookOpen,
  FolderOpen,
  Braces,
  Copy,
  RotateCcw,
  Maximize2,
  Minimize2,
  Check,
  Play,
  Send,
  ListChecks,
  Package,
  Timer,
  CircleCheck,
  CircleX,
  X,
  ArrowRight,
  ArrowUpRight,
  Lightbulb,
  BookOpenText,
  LoaderCircle,
  Circle,
  CircleAlert,
  CheckCheck,
  ArrowDownToLine,
} from 'lucide'
import { EditorView, editorState, showCode } from './editor.js'
import { setupPanels } from './panels.js'
import { catalog, originals } from './catalog.js'
import { fieldNotes, fieldsOf } from './field-notes.js'
import { engineMark, engines, languageMenu, taskKey, threaded, unavailable } from './languages.js'
import { isolated, isolationBlocker, prepareIsolation } from './isolation.js'
import { knowledge } from './knowledge.js'
import { explorer } from './explorer.js'
import { entry, migrateDraft } from './paths.js'

const $ = (selector) => document.querySelector(selector)
const icons = {
  List,
  LockKeyhole,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Sun,
  Moon,
  FileText,
  GraduationCap,
  BookOpen,
  FolderOpen,
  Braces,
  Copy,
  RotateCcw,
  Maximize2,
  Minimize2,
  Check,
  Play,
  Send,
  ListChecks,
  Package,
  Timer,
  CircleCheck,
  CircleX,
  X,
  ArrowRight,
  ArrowUpRight,
  Lightbulb,
  BookOpenText,
  LoaderCircle,
  Circle,
  CircleAlert,
  CheckCheck,
  ArrowDownToLine,
}
function icon(name, size = 17) {
  const shape = icons[name]
    .map(
      ([tag, attrs]) =>
        `<${tag} ${Object.entries(attrs)
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ')} />`,
    )
    .join('')
  return `<svg class="ico ico-${name}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`
}
const escape = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
document.querySelectorAll('i[data-icon]').forEach((i) => {
  i.outerHTML = icon(i.dataset.icon)
})
const repo = 'https://github.com/CoderSerio/bundler-gym/tree/main/cases/'
const fixtures = JSON.parse($('#fixtures').textContent)
const scriptTask = (t) => t.group === 'scripts'
const docLabel = (t) =>
  t.id === '14' ? 'Rsbuild 链式配置文档' : t.engine + (scriptTask(t) ? ' 插件文档' : ' 配置文档')
const versions = JSON.parse($('#versions').textContent)
const { tasks, variants, variant } = catalog(fixtures)
setupPanels()
const titles = [
  ['页面脚本', '页面样式', '体积预算'],
  ['重复构建', '更新 JS', '复用 CSS'],
  ['加法逻辑', '移除死代码', '保留副作用'],
  ['依赖拆分', '入口更新', '依赖缓存'],
]
const storageKey = 'bundler-gym.v1'
let data = { drafts: {}, solved: [], theme: 'light' }
let persistent = true
try {
  const previous = JSON.parse(localStorage.getItem(storageKey))
  if (previous?.drafts && Array.isArray(previous.solved)) data = previous
} catch {
  persistent = false
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
  } catch {
    if (persistent) toast('无法写入浏览器存储，草稿仅保留到关闭页面。')
    persistent = false
  }
}
let timer
function toast(text) {
  clearTimeout(timer)
  $('#toast').textContent = text
  $('#toast').hidden = false
  timer = setTimeout(() => {
    $('#toast').hidden = true
  }, 2400)
}
function theme() {
  document.body.dataset.theme = data.theme
  $('#theme').innerHTML = icon(data.theme === 'dark' ? 'Sun' : 'Moon', 18)
}
theme()
$('#theme').onclick = () => {
  data.theme = data.theme === 'dark' ? 'light' : 'dark'
  theme()
  save()
}
const dialog = $('#dialog')
function modal(title, html) {
  $('#popup').innerHTML =
    `<div class="modal-head"><h2>${title}</h2><button class="icon" aria-label="关闭" id="close">${icon('X', 19)}</button></div>${html}`
  $('#close').onclick = () => dialog.close()
  if (!dialog.open) dialog.showModal()
}
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
const passed = (t) => data.solved.includes(taskKey(t))
const solved = (t) => variants.some((v) => v.id === t.id && passed(v))
function supported(id) {
  const names = engines.filter((name) => variant(id, name) && !blocked(name))
  return `<span class="engine-label" aria-label="可用打包器 ${names.join('、')}">${names.map(engineMark).join('')}</span>`
}
function progress() {
  $('#progress').innerHTML =
    `<span class="meter">${tasks.map((t) => `<i class="${solved(t) ? 'done' : ''}"></i>`).join('')}</span><span>${tasks.filter(solved).length} / ${tasks.length} 已通过</span>`
}
function library() {
  modal(
    '练习题库',
    `<div class="catalog-caption">共 ${tasks.length} 题<span class="spacer"></span><span class="engine-label">可用打包器</span><span class="level">难度</span></div>
    <div class="catalog">${tasks
      .map(
        (t) => `<button data-id="${t.id}" class="${task.id === t.id ? 'current' : ''}">
    <span class="numeric">${t.id}</span><strong>${t.title}</strong><span class="spacer"></span>${supported(t.id)}<span class="level">${t.level}</span>
    ${solved(t) ? icon('CircleCheck', 18) : icon('Circle', 18)}</button>`,
      )
      .join('')}</div>
    ${import.meta.env.MODE === 'offline' ? `<div class="catalog-offline">离线版不支持 Rspack 和 Rolldown。<a href="https://coderserio.github.io/bundler-gym/#${task.id}" target="_blank" rel="noopener">打开在线版 ↗</a></div>` : ''}`,
  )
  $('.catalog .current')?.scrollIntoView({ block: 'nearest' })
  document.querySelectorAll('.catalog button').forEach(
    (button) =>
      (button.onclick = () => {
        dialog.close()
        if (task.id !== button.dataset.id) location.hash = button.dataset.id
      }),
  )
}
$('#library').onclick = $('#progress').onclick = library
$('#help').onclick = () => {
  const instructions = scriptTask(task)
    ? '本题编写 JavaScript。使用 export default 导出' +
      (task.id === '14'
        ? '同步函数。配置链来自 rspack-chain，回调提供 isProd。'
        : '插件类。支持 thisCompilation 与 processAssets 的同步 tap 和 JSON 清单输出。') +
      '代码在独立的 QuickJS 环境内运行，不能访问网络、浏览器或导入外部模块。可用 console.log 在判题结果中查看参数。'
    : '请填写 JSON5 配置对象，可写注释、单引号和尾逗号。只需填写本题选项，不能写导入语句或函数。'
  modal(
    '如何练习',
    `<div class="help">
    <p>点编辑器左上角选择打包器。每个打包器都有独立草稿和通过记录，任选一个通过即可完成本题。悬停或轻触灰色选项可查看限制。</p>
    <p>拖动分隔条可调整面板大小，拖动交点可同时调整两个方向。双击或按回车恢复默认，方向键可以微调。</p>
    <p>默认入口是 src/index.js，产物放在 output/。${instructions}</p>
    <p><strong>运行</strong> 会调用真实打包器并展示每项检查。左侧「项目文件」只显示输入文件。右下角的「构建产物」可以查看 output/，切换轮次对比不同版本。</p>
    <p><strong>提交判题</strong> 会重新运行全部检查，通过后记录进度。输入和产物均留在浏览器内，${persistent ? '草稿和进度保存在当前浏览器。' : '当前浏览器无法持久保存进度。'}</p>
    <p>${scriptTask(task) ? '本题常用接口' : '本题可用字段'}</p><code>${fieldsOf(task).join(' · ')}</code>
    <button class="simple" id="notices">第三方许可 ${icon('ChevronRight', 15)}</button></div>`,
  )
  $('#notices').onclick = async () => {
    const inline = $('#licenses')
    if (inline) return modal('第三方许可', inline.innerHTML)
    modal('第三方许可', '<pre id="notices-text">正在读取…</pre>')
    const content = $('#notices-text')
    try {
      const response = await fetch(import.meta.env.BASE_URL + 'licenses.txt')
      if (!response.ok) throw Error()
      content.textContent = await response.text()
    } catch {
      content.textContent = '无法加载第三方许可，请检查网络后重试。'
    }
  }
}
let task,
  problemTab,
  projectState,
  artifactState,
  buildIndex,
  result,
  viewer,
  preview,
  running,
  worker,
  timeout,
  generation = 0
const editor = new EditorView({ parent: $('#editor') })
const currentText = () => editor.state.doc.toString()
const tabs = (container, tab) =>
  document
    .querySelectorAll(container + ' button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)))
function diagram() {
  const examples = {
    '00': [
      ['源码', '发布文件'],
      ['JS', 'src/index.js', 'bundle.js'],
      ['CSS', 'src/styles.css', 'bundle.css'],
    ],
    '01': [
      ['发布前', '更新欢迎语后'],
      ['JS', 'index.a1b2.js', 'index.7f3e.js'],
      ['CSS', 'index.9cd2.css', 'index.9cd2.css'],
    ],
    '02': [
      ['源码声明', '优化后'],
      ['JS', 'add, sub', 'add'],
      ['CSS', 'styles.css', 'index.css'],
    ],
    '03': [
      ['更新前', '修改业务文案后'],
      ['JS', 'index.a1b2.js', 'index.fc68.js'],
      ['JS', 'vendor.9c3d.js', 'vendor.9c3d.js'],
    ],
  }
  const [heading, ...rows] = task.diagram ?? examples[task.id]
  return `<figure><div class="diagram">
    <small>${heading[0]}</small><span></span><small>${heading[1]}</small>
    ${rows
      .map(
        ([type, a, b]) => `<span class="artifact"><b class="${type}">${type}</b>${a}</span>
      <span class="arrow">${icon('ArrowRight', 17)}</span><span class="artifact"><b class="${type}">${type}</b>${a === b ? b : b.replace(/(\.[a-f0-9]{4})\./, '<em>$1</em>.')}</span>`,
      )
      .join('')}
  </div></figure>`
}
function heading(t) {
  return `<h1><span>${t.id}.</span> ${t.title}</h1>
    <div class="tags"><span class="tag difficulty ${t.level === '进阶' ? 'medium' : ''}"><i></i>${t.level}</span>
    <span class="tag">${engineMark(t.engine)} ${t.engine}</span>
    ${scriptTask(t) ? '<span class="tag script-tag">JavaScript</span>' : ''}
    ${passed(t) ? `<span class="passed">${icon('CircleCheck', 15)} 已通过</span>` : ''}</div>`
}
function knowledgeArticle(t) {
  const { title, intro, sections, sources } = t.knowledge ?? knowledge[t.id]
  const format = (text) => escape(text).replace(/`([^`]+)`/g, '<code>$1</code>')
  const references = [...sources]
  if (!scriptTask(t))
    references.push({
      title: 'Bundler Gym · 第 ' + t.id + ' 关学习笔记',
      url: repo.replace('/tree/', '/blob/') + originals[Number(t.id)] + '/docs/learning.md',
    })
  return `<article class="knowledge">
    <h2>${format(title)}</h2>
    <p>${format(intro)}</p>
    ${sections
      .map(({ heading, text }) => `<section><h3>${format(heading)}</h3><p>${format(text)}</p></section>`)
      .join('')}
    <section><h3>${scriptTask(t) ? '接口速查' : '字段速查'}</h3><dl>${fieldNotes(t)
      .map(([name, text]) => `<dt><code>${escape(name)}</code></dt><dd>${format(text)}</dd>`)
      .join('')}</dl></section>
    <footer>
      <h3>${icon('BookOpenText')} 原文出处</h3>
      ${references
        .map(
          ({ title, url }) =>
            `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(title)}${icon('ArrowUpRight', 15)}</a>`,
        )
        .join('')}
    </footer>
  </article>`
}
function statement(tab) {
  viewer?.destroy()
  viewer = null
  const area = $('#statement')
  area.scrollTop = 0
  problemTab = tab
  tabs('#problem-tabs', tab)
  if (tab === 'question') {
    area.innerHTML = `<article>${heading(task)}
      <p>${task.description}</p>${diagram()}
      <h3>验收条件</h3>
      <ol>${task.checks.map((c) => `<li>${c}</li>`).join('')}</ol>
      <div class="hints">${task.hints.map((text, i) => `<details><summary>${icon('Lightbulb', 17)} 提示 ${i + 1} <div class="spacer"></div>${icon('ChevronDown', 16)}</summary><p>${text}</p></details>`).join('')}</div>
      <a class="doclink" href="${task.docs}" target="_blank" rel="noopener">${icon('BookOpenText', 16)} ${docLabel(task)} ${icon('ArrowUpRight', 14)}</a>
      </article>`
  } else if (tab === 'knowledge') {
    area.innerHTML = knowledgeArticle(task)
  } else if (tab === 'files') {
    area.innerHTML = `<div class="project-files">
      <div id="project-browser"></div>
      <footer><span>输入文件只读</span>
      <a href="${scriptTask(task) ? task.docs : repo + originals[Number(task.id)]}" target="_blank" rel="noopener">${scriptTask(task) ? docLabel(task) : '查看原项目'} ${icon('ArrowUpRight', 15)}</a></footer>
    </div>`
    viewer = explorer($('#project-browser'), projectState, true)
    viewer.display(Object.entries(task.files).map(([path, text]) => ({ path, text })))
  } else {
    area.innerHTML = `<article><h2>参考解法</h2><p>${task.explanation}</p><div id="solution" class="source"></div>
      <button id="apply" class="button secondary">${icon('ArrowDownToLine', 16)}填入编辑器</button>
      <p class="note">填入后可继续修改，用撤销快捷键恢复之前的配置。</p></article>`
    viewer = showCode($('#solution'), task.solution)
    $('#apply').onclick = () => {
      replaceText(task.solution)
      toast('已填入参考解法，可以运行了')
    }
  }
}
$('#problem-tabs').onclick = (e) => {
  const item = e.target.closest('button')
  if (item) statement(item.dataset.tab)
}
function replaceText(text) {
  editor.dispatch({
    changes: { from: 0, to: editor.state.doc.length, insert: text },
    selection: { anchor: 0 },
    scrollIntoView: true,
  })
  editor.focus()
}
function edited(text) {
  data.drafts[taskKey(task)] = text
  $('#modified').hidden = text === task.starter
  save()
  if (result?.source === text || (!running && !result)) return
  if (running) cancel()
  result = null
  showResults('results')
}
$('#reset').onclick = () => {
  replaceText(task.starter)
  toast('已恢复初始模板，可撤销')
}
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(currentText())
    toast('已复制代码')
  } catch {
    editor.focus()
    editor.dispatch({ selection: { anchor: 0, head: editor.state.doc.length } })
    toast('已全选，请按 Ctrl / ⌘ + C 复制')
  }
}
$('#expand').onclick = () => {
  const full = document.body.classList.toggle('expanded')
  $('#expand').innerHTML = icon(full ? 'Minimize2' : 'Maximize2')
  $('#expand').title = full ? '还原布局' : '展开编辑器'
  $('#expand').setAttribute('aria-label', $('#expand').title)
  editor.requestMeasure()
}

function buildLog() {
  return result.logs?.length
    ? `<details class="build-log" open><summary>${icon('ChevronDown', 15)} 运行日志</summary><pre>${escape(result.logs.join('\n'))}</pre></details>`
    : ''
}

function showResults(tab) {
  tabs('#result-tabs', tab)
  preview?.destroy()
  preview = null
  const area = $('#result')
  area.scrollTop = 0
  $('#timing').innerHTML = result?.builds ? `${icon('Timer', 15)} ${result.elapsed} ms` : ''
  if (running) {
    const message = running === 'loading' ? `正在加载 ${task.engine}…` : `正在用 ${task.engine} 构建…`
    area.innerHTML = `<div class="empty">${icon('LoaderCircle', 20)}${message}<button class="simple" id="cancel">取消</button></div>`
    $('#cancel').onclick = () => {
      cancel()
      area.innerHTML = '<div class="empty">已取消，点击运行可重新构建。</div>'
    }
  } else if (result?.error) {
    const line = scriptTask(task) && Number(result.error.match(/^第 (\d+) 行/)?.[1])
    const jump = line && line <= editor.state.doc.lines
    area.innerHTML = `<div class="error"><strong>${icon('CircleAlert')} 无法构建</strong><p>${escape(result.error)}</p>
    ${jump ? '<button class="simple" id="locate">定位到出错行</button>' : ''}${buildLog()}</div>`
    if (jump)
      $('#locate').onclick = () => {
        const at = editor.state.doc.line(line).from
        editor.dispatch({
          selection: { anchor: at },
          effects: EditorView.scrollIntoView(at, { y: 'center' }),
        })
        editor.focus()
      }
  } else if (!result) {
    area.innerHTML = `<div class="empty">${icon('Play')}代码已修改，运行后查看${tab === 'artifacts' ? '构建产物' : '检查结果'}</div>`
  } else if (tab === 'results') {
    const count = result.checks.filter((r) => r.pass).length
    const total = result.checks.length
    const accepted = count === total
    const submitted = accepted && result.submitted
    const nextTask = tasks.find((t) => !solved(t) && t.id > task.id) || tasks.find((t) => !solved(t))
    area.innerHTML = `<div class="verification">
      <div class="summary ${accepted ? 'accepted' : ''}">
        <strong>${submitted ? '提交通过' : accepted ? '检查全部通过' : count + ' / ' + total + ' 项通过'}</strong>
        <span class="divider"></span><span>${result.builds.length} 次构建</span><div class="spacer"></div>
        ${submitted ? `<button class="simple" id="continue">${nextTask ? '下一题' : '已全部通关'} ${icon(nextTask ? 'ArrowRight' : 'CheckCheck', 15)}</button>` : accepted ? '<span>提交后记录进度</span>' : ''}
      </div>
      ${result.checks
        .map(
          ({ pass, detail }, index) => `<div class="checkrow ${pass ? 'pass' : 'fail'}">
        <span class="verdict">${icon(pass ? 'Check' : 'X', 13)}</span>
        <strong>${(task.titles ?? titles[Number(task.id)])[index]}</strong>
        <span class="detail">${escape(detail)}</span>
        <span class="flag">${pass ? '通过' : '未通过'}</span>
      </div>`,
        )
        .join('')}
        ${buildLog()}</div>`
    if (submitted) $('#continue').onclick = () => (nextTask ? (location.hash = nextTask.id) : library())
  } else {
    area.innerHTML = `<div class="outputs">
      <div class="builds" aria-label="构建轮次">${result.builds.map((b) => `<button>${b.label}</button>`).join('')}</div>
      <div id="generated"></div>
    </div>`
    const buttons = area.querySelectorAll('.builds button')
    preview = explorer($('#generated'), artifactState)
    function displayBuild(i) {
      buildIndex = i
      buttons.forEach((button, index) => {
        button.setAttribute('aria-pressed', String(index === i))
      })
      preview.display(result.builds[i].files)
    }
    buttons.forEach((button, index) => (button.onclick = () => displayBuild(index)))
    displayBuild(buildIndex)
  }
}
$('#result-tabs').onclick = (e) => {
  const item = e.target.closest('button')
  if (item) showResults(item.dataset.tab)
}
function busy(state) {
  running = state
  $('#run').disabled = $('#submit').disabled = Boolean(state)
}
function cancel() {
  generation++
  clearTimeout(timeout)
  worker?.terminate()
  worker = null
  busy(false)
}
function run(submitted = false, tab = 'results') {
  if (running) return
  const source = currentText()
  const current = ++generation
  if (document.body.classList.contains('expanded')) $('#expand').click()
  busy('loading')
  result = null
  buildIndex = 0
  showResults(tab)
  function finish(response) {
    if (generation !== current || !running) return
    clearTimeout(timeout)
    busy(false)
    result = { ...response, source, submitted }
    if (response.restart) cancel()
    if (submitted && response.checks?.every((check) => check.pass)) {
      if (!passed(task)) data.solved.push(taskKey(task))
      progress()
      save()
      if (problemTab === 'question') statement('question')
    }
    showResults($('#result-tabs [aria-pressed=true]').dataset.tab)
  }
  try {
    worker ??= new GymWorker()
    worker.onmessage = ({ data }) => {
      if (generation !== current || !running) return
      if (data.phase !== 'building') return finish(data)
      clearTimeout(timeout)
      busy('building')
      showResults($('#result-tabs [aria-pressed=true]').dataset.tab)
      timeout = setTimeout(
        () => finish({ error: '构建超过 60 秒。请检查配置后重试。', restart: true }),
        60000,
      )
    }
    worker.onerror = (event) =>
      finish({
        error: event.message || '无法启动 Web Worker，请使用支持 WebAssembly 的现代浏览器。',
        restart: true,
      })
    timeout = setTimeout(() => finish({ error: '打包器加载超时，请检查网络后重试。', restart: true }), 180000)
    worker.postMessage({ task, source })
  } catch (error) {
    finish({ error: error.message, restart: true })
  }
}
$('#run').onclick = () => run()
$('#submit').onclick = () => run(true)
$('#run kbd').textContent = /Mac/.test(navigator.platform) ? '⌘ ↵' : 'Ctrl ↵'
window.addEventListener(
  'keydown',
  (e) => {
    if (dialog.open || !$('#languages').hidden) return
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
    if (e.key === 'Escape' && document.body.classList.contains('expanded')) $('#expand').click()
  },
  true,
)
// A cross-origin isolation change can discard history.state. Carry only the UI
// selection through the one-time reload, never the user's answer.
const resumeKey = 'bundler-gym.resume'
let resume
try {
  resume = JSON.parse(sessionStorage.getItem(resumeKey))
  sessionStorage.removeItem(resumeKey)
} catch {
  resume = null
}
const isolationError = resume && !isolated ? '浏览器未能启用多线程，请在独立标签页打开或换用其他打包器。' : ''
const blocked = (engine) => {
  if (!threaded(engine)) return ''
  return (
    isolationError ||
    isolationBlocker() ||
    (!isolated && !persistent ? '首次启用多线程需要刷新，请先允许此站点保存草稿。' : '')
  )
}

const picker = languageMenu({
  icon,
  choices: () =>
    engines.map((engine) => {
      const item = variant(task.id, engine)
      return {
        engine,
        current: engine === task.engine,
        version: versions[engine],
        passed: item && passed(item),
        reason: item ? blocked(engine) : unavailable(task.id, engine),
        note: threaded(engine) && !isolated ? '首次启用多线程将自动刷新一次，草稿会保留。' : '',
      }
    }),
  async select(engine) {
    const next = variant(task.id, engine)
    if (!next || blocked(engine)) return
    const showArtifacts = $('#result-tabs [aria-pressed=true]').dataset.tab === 'artifacts'
    if (threaded(engine) && !isolated) {
      const previous = task
      toast('正在启用多线程，页面将自动刷新一次…')
      try {
        await prepareIsolation()
        if (previous !== task) return
        sessionStorage.setItem(
          resumeKey,
          JSON.stringify({ id: task.id, engine, tab: problemTab, showArtifacts }),
        )
        location.reload()
      } catch {
        toast('无法启用多线程。请允许此站点使用 Service Worker 后重试。')
      }
      return
    }
    switchLanguage(next, problemTab, showArtifacts)
  },
})

function switchLanguage(next, tab, showArtifacts) {
  data.engines ??= {}
  data.engines[next.id] = next.engine
  save()
  loadTask(next, tab, showArtifacts)
}
function loadTask(next, tab = 'question', showArtifacts = false) {
  if (running) cancel()
  $('#toast').hidden = true
  if (task?.id !== next.id || !Object.hasOwn(next.files, projectState.path)) projectState = { path: entry }
  task = next
  const index = tasks.findIndex((t) => t.id === task.id)
  $('#prev').disabled = index === 0
  $('#next').disabled = index === tasks.length - 1
  $('#prev').onclick = () => {
    location.hash = tasks[index - 1].id
  }
  $('#next').onclick = () => {
    location.hash = tasks[index + 1].id
  }
  document.title = task.title + ' · Bundler Gym'
  picker.update(task.engine)
  $('#filename').textContent = task.filename ?? task.engine.toLowerCase() + '.config.json5'
  $('#filename').title = $('#filename').textContent
  $('#engine').innerHTML =
    `<i></i>${task.engine} ${versions[task.engine]}<span>${task.engine === 'webpack' ? 'JS' : 'WASM'}</span>`
  artifactState = {}
  const text = migrateDraft(data.drafts[taskKey(task)] ?? task.starter)
  $('#modified').hidden = text === task.starter
  const label = scriptTask(task) ? 'JavaScript 源码' : '构建配置'
  $('#copy').title = '复制' + label
  $('#copy').setAttribute('aria-label', $('#copy').title)
  editor.setState(editorState(text, edited, label))
  progress()
  statement(tab)
  run(false, showArtifacts ? 'artifacts' : 'results')
}
function openTask() {
  const base = tasks.find((t) => t.id === location.hash.slice(1)) || tasks[1]
  const preferred = data.engines?.[base.id] ?? task?.engine
  const choice = variant(base.id, preferred ?? (base.id === '05' ? 'Rspack' : base.engine))
  loadTask(choice && (!threaded(choice.engine) || isolated) ? choice : base)
}
window.addEventListener('hashchange', openTask)
if (resume && isolated && variant(resume.id, resume.engine)) {
  switchLanguage(variant(resume.id, resume.engine), resume.tab, resume.showArtifacts)
} else {
  openTask()
  if (isolationError) toast(isolationError)
}
