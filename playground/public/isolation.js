// GitHub Pages does not let the app set its own HTTP headers. Only change
// this site's navigations and worker scripts. No caching or request proxying.
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (!['document', 'worker'].includes(request.destination)) return
  if (!request.url.startsWith(self.registration.scope)) return
  event.respondWith(
    fetch(request).then((response) => {
      if (!response.ok || response.redirected) return response
      const headers = new Headers(response.headers)
      headers.set('Cross-Origin-Opener-Policy', 'same-origin')
      headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
      return new Response(response.body, { status: response.status, headers })
    }),
  )
})
