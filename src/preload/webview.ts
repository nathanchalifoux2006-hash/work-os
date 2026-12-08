// Script injecté dans les pages du navigateur intégré.
// Sur YouTube : masque l'accueil, les recommandations, les Shorts et les commentaires,
// et lit la catégorie officielle de chaque vidéo pour décider si c'est un tuto.

import { ipcRenderer } from 'electron'

const CSS_YOUTUBE = `
  ytd-browse[page-subtype="home"] #contents, ytd-browse[page-subtype="home"] #header,
  ytd-browse[page-subtype="subscriptions"], ytd-browse[page-subtype="trending"],
  #secondary, #related, ytd-watch-next-secondary-results-renderer,
  #comments, ytd-comments, ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts],
  ytd-shelf-renderer:has(a[href^="/shorts"]), ytd-video-renderer:has(a[href^="/shorts"]),
  a[title="Shorts"], ytd-guide-entry-renderer:has(a[title="Shorts"]), ytd-mini-guide-entry-renderer[aria-label="Shorts"],
  #guide, ytd-mini-guide-renderer, #guide-button, tp-yt-app-drawer,
  .ytp-endscreen-content, .ytp-ce-element, .ytp-pause-overlay, .ytp-suggestion-set,
  ytd-merch-shelf-renderer, #chat, ytd-live-chat-frame, #masthead #end #buttons ytd-notification-topbar-button-renderer
  { display: none !important; }
  ytd-browse[page-subtype="home"]::after {
    content: "Cherche un tuto dans la barre de recherche ci-dessus."; display: block; text-align: center;
    margin-top: 120px; font: 600 20px Inter, Roboto, sans-serif; color: #5B6478;
  }
  ytd-app { --ytd-mini-guide-width: 0 !important; }
  ytd-page-manager { margin-left: 0 !important; }
`

function estYoutube() {
  return /(^|\.)youtube\.com$/.test(location.hostname) && !location.hostname.startsWith('music.')
}

function injecterCss() {
  if (document.getElementById('workos-yt')) return
  const s = document.createElement('style')
  s.id = 'workos-yt'
  s.textContent = CSS_YOUTUBE
  ;(document.head || document.documentElement).appendChild(s)
}

let derniereVideo = ''
async function analyserVideo() {
  if (location.pathname !== '/watch') return
  const url = location.href
  const id = new URLSearchParams(location.search).get('v')
  if (!id || id === derniereVideo) return
  derniereVideo = id
  // On relit la page de la vidéo : les métadonnées de l'arbre peuvent être en retard
  // après une navigation interne de YouTube.
  let categorie = ''
  let titre = ''
  let description = ''
  let chaine = ''
  try {
    const html = await (await fetch(`https://www.youtube.com/watch?v=${id}`, { credentials: 'include' })).text()
    categorie = /"category":"([^"]+)"/.exec(html)?.[1] ?? ''
    titre = JSON.parse(`"${/"title":\{"simpleText":"((?:[^"\\]|\\.)*)"/.exec(html)?.[1] ?? /<meta name="title" content="([^"]*)"/.exec(html)?.[1] ?? ''}"`)
    description = JSON.parse(`"${(/"shortDescription":"((?:[^"\\]|\\.)*)"/.exec(html)?.[1] ?? '').slice(0, 3000).replace(/\\$/, '')}"`)
    chaine = /"ownerChannelName":"([^"]+)"/.exec(html)?.[1] ?? ''
  } catch {
    titre = document.title.replace(/ - YouTube$/, '')
    categorie = document.querySelector('meta[itemprop="genre"]')?.getAttribute('content') ?? ''
  }
  ipcRenderer.sendToHost('youtube-video', { url, titre, description, categorie, chaine, id })
}

/** Retire ce que le CSS ne peut pas viser : puces « Shorts », étagères de Shorts. */
function nettoyer() {
  document.querySelectorAll<HTMLElement>('yt-chip-cloud-chip-renderer, chip-shape, ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer').forEach((c) => {
    if (/^\s*Shorts\s*$/i.test(c.textContent || '')) c.style.display = 'none'
  })
  document.querySelectorAll<HTMLElement>('ytd-reel-shelf-renderer, grid-shelf-view-model, ytm-shorts-lockup-view-model, ytd-rich-section-renderer').forEach((s) => {
    if (s.querySelector('a[href^="/shorts"]') || /shorts/i.test(s.getAttribute('is-shorts') ?? '')) s.style.display = 'none'
  })
}

function surveillerYoutube() {
  injecterCss()
  setInterval(nettoyer, 800)
  analyserVideo()
  document.addEventListener('yt-navigate-finish', () => {
    injecterCss()
    analyserVideo()
  })
  setInterval(analyserVideo, 2000)
  // Temps de visionnage (seulement vidéo en lecture et onglet visible)
  setInterval(() => {
    const v = document.querySelector('video') as HTMLVideoElement | null
    if (location.pathname === '/watch' && v && !v.paused && !document.hidden) ipcRenderer.sendToHost('youtube-lecture', { url: location.href, titre: document.title.replace(/ - YouTube$/, '') })
  }, 5000)
}

if (estYoutube()) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', surveillerYoutube)
  else surveillerYoutube()
}

window.addEventListener('DOMContentLoaded', () => {
  ipcRenderer.sendToHost('page-prete', location.href)
})
