import GymWorker from '#gym-worker'
import {
  List,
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
  FileCode,
  LoaderCircle,
  Circle,
  CircleAlert,
  CheckCheck,
  LockKeyhole,
  ArrowDownToLine,
} from 'lucide'
import { EditorView, editorState, showCode } from './editor.js'
import { esbuildCases, options } from './esbuild-cases.js'
import { vendor } from './rollup-case.js'
import { knowledge } from './knowledge.js'

const $ = (selector) => document.querySelector(selector)
const icons = {
  List,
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
  FileCode,
  LoaderCircle,
  Circle,
  CircleAlert,
  CheckCheck,
  LockKeyhole,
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
const originals = ['00-basic', '01-cache', '02-tree-shaking', '03-split-vendor']
const fixtures = JSON.parse($('#fixtures').textContent)
const versions = JSON.parse($('#versions').textContent)
const tasks = [...esbuildCases(fixtures), vendor]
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
const solved = (t) => data.solved.includes(t.id)
const names = { esbuild: 'esbuild', Rollup: 'rollup' }
function engineMark(t) {
  return t === vendor ? '<b class="rollup">R</b>' : '<b class="esbuild">»</b>'
}
function progress() {
  $('#progress').innerHTML =
    `<span class="meter">${tasks.map((t) => `<i class="${solved(t) ? 'done' : ''}"></i>`).join('')}</span><span>${tasks.filter(solved).length} / ${tasks.length} 已通过</span>`
}
function library() {
  modal(
    '练习题库',
    `<div class="catalog">${tasks
      .map(
        (t) => `<button data-id="${t.id}" class="${task === t ? 'current' : ''}">
    <span class="numeric">${t.id}</span><strong>${t.title}</strong><span class="spacer"></span><span class="engine-label">${engineMark(t)} ${t.engine}</span><span class="level">${t.level}</span>
    ${solved(t) ? icon('CircleCheck', 18) : icon('Circle', 18)}</button>`,
      )
      .join('')}</div>`,
  )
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
  modal(
    '如何练习',
    `<div class="help">
    <p>从题库选择一道题，只编辑配置对象。可写注释、单引号和尾逗号，不能写函数、导入语句或插件。</p>
    <p><strong>运行</strong> 会调用真实打包器并展示每项检查。切换到「构建产物」即可查看每一轮生成的代码和文件大小。</p>
    <p><strong>提交判题</strong> 会重新运行全部检查，通过后记录进度。输入和产物均留在浏览器内，${persistent ? '草稿和进度保存在当前浏览器。' : '当前浏览器无法持久保存进度。'}</p>
    <p>本题可用字段</p><code>${(options[task.id] || ['input', 'output.format', 'output.entryFileNames', 'output.chunkFileNames', 'output.manualChunks']).join(' · ')}</code>
    <button class="simple" id="notices">第三方许可 ${icon('ChevronRight', 15)}</button></div>`,
  )
  $('#notices').onclick = () => modal('第三方许可', $('#licenses').innerHTML)
}
let task,
  problemTab,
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
  const [heading, ...rows] = examples[task.id]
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
    <span class="tag">${engineMark(t)} ${t.engine}</span>
    ${solved(t) ? `<span class="passed">${icon('CircleCheck', 15)} 已通过</span>` : ''}</div>`
}
function knowledgeArticle(t) {
  const { title, intro, sections, sources } = knowledge[t.id]
  const format = (text) => escape(text).replace(/`([^`]+)`/g, '<code>$1</code>')
  const references = [
    ...sources,
    {
      title: 'Bundler Gym · 第 ' + t.id + ' 关学习笔记',
      url: repo.replace('/tree/', '/blob/') + originals[Number(t.id)] + '/docs/learning.md',
    },
  ]
  return `<article class="knowledge">
    <h2>${format(title)}</h2>
    <p>${format(intro)}</p>
    ${sections
      .map(({ heading, text }) => `<section><h3>${format(heading)}</h3><p>${format(text)}</p></section>`)
      .join('')}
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
      <a class="doclink" href="${task.docs}" target="_blank" rel="noopener">${icon('BookOpenText', 16)} ${task.engine} 配置文档 ${icon('ArrowUpRight', 14)}</a>
      </article>`
  } else if (tab === 'knowledge') {
    area.innerHTML = knowledgeArticle(task)
  } else if (tab === 'files') {
    const paths = Object.keys(task.files)
    area.innerHTML = `<article><div class="line"><h2>项目文件</h2><span class="spacer"></span><span class="note">${icon('LockKeyhole', 13)} 只读</span></div>
      <div class="paths">${paths.map((path) => `<button>${icon('FileCode', 15)}${path}</button>`).join('')}</div><div class="source" id="file-content"></div>
      <a class="doclink" href="${repo + originals[Number(task.id)]}" target="_blank" rel="noopener">查看原项目 ${icon('ArrowUpRight', 15)}</a></article>`
    const buttons = area.querySelectorAll('.paths button')
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          buttons.forEach((el) => el.classList.toggle('selected', el === b))
          viewer?.destroy()
          viewer = showCode($('#file-content'), task.files[paths[i]])
        }),
    )
    buttons[0].click()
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
  data.drafts[task.id] = text
  $('#modified').hidden = text === task.starter
  save()
  if (running) cancel()
  if (result?.source !== text) {
    result = null
    showResults('results')
  }
}
$('#reset').onclick = () => {
  replaceText(task.starter)
  toast('已恢复初始配置，可撤销')
}
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(currentText())
    toast('已复制配置')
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

