// Script injecté dans les pages du navigateur intégré.
// Sur YouTube : masque l'accueil, les recommandations, les Shorts et les commentaires,
// et lit la catégorie officielle de chaque vidéo pour décider si c'est un tuto.

import { CODE_SANS_APERCU, CODE_RESTER_ACTIF } from '../shared/sansApercu'
import { ipcRenderer, webFrame } from 'electron'

// Pages de connexion Google : même identité honnête que l'en-tête envoyé par navigateur.ts (Chromium + Electron/x),
// pour que le JavaScript de la page et la requête disent la même chose. Rien d'autre n'est maquillé.
if (/^(accounts\.google\.com|accounts\.youtube\.com|myaccount\.google\.com)$/.test(location.hostname)) {
  const ua = /Electron\//.test(navigator.userAgent) ? navigator.userAgent : navigator.userAgent.replace(/ Safari\/[\d.]+$/, ` Electron/${process.versions.electron}$&`)
  webFrame.executeJavaScript(`(() => {
    const ua = ${JSON.stringify(ua)};
    const def = (o, k, v) => { try { Object.defineProperty(o, k, { get: () => v, configurable: true }) } catch (e) {} };
    def(Navigator.prototype, 'userAgent', ua);
    def(Navigator.prototype, 'appVersion', ua.replace(/^Mozilla\\//, ''));
  })()`)
}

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

/** Un Short ouvert depuis YouTube (sans recharger la page) devient une vidéo normale : il est donc vérifié. */
function sortirDesShorts() {
  const m = /^\/shorts\/([\w-]+)/.exec(location.pathname)
  if (m) location.replace('/watch?v=' + m[1])
}

function surveillerYoutube() {
  injecterCss()
  sortirDesShorts()
  setInterval(sortirDesShorts, 500)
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

// Pas d'aperçu vidéo au survol (YouTube, réseaux, banques de vidéos…) : script exécuté dans la page elle-même
if (/^https?:/.test(location.href)) webFrame.executeJavaScript(CODE_SANS_APERCU).catch(() => {})
// YouTube Music / YouTube : pas de pause « Continuer à regarder ? » pendant que tu travailles
if (/^https?:/.test(location.href)) webFrame.executeJavaScript(CODE_RESTER_ACTIF).catch(() => {})

// Lecture protégée (Spotify, Deezer, Apple Music…) : on cache PlayReady pour que les sites utilisent Widevine.
// PlayReady décode avec la carte graphique, lié à la fenêtre : quand le panneau Musique se cache (tu passes dans
// Photoshop), la lecture s'arrêtait, et ses erreurs de décodage faisaient sauter les morceaux en boucle.
if (/^https?:/.test(location.href))
  webFrame
    .executeJavaScript(
      `(() => {
  if (!navigator.requestMediaKeySystemAccess || navigator.__workosSansPlayReady) return true;
  navigator.__workosSansPlayReady = true;
  const original = navigator.requestMediaKeySystemAccess.bind(navigator);
  navigator.requestMediaKeySystemAccess = (systeme, configs) =>
    /playready/i.test(String(systeme)) ? Promise.reject(new DOMException('Unsupported keySystem or supportedConfigurations.', 'NotSupportedError')) : original(systeme, configs);
  return true;
})()`
    )
    .catch(() => {})

// Journal de la musique (Spotify, Deezer, YouTube Music…) : ce que fait le lecteur, pour comprendre une coupure
if (/(^|\.)(open\.spotify\.com|music\.youtube\.com|deezer\.com|soundcloud\.com|music\.apple\.com|tidal\.com)$/.test(location.hostname)) {
  const noter = (t: string) => ipcRenderer.send('journal-musique', `${location.hostname} ${t}`)
  for (const ev of ['play', 'playing', 'pause', 'ended', 'error', 'stalled', 'waiting', 'emptied', 'abort'])
    document.addEventListener(
      ev,
      (e) => {
        const m = e.target as HTMLMediaElement
        if (!(m instanceof HTMLMediaElement)) return
        noter(`${ev} ${m.tagName.toLowerCase()} t=${m.currentTime.toFixed(1)}s muet=${m.muted} erreur=${m.error?.code ?? '-'} visible=${document.visibilityState}`)
      },
      true
    )
  document.addEventListener('visibilitychange', () => noter('visibilité ' + document.visibilityState))
  let dernier = ''
  setInterval(() => {
    const t = (navigator as any).mediaSession?.metadata?.title
    if (t && t !== dernier) {
      dernier = t
      noter(`morceau « ${t} »`)
    }
  }, 1000)
  window.addEventListener('error', (e) => noter('erreur page : ' + e.message))
}

if (estYoutube()) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', surveillerYoutube)
  else surveillerYoutube()
}

// ---------- Instagram et Snapchat sans Reels : messages seulement ----------
// Ces sites changent de page sans recharger : on surveille l'adresse et on revient aux messages.
const REGLES_MESSAGES: { hote: RegExp; permis: RegExp; retour: string; css: string }[] = [
  {
    hote: /(^|\.)instagram\.com$/,
    permis: /^\/(direct|accounts|challenge|emails|session|two_factor|consent|privacy|legal)(\/|$)/,
    retour: '/direct/inbox/',
    css: `a[href="/"], a[href="/explore/"], a[href^="/reels"], a[href="#"][role="link"]:has(svg[aria-label*="Reels"]), a:has(svg[aria-label="Home"]), a:has(svg[aria-label="Accueil"]),
          a:has(svg[aria-label="Explore"]), a:has(svg[aria-label="Découvrir"]), a:has(svg[aria-label="Reels"]), a:has(svg[aria-label="Threads"]) { display: none !important; }`
  },
  {
    hote: /^www\.snapchat\.com$/,
    permis: /^\/(web|accounts|login|privacy|legal)(\/|$)/,
    retour: '/web',
    css: `a[href*="spotlight"], a[href*="discover"], a[href*="/stories"] { display: none !important; }`
  }
]

const regle = REGLES_MESSAGES.find((r) => r.hote.test(location.hostname))
if (regle) {
  const verifier = () => {
    if (!regle.permis.test(location.pathname)) location.replace(regle.retour)
  }
  verifier()
  setInterval(verifier, 400)
  window.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style')
    s.textContent = regle.css
    document.head.appendChild(s)
  })
}

window.addEventListener('DOMContentLoaded', () => {
  ipcRenderer.sendToHost('page-prete', location.href)
})
