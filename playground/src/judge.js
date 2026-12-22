// Judge what each bundler actually produced, independent of its configuration syntax.
export const verdict = (pass, detail) => ({ pass: Boolean(pass), detail })

export function judgeCache({ js, css }, repeat, changed) {
  const pair = (a, b) => (a && b ? a.path + ' → ' + b.path : '未生成所需文件，请检查打包配置')
  return [
    verdict(js && css && js.path === repeat.js?.path && css.path === repeat.css?.path, pair(js, repeat.js)),
    verdict(
      js && changed.js && js.text !== changed.js.text && js.path !== changed.js.path,
      pair(js, changed.js),
    ),
    verdict(css && css.path === changed.css?.path && css.text === changed.css.text, pair(css, changed.css)),
  ]
}

export function judgeTree({ js, css }) {
  const code = js?.text || ''
  const hasAdd = /function add\s*\(/.test(code)
  const called = /\badd\(1,\s*2\)/.test(code)
  const unused = ['sub', 'heavyUnused'].filter((name) => code.includes('function ' + name + '('))
  const log = /console\.log\(\s*["']\[legacy\] side effect executed["']\s*\)/.test(code)
  const styles = css?.text.includes('padding')
  return [
    verdict(hasAdd && called, hasAdd && called ? '入口调用了 add(1, 2)' : '缺少加法函数或入口调用'),
    verdict(
      !unused.length && hasAdd,
      !hasAdd ? '请先打包工具模块' : unused.length ? '仍然包含 ' + unused.join('、') : '未发现多余函数',
    ),
    verdict(log && styles, !log ? '初始化日志已丢失' : styles ? '日志和样式均保留' : '未找到页面样式'),
  ]
}
