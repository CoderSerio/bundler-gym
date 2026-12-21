import { EditorState } from '@codemirror/state'
import {
  EditorView,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  drawSelection,
} from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { bracketMatching, indentOnInput, HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { javascript } from '@codemirror/lang-javascript'
import { css } from '@codemirror/lang-css'
import { tags } from '@lezer/highlight'

const colors = HighlightStyle.define([
  { tag: [tags.propertyName, tags.labelName, tags.variableName, tags.tagName], color: 'var(--syntax-key)' },
  { tag: tags.string, color: 'var(--syntax-str)' },
  { tag: tags.comment, color: 'var(--syntax-note)' },
  { tag: [tags.keyword, tags.bool, tags.number], color: 'var(--syntax-val)' },
  { tag: [tags.brace, tags.squareBracket], color: 'var(--syntax-brace)' },
])

export function editorState(doc, onChange, label) {
  return EditorState.create({
    doc,
    extensions: [
      lineNumbers(),
      EditorView.lineWrapping,
      javascript(),
      syntaxHighlighting(colors),
      EditorState.tabSize.of(2),
      EditorView.contentAttributes.of({ 'aria-label': label, spellcheck: 'false' }),
      bracketMatching(),
      closeBrackets(),
      indentOnInput(),
      history(),
      drawSelection(),
      highlightActiveLine(),
      highlightActiveLineGutter(),
      keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) onChange(update.state.doc.toString())
      }),
    ],
  })
}
export function showCode(parent, doc, path) {
  return new EditorView({
    parent,
    doc,
    extensions: [
      EditorView.editable.of(false),
      EditorState.readOnly.of(true),
      EditorView.lineWrapping,
      ...(path ? [lineNumbers(), EditorView.contentAttributes.of({ 'aria-label': path + '，只读' })] : []),
      path?.endsWith('.css')
        ? css()
        : javascript({ typescript: /\.tsx?$/.test(path), jsx: /\.[jt]sx$/.test(path) }),
      syntaxHighlighting(colors),
    ],
  })
}
export { EditorView }
