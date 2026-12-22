import JSON5 from 'json5'

export function parseConfig(text) {
  if (text.length > 8192) throw Error('配置过长。请只填写本题所需的配置对象。')
  let config
  try {
    config = JSON5.parse(text)
  } catch (error) {
    throw Error(
      '第 ' +
        error.lineNumber +
        ' 行，第 ' +
        error.columnNumber +
        ' 列附近有语法错误。请检查引号、括号和逗号。只需填写配置对象。',
    )
  }
  if (!config || Array.isArray(config) || typeof config !== 'object')
    throw Error('请填写一个用大括号包裹的配置对象。')
  return config
}
