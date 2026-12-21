// The threaded WASM packages need an isolated top-level page. Vite sends
// headers directly. On GitHub Pages install the scoped worker only on demand.
export const isolated =
  import.meta.env.MODE !== 'offline' && self.crossOriginIsolated && typeof SharedArrayBuffer !== 'undefined'

export function isolationBlocker() {
  if (isolated) return ''
  if (import.meta.env.MODE === 'offline' || location.protocol === 'file:')
    return '这个打包器需要多线程，请到在线版运行。'
  if (window !== window.top || !window.isSecureContext || !('serviceWorker' in navigator))
    return '此处无法开启多线程。请用现代浏览器在独立标签页打开 HTTPS 在线版。'
  return ''
}

export async function prepareIsolation() {
  let timer
  try {
    const ready = navigator.serviceWorker
      .register(import.meta.env.BASE_URL + 'isolation.js')
      .then(() => navigator.serviceWorker.ready)
    await Promise.race([
      ready,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('启用跨源隔离超时')), 10000)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}