function showResults(tab) {
  tabs('#result-tabs', tab)
  preview?.destroy()
  const area = $('#result')
  area.scrollTop = 0
  $('#timing').innerHTML = result?.builds ? `${icon('Timer', 15)} ${result.elapsed} ms` : ''
  if (running) {
    area.innerHTML = `<div class="empty">${icon('LoaderCircle', 20)} 正在本地构建…</div>`
  } else if (result?.error) {
    area.innerHTML = `<div class="error"><strong>${icon('CircleAlert')} 无法构建</strong><p>${escape(result.error)}</p></div>`
  } else if (!result) {
    area.innerHTML = `<div class="empty">${icon('Play')}配置已修改，运行后查看${tab === 'artifacts' ? '构建产物' : '检查结果'}</div>`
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
        <strong>${titles[Number(task.id)][index]}</strong>
        <span class="detail">${escape(detail)}</span>
        <span class="flag">${pass ? '通过' : '未通过'}</span>
      </div>`,
        )
        .join('')}</div>`
    if (submitted) $('#continue').onclick = () => (nextTask ? (location.hash = nextTask.id) : library())
  } else {
    area.innerHTML = `<div class="outputs"><div class="builds">${result.builds.map((b, i) => `<button data-index="${i}">${b.label}</button>`).join('')}</div>
      <div class="paths" id="generated"></div><div id="artifact-content" class="source"></div></div>`
    const buttons = area.querySelectorAll('.builds button')
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          buttons.forEach((el) => el.classList.toggle('selected', el === b))
          const files = result.builds[i].files
          $('#generated').innerHTML = files
            .map(
              (f) =>
                `<button>${escape(f.path)}<span>${new TextEncoder().encode(f.text).length} B</span></button>`,
            )
            .join('')
          const paths = area.querySelectorAll('#generated button')
          paths.forEach(
            (item, j) =>
              (item.onclick = () => {
                paths.forEach((el) => el.classList.toggle('selected', el === item))
                preview?.destroy()
                preview = showCode($('#artifact-content'), files[j].text)
              }),
          )
          paths[0]?.click()
        }),
    )
    buttons[0].click()
  }
}
$('#result-tabs').onclick = (e) => {
  const item = e.target.closest('button')
  if (item) showResults(item.dataset.tab)
}
function busy(state) {
  running = state
  $('#run').disabled = $('#submit').disabled = state
}
function cancel() {
  generation++
  clearTimeout(timeout)
  worker?.terminate()
  worker = null
  busy(false)
}
function run(submitted = false) {
  if (running) return
  const source = currentText()
  const current = ++generation
  if (document.body.classList.contains('expanded')) $('#expand').click()
  busy(true)
  result = null
  showResults('results')
  function finish(response) {
    if (generation !== current || !running) return
    clearTimeout(timeout)
    busy(false)
    result = { ...response, source, submitted }
    if (response.error) cancel()
    if (submitted && response.checks?.every((check) => check.pass)) {
      if (!solved(task)) data.solved.push(task.id)
      progress()
      save()
      if (problemTab === 'question') statement('question')
    }
    showResults('results')
  }
  try {
    worker ??= new GymWorker()
    worker.onmessage = (event) => finish(event.data)
    worker.onerror = (event) =>
      finish({ error: event.message || '无法启动 Web Worker，请使用支持 WebAssembly 的现代浏览器。' })
    timeout = setTimeout(() => finish({ error: '构建超过 60 秒。请检查网络连接与配置后重试。' }), 60000)
    worker.postMessage({ id: task.id, source, fixtures })
  } catch (error) {
    finish({ error: error.message })
  }
}
$('#run').onclick = () => run()
$('#submit').onclick = () => run(true)
$('#run kbd').textContent = /Mac/.test(navigator.platform) ? '⌘ ↵' : 'Ctrl ↵'
window.addEventListener(
  'keydown',
  (e) => {
    if (dialog.open) return
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
    if (e.key === 'Escape' && document.body.classList.contains('expanded')) $('#expand').click()
  },
  true,
)
function openTask() {
  if (running) cancel()
  $('#toast').hidden = true
  const next = tasks.find((t) => t.id === location.hash.slice(1)) || tasks[1]
  task = next
  const index = tasks.indexOf(task)
  $('#prev').disabled = index === 0
  $('#next').disabled = index === tasks.length - 1
  $('#prev').onclick = () => {
    location.hash = tasks[index - 1].id
  }
  $('#next').onclick = () => {
    location.hash = tasks[index + 1].id
  }
  document.title = task.title + ' · Bundler Gym'
  $('#filename').textContent = names[task.engine] + '.config.json5'
  $('#engine').innerHTML = `<i></i>${task.engine} ${versions[task.engine]}<span>WASM</span>`
  const text = data.drafts[task.id] ?? task.starter
  $('#modified').hidden = text === task.starter
  editor.setState(editorState(text, edited))
  progress()
  statement('question')
  run()
}
window.addEventListener('hashchange', openTask)
openTask()
