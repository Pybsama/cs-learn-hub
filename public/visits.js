// Only the public pages and their entry links load this file. One fixed path per load.
// No saved work, hash routes, query strings, answer clicks or custom events.
;(() => {
  const page = document.currentScript.dataset.page
  if (
    location.origin !== 'https://cslearnhub.vercel.app' ||
    (location.pathname !== page && !page.startsWith('/play/')) ||
    navigator.doNotTrack === '1' ||
    navigator.globalPrivacyControl ||
    navigator.webdriver
  )
    return
  if (document.referrer) {
    const from = new URL(document.referrer)
    if (from.pathname !== '/' || from.search || from.hash) return
  }
  let sent = false
  window.vaq = [
    [
      'beforeSend',
      (event) => {
        if (sent || event.type !== 'pageview') return null
        sent = true
        return { type: 'pageview', url: location.origin + page }
      },
    ],
    ['pageview', { path: page }],
  ]
  const script = document.createElement('script')
  script.dataset.disableAutoTrack = '1'
  script.src = '/_vercel/insights/script.js'
  document.head.append(script)
})()
