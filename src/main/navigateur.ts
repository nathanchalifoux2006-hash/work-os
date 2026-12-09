// Phase 4 : navigateur intégré limité aux sites autorisés, YouTube « tutos seulement », téléchargements, assistant IA.

import { noterMusique } from './journalMusique'
import { app, session, webContents, clipboard, ClipboardItem, desktopCapturer, screen, shell, Notification, WebContents } from 'electron'
import { join } from 'path'
import { mkdirSync, writeFileSync } from 'fs'
import { dossierData } from './chemins'
import { lireConfig, ecrireConfig } from './config'
import { gerer } from './ipc'
import { bd, kvLire, kvEcrire, evenement } from './db'
import { diffuser, etatPartage, majEtat } from './etat'
import { exigerJeton, jetonValide } from './securite'
import { estAutorise, hoteDe, normaliserDomaine } from './logique/domaines'
import { classerVideo, dureePenalite, estYoutube } from './logique/youtube'
import { jourLocal } from './logique/score'
import { fenetrePrincipale, fenetreIA } from './fenetres'
import { modules } from './modules'
import { reglages } from './reglages'
import type { VideoYoutube } from '../shared/types'
import { DOMAINES_RESSOURCES } from '../shared/ressources'
import { analyseActive, verdictConnu, incertainPermis, analyserPage, enregistrerIpcAnalyse } from './analyseSites'
import { CODE_INFOS_PAGE } from './logique/sites'
import { suivreLecteur } from './journalMusique'

export const PARTITION_NAV = 'persist:navigateur'
export const PARTITION_IA = 'persist:ia'
export const PARTITION_MUSIQUE = 'persist:musique'
export const PARTITION_MESSAGES = 'persist:messages'
const PARTITIONS = [PARTITION_NAV, PARTITION_IA, PARTITION_MUSIQUE, PARTITION_MESSAGES]

// Connexion Google : Google refuse tout navigateur qui se fait passer pour un autre (« This browser or app may
// not be secure ») : un faux Firefox (ancienne méthode de WorkOS) comme un faux Chrome sont rejetés. Ce qui passe,
// mesuré par d'autres apps Electron (Orca, Freedom) : l'identité honnête, Chromium + « Electron/x ».
// Sur les pages de connexion Google seulement, WorkOS envoie donc cette identité, sans toucher aux indices
// client (sec-ch-ua) ; la même valeur est donnée au JavaScript de la page dans preload/webview.ts.
export function uaGoogle(ua: string) {
  return /Electron\//.test(ua) ? ua : ua.replace(/ Safari\/[\d.]+$/, ` Electron/${process.versions.electron}$&`)
}
const PAGES_CONNEXION_GOOGLE = ['https://accounts.google.com/*', 'https://accounts.youtube.com/*', 'https://myaccount.google.com/*']

/** Tous les domaines autorisés en ce moment (liste blanche + école + IA + musique + accès temporaires). */
export function domainesAutorises(): string[] {
  const s = lireConfig<any>('sites')
  const ecole = (lireConfig<any>('ecole').outils ?? []).map((o: any) => hoteDe(o.url)).filter(Boolean)
  const ia = (lireConfig<any>('ia').assistants ?? []).map((a: any) => hoteDe(a.url)).filter(Boolean)
  const musique = (lireConfig<any>('musique').services ?? []).map((m: any) => hoteDe(m.web)).filter(Boolean)
  const temporaires = Object.entries(etatPartage().sitesTemporaires)
    .filter(([, t]) => t > Date.now())
    .map(([d]) => d)
  const formation = (s.formation ?? []).map((f: any) => hoteDe(f.url)).filter(Boolean)
  const youtube = Date.now() < etatPartage().youtubeBloqueJusqua ? [] : ['youtube.com', 'youtu.be']
  return [...(s.autorises ?? []), ...(s.office ?? []), ...DOMAINES_RESSOURCES, ...formation, ...ecole, ...ia, ...musique, ...temporaires, ...youtube, 'music.youtube.com', 'udemycdn.com', 'thinkific.com', 'kajabi-cdn.com']
}

function domainesTechniques(): string[] {
  return lireConfig<any>('sites').techniques?.domaines ?? []
}

// ---------- Panneau Messages : sites permis seulement là, et seulement sur certaines pages ----------
interface ServiceMessages {
  id: string
  url: string
  domaines: string[]
  chemins?: Record<string, string[]>
}
function servicesMessages(): ServiceMessages[] {
  return lireConfig<any>('messages').services ?? []
}
/** null = pas un site du panneau Messages ; sinon l'URL vers laquelle rediriger (ou '' si la page est permise). */
export function regleMessages(url: string): string | null {
  const h = hoteDe(url)
  if (!h) return null
  for (const s of servicesMessages()) {
    if (!s.domaines.some((d) => h === d || h.endsWith('.' + d))) continue
    for (const [hote, prefixes] of Object.entries(s.chemins ?? {})) {
      const hh = hote.replace(/^www\./, '')
      if (h === hh || h.endsWith('.' + hh)) {
        const chemin = new URL(url).pathname
        return prefixes.some((p) => chemin === p || chemin.startsWith(p + '/') || chemin.startsWith(p + '?')) ? '' : s.url
      }
    }
    return ''
  }
  return null
}

export function partitionDe(wc: WebContents): string {
  for (const p of PARTITIONS) if (wc.session === session.fromPartition(p)) return p
  return PARTITION_NAV
}

export function urlAutorisee(url: string, partition: string = PARTITION_NAV): boolean {
  if (partition === PARTITION_MESSAGES && regleMessages(url) !== null) return true
  if (url.startsWith('workos:') || url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:')) return true
  if (!/^https?:/i.test(url)) return false
  const h = hoteDe(url) ?? ''
  // YouTube bloqué (pénalité) : même music.youtube.com reste permis, pas youtube.com
  if (/(^|\.)youtube\.com$/.test(h) && !/^music\./.test(h) && Date.now() < etatPartage().youtubeBloqueJusqua) return false
  if (estAutorise(url, domainesAutorises()) || estAutorise(url, domainesTechniques().filter((d) => /accounts\.google|login|auth|microsoftonline|live\.com|office|sharepoint|epicgames|apple\.com|amazon\.com/.test(d)))) return true
  // Analyse des sites (navigateur de travail seulement) : un site de travail passe, un site de divertissement est
  // bloqué, un site inconnu se charge puis est analysé (contenu de la page) dès qu'il est prêt.
  if (partition !== PARTITION_NAV || !analyseActive() || estDistraction(url)) return false
  const v = verdictConnu(url)
  return v ? v.usage === 'travail' : true
}

/** Raison du blocage à afficher (« Streaming vidéo », « Indices de divertissement : … »), si l'analyse en a une. */
export function raisonBlocage(url: string): string | undefined {
  const v = analyseActive() ? verdictConnu(url) : null
  return v?.usage === 'divertissement' ? v.raison : undefined
}

/** Blocage décidé par l'analyse d'une page (pas par une liste) : tu peux le corriger en un clic. */
export function corrigeable(url: string): boolean {
  return analyseActive() && verdictConnu(url)?.source === 'auto'
}

/** Page à analyser : pas dans tes listes, pas encore classée, pas une page technique. */
export function besoinAnalyse(url: string): boolean {
  if (!analyseActive() || !/^https?:/i.test(url) || estDistraction(url)) return false
  if (estAutorise(url, domainesAutorises()) || estAutorise(url, domainesTechniques())) return false
  return !verdictConnu(url) && !incertainPermis(url)
}

// ---------- Liens de confiance ----------
// Un lien suivi depuis une page autorisée (devoir du prof sur Omnivox, page de connexion pendant une installation,
// choix du compte Google…) est autorisé lui aussi, et reste ouvert un moment. Seuls les sites de distraction
// (réseaux sociaux, streaming… liste « distractions » de sites.json) restent bloqués.
const DISTRACTIONS = ['facebook.com', 'instagram.com', 'tiktok.com', 'twitter.com', 'x.com', 'reddit.com', 'twitch.tv', 'kick.com', 'netflix.com', 'primevideo.com', 'disneyplus.com', 'crunchyroll.com', 'snapchat.com', 'threads.net', '9gag.com', 'tumblr.com', 'roblox.com']
function estDistraction(url: string) {
  const h = hoteDe(url) ?? ''
  const liste: string[] = lireConfig<any>('sites').distractions ?? DISTRACTIONS
  return liste.some((d) => h === d || h.endsWith('.' + d)) || (/(^|\.)youtube\.com$/.test(h) && !/^music\./.test(h))
}

export function faireConfiance(url: string, depuis: string | undefined, partition: string): boolean {
  if (!depuis || !/^https?:/i.test(url) || !/^https?:/i.test(depuis) || estDistraction(url)) return false
  if (analyseActive() && verdictConnu(url)?.usage === 'divertissement') return false
  if (!urlAutorisee(depuis, partition)) return false
  const d = hoteDe(url)
  if (!d) return false
  const minutes = lireConfig<any>('sites').liensDeConfianceMinutes ?? 120
  majEtat({ sitesTemporaires: { ...etatPartage().sitesTemporaires, [d]: Date.now() + minutes * 60_000 } })
  journalNavigation(`confiance ${d} (depuis ${hoteDe(depuis)})`)
  return true
}

/** Journal des pages bloquées ou ouvertes par confiance (data/navigation.log, 300 dernières lignes) : pour comprendre un blocage. */
const journal: string[] = []
function journalNavigation(ligne: string) {
  journal.push(`${new Date().toLocaleString('fr-CA')} ${ligne}`)
  if (journal.length > 300) journal.shift()
  try {
    writeFileSync(join(dossierData(), 'navigation.log'), journal.join('\n'))
  } catch {
    /* ignore */
  }
}

function versHote(wc: WebContents, canal: string, d: any) {
  const hote = (wc as any).hostWebContents as WebContents | undefined
  hote?.send(canal, d)
}

function nettoyerUserAgent(ua: string) {
  // Retire « Electron/x » et « WorkOS/x » : certains sites (Google) refusent sinon la connexion.
  return ua.replace(/\s?Electron\/[\d.]+/, '').replace(/\s?workos\/[\d.]+/i, '').replace(/\s?WorkOS\/[\d.]+/, '')
}

function configurerSession(partition: string) {
  const s = session.fromPartition(partition)
  s.setUserAgent(nettoyerUserAgent(s.getUserAgent()))
  // Musique : réponse du serveur de licences Widevine (Spotify, Deezer…) notée dans le journal de la musique.
  // Une licence refusée (403, 500) fait sauter chaque morceau : c'est le signe d'une app non signée VMP.
  if (partition === PARTITION_MUSIQUE)
    s.webRequest.onCompleted({ urls: ['https://*/*'] }, (d) => {
      if (/widevine|license|licence|drm/i.test(d.url) && d.method === 'POST') noterMusique(`licence DRM : HTTP ${d.statusCode} (${new URL(d.url).hostname})`)
    })
  // Seules les pages (cadre principal) sont filtrées ; images, scripts et vidéos des sites autorisés passent.
  s.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => {
    if (partition === PARTITION_MESSAGES && d.resourceType === 'mainFrame') {
      const r = regleMessages(d.url)
      if (r) return cb({ redirectURL: r }) // ex. Reels ou accueil Instagram → messages
    }
    if (d.resourceType === 'mainFrame' && !urlAutorisee(d.url, partition)) {
      // lien ou redirection depuis la page actuelle, si elle est autorisée
      if (d.webContents && faireConfiance(d.url, d.webContents.getURL(), partition)) return cb({})
      journalNavigation(`bloqué ${d.url.slice(0, 160)} (page : ${d.webContents?.getURL().slice(0, 80) ?? '?'})`)
      if (d.webContents) versHote(d.webContents, 'site-bloque', { url: d.url, domaine: hoteDe(d.url), raison: raisonBlocage(d.url), corrigeable: corrigeable(d.url), wcId: d.webContents.id })
      return cb({ cancel: true })
    }
    // Site inconnu : il se charge caché derrière « Analyse… » le temps de lire la page (voir analyserWebview)
    if (partition === PARTITION_NAV && d.resourceType === 'mainFrame' && d.webContents && besoinAnalyse(d.url)) versHote(d.webContents, 'site-analyse', { url: d.url, domaine: hoteDe(d.url), wcId: d.webContents.id })
    // Shorts → vidéo normale (et donc soumise à la détection tuto)
    const m = d.resourceType === 'mainFrame' && /^https:\/\/(www\.|m\.)?youtube\.com\/shorts\/([\w-]+)/.exec(d.url)
    if (m) return cb({ redirectURL: `https://www.youtube.com/watch?v=${m[2]}` })
    cb({})
  })
  s.webRequest.onBeforeSendHeaders({ urls: PAGES_CONNEXION_GOOGLE }, (d, cb) => {
    const h = { ...d.requestHeaders }
    h['User-Agent'] = uaGoogle(h['User-Agent'] ?? s.getUserAgent())
    cb({ requestHeaders: h })
  })
  s.setPermissionRequestHandler((_wc, permission, cb) => {
    // Micro et presse-papiers utiles aux IA ; notifications, géolocalisation… refusées.
    cb(['clipboard-read', 'clipboard-sanitized-write', 'media', 'fullscreen', 'mediaKeySystem'].includes(permission))
  })
  s.on('will-download', (_e, item, wc) => {
    const dossier = join(app.getPath('downloads'), 'WorkOS')
    mkdirSync(dossier, { recursive: true })
    const chemin = join(dossier, item.getFilename())
    item.setSavePath(chemin)
    const id = Date.now()
    const hote = (wc as any)?.hostWebContents ?? fenetrePrincipale?.webContents
    const envoyer = (d: any) => hote?.send('telechargement', { id, nom: item.getFilename(), chemin, ...d })
    envoyer({ etat: 'debut', total: item.getTotalBytes() })
    item.on('updated', () => envoyer({ etat: 'progression', recu: item.getReceivedBytes(), total: item.getTotalBytes() }))
    item.once('done', (_ev, etat) => {
      envoyer({ etat: etat === 'completed' ? 'fini' : 'echec' })
      if (etat === 'completed') evenement(jourLocal(), 'telechargement', { nom: item.getFilename() })
    })
  })
  return s
}

// Enregistré dès le chargement du module, avant la création de la fenêtre principale.
enregistrerWebviews()

export function enregistrerWebviews() {
  app.on('web-contents-created', (_e, wc) => {
    if (wc.getType() !== 'webview') return
    wc.setWindowOpenHandler(({ url }) => {
      // Fenêtres de connexion (Google, Apple, Microsoft…) ouvertes par une IA, une app de musique ou de messages :
      // on les laisse s'ouvrir dans une petite fenêtre qui garde la même session, pour que la connexion soit retenue.
      const estAuth = /(accounts\.google|appleid\.apple|login\.microsoftonline|login\.live|auth|oauth|signin|login)/i.test(url)
      const panneau = wc.session !== session.fromPartition(PARTITION_NAV)
      const part = partitionDe(wc)
      // lien ouvert dans un nouvel onglet depuis une page autorisée (ex. devoir sur Omnivox)
      if (!urlAutorisee(url, part)) faireConfiance(url, wc.getURL(), part)
      if (estAuth && panneau && urlAutorisee(url, part)) {
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            width: 520,
            height: 700,
            autoHideMenuBar: true,
            title: 'Connexion',
            alwaysOnTop: true,
            webPreferences: { session: wc.session, preload: join(__dirname, '../preload/webview.js'), contextIsolation: true, sandbox: false }
          }
        }
      }
      if (part !== PARTITION_NAV && urlAutorisee(url, part)) {
        wc.loadURL(url) // un lien dans un panneau reste dans ce panneau
        return { action: 'deny' }
      }
      if (urlAutorisee(url)) versHote(wc, 'nouvel-onglet', { url })
      else versHote(wc, 'site-bloque', { url, domaine: hoteDe(url), raison: raisonBlocage(url), corrigeable: corrigeable(url), wcId: wc.id })
      return { action: 'deny' }
    })
    const verifier = (e: Electron.Event, url: string) => {
      if (!urlAutorisee(url, partitionDe(wc)) && !faireConfiance(url, wc.getURL(), partitionDe(wc))) {
        e.preventDefault()
        versHote(wc, 'site-bloque', { url, domaine: hoteDe(url), raison: raisonBlocage(url), corrigeable: corrigeable(url), wcId: wc.id })
      }
    }
    wc.on('will-navigate', verifier)
    wc.on('will-redirect', verifier)
    wc.on('dom-ready', () => analyserWebview(wc))
    // musique : journal de diagnostic (data/musique.log)
    setTimeout(() => !wc.isDestroyed() && partitionDe(wc) === PARTITION_MUSIQUE && suivreLecteur(wc), 0)
  })
  // Le webview ne peut pas charger n'importe quel script de préchargement
  app.on('web-contents-created', (_e, wc) => {
    wc.on('will-attach-webview', (_ev, prefs, params) => {
      delete (prefs as any).preloadURL
      prefs.nodeIntegration = false
      prefs.contextIsolation = true
      prefs.sandbox = false
      prefs.preload = join(__dirname, '../preload/webview.js')
      if (!PARTITIONS.includes(params.partition)) params.partition = PARTITION_NAV
      // musique : jamais ralentie en arrière-plan (sinon Spotify, Deezer… s'arrêtent quand tu passes dans un logiciel)
      if (params.partition === PARTITION_MUSIQUE) prefs.backgroundThrottling = false
    })
  })
}

/** Lit la page d'un site inconnu (titre, description, gros titres) et dit à l'onglet si c'est du travail. */
const analysesEnCours = new Set<string>()
async function analyserWebview(wc: WebContents) {
  const url = wc.getURL()
  const cle = wc.id + ' ' + hoteDe(url)
  // dom-ready peut arriver deux fois de suite : une seule analyse (sinon l'onglet reculerait deux fois)
  if (partitionDe(wc) !== PARTITION_NAV || analysesEnCours.has(cle) || !besoinAnalyse(url)) return
  analysesEnCours.add(cle)
  let infos: any
  try {
    infos = await wc.executeJavaScript(CODE_INFOS_PAGE)
  } catch {
    infos = { url, titre: wc.getTitle() }
  } finally {
    setTimeout(() => analysesEnCours.delete(cle), 3000)
  }
  const v = analyserPage({ ...infos, url })
  journalNavigation(`analyse ${hoteDe(url)} : ${v.usage} (${v.raison})`)
  versHote(wc, 'site-verdict', { url, domaine: hoteDe(url), wcId: wc.id, ...v })
}

// ---------------- YouTube ----------------
/** Vidéo de divertissement : YouTube est bloqué (30 min par défaut), partout (WorkOS et navigateur supervisé). */
export function penaliserYoutube(url: string) {
  const r = lireConfig<any>('youtube')
  const n = penalitesAujourdhui()
  const duree = dureePenalite(n, r.penaliteMinutes ?? 30, r.penaliteRecidiveMinutes ?? 30)
  const jusqua = Date.now() + duree
  kvEcrire('youtubeBloqueJusqua', jusqua)
  majEtat({ youtubeBloqueJusqua: jusqua })
  evenement(jourLocal(), 'youtube-penalite', { url, minutes: duree / 60000 })
  journalNavigation(`YouTube bloqué ${duree / 60000} min (divertissement : ${url.slice(0, 120)})`)
  // Ferme YouTube dans tous les webviews
  for (const wc of webContents.getAllWebContents()) if (wc.getType() === 'webview' && estYoutube(wc.getURL())) versHote(wc, 'youtube-ferme', { jusqua })
  try {
    new Notification({ title: `YouTube bloqué ${duree / 60000} min`, body: 'Tu regardais du divertissement. Retourne créer !', silent: true }).show()
  } catch {
    /* ignore */
  }
  return { jusqua, minutes: duree / 60000 }
}

const avertissements = new Map<string, number>()

function penalitesAujourdhui(): number {
  return (bd().prepare("SELECT COUNT(*) n FROM evenements WHERE jour = ? AND type = 'youtube-penalite'").get(jourLocal()) as { n: number }).n
}

export function enregistrerIpcNavigateur() {
  gerer('navigateur:autorise', (url: string) => urlAutorisee(url))
  gerer('navigateur:partitions', () => ({ nav: PARTITION_NAV, ia: PARTITION_IA, musique: PARTITION_MUSIQUE, messages: PARTITION_MESSAGES }))
  gerer('navigateur:ouvrir-fichier', (chemin: string) => shell.openPath(chemin))
  gerer('sites:liste', () => ({ autorises: lireConfig<any>('sites').autorises ?? [], tous: domainesAutorises() }))
  gerer('sites:modifier', (liste: string[], jeton: string) => {
    exigerJeton(jeton)
    const s = lireConfig<any>('sites')
    const propre = [...new Set(liste.map(normaliserDomaine).filter((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)))]
    ecrireConfig('sites', { ...s, autorises: propre })
    return propre
  })
  gerer('sites:temporaire', (domaine: string, jeton: string) => {
    exigerJeton(jeton)
    const d = normaliserDomaine(domaine)
    if (/(^|\.)youtube\.com$/.test(d)) throw new Error('YouTube a sa propre règle : utilise l’onglet Tutos.')
    const minutes = lireConfig<any>('sites').accesTemporaireMinutes ?? 10
    majEtat({ sitesTemporaires: { ...etatPartage().sitesTemporaires, [d]: Date.now() + minutes * 60_000 } })
    evenement(jourLocal(), 'acces-temporaire', { domaine: d, minutes })
    return minutes
  })

  gerer('youtube:verdict', (v: VideoYoutube) => {
    const regles = lireConfig<any>('youtube')
    const verdict = classerVideo(v, regles)
    return { verdict, avertissement: regles.avertissementSecondes ?? 10 }
  })
  gerer('youtube:penaliser', (url: string) => penaliserYoutube(url))
  gerer('youtube:lever', (jeton: string) => {
    if (!lireConfig<any>('youtube').motDePasseLevePenalite) throw new Error('Le mot de passe ne lève pas cette pénalité (réglage motDePasseLevePenalite).')
    exigerJeton(jeton)
    kvEcrire('youtubeBloqueJusqua', 0)
    majEtat({ youtubeBloqueJusqua: 0 })
  })
  gerer('youtube:tuto', (d: { url: string; titre: string; secondes: number }) => {
    const jour = jourLocal()
    const projet = etatPartage().projetActifId
    const ex = bd().prepare('SELECT id FROM tutos WHERE jour = ? AND url = ?').get(jour, d.url) as { id: number } | undefined
    if (ex) bd().prepare('UPDATE tutos SET secondes = secondes + ?, titre = ? WHERE id = ?').run(d.secondes, d.titre, ex.id)
    else bd().prepare('INSERT INTO tutos (ts, jour, url, titre, projet_id, secondes) VALUES (?, ?, ?, ?, ?, ?)').run(Date.now(), jour, d.url, d.titre, projet, d.secondes)
  })
  gerer('youtube:historique', () => bd().prepare('SELECT url, titre, MAX(ts) ts, SUM(secondes) secondes FROM tutos GROUP BY url ORDER BY ts DESC LIMIT 30').all())
  gerer('youtube:avertir', (url: string) => {
    avertissements.set(url, (avertissements.get(url) ?? 0) + 1)
    evenement(jourLocal(), 'youtube-avertissement', { url })
  })

  // ---------------- Assistant IA ----------------
  gerer('ia:liste', () => lireConfig<any>('ia').assistants ?? [])
  gerer('ia:capturer', async () => {
    // Cache le panneau, capture l'écran, met l'image dans le presse-papiers.
    const flottant = fenetreIA && !fenetreIA.isDestroyed() && fenetreIA.isVisible() ? fenetreIA : null
    if (flottant) flottant.setOpacity(0)
    await new Promise((r) => setTimeout(r, 280))
    const point = screen.getCursorScreenPoint()
    const ecran = screen.getDisplayNearestPoint(point)
    const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(ecran.size.width * ecran.scaleFactor), height: Math.round(ecran.size.height * ecran.scaleFactor) } })
    const src = sources.find((s) => s.display_id === String(ecran.id)) ?? sources[0]
    if (flottant) flottant.setOpacity(1)
    if (!src) throw new Error('Capture impossible')
    await clipboard.write([new ClipboardItem({ 'image/png': new Blob([new Uint8Array(src.thumbnail.toPNG())], { type: 'image/png' }) })])
    return src.thumbnail.resize({ width: 480 }).toDataURL()
  })
  gerer('ia:coller', (wcId: number) => {
    const wc = webContents.fromId(wcId)
    wc?.focus()
    wc?.paste()
  })
}

// ---------- Vidéo flottante ----------
// Tu regardes un tuto puis tu passes dans ton logiciel : la vidéo sort en petite fenêtre flottante, au-dessus
// de tes applis (image dans l'image), au lieu de jouer en fond sans que tu la voies. Elle revient à ta place
// quand tu reviens dans WorkOS. Musique et messages ne sont pas concernés.
const CODE_SORTIR = `(async () => {
  const v = [...document.querySelectorAll('video')].find((v) => !v.paused && !v.ended && v.readyState > 2 && v.videoWidth > 0)
  if (!v || document.pictureInPictureElement) return false
  await v.requestPictureInPicture()
  return true
})()`
const CODE_RENTRER = `(document.pictureInPictureElement ? document.exitPictureInPicture().then(() => true) : false)`

export function videoFlottante(sortir: boolean) {
  if (sortir && reglages().videoFlottante === false) return
  for (const wc of webContents.getAllWebContents()) {
    if (wc.isDestroyed() || wc.getType() !== 'webview') continue
    const p = partitionDe(wc)
    if (p === PARTITION_MUSIQUE || p === PARTITION_MESSAGES) continue
    // true = geste de l'utilisateur : nécessaire pour l'image dans l'image
    wc.executeJavaScript(sortir ? CODE_SORTIR : CODE_RENTRER, true).catch(() => {})
  }
}

modules.push({
  nom: 'navigateur',
  demarrer() {
    app.userAgentFallback = nettoyerUserAgent(app.userAgentFallback)
    for (const p of PARTITIONS) configurerSession(p)
    const w = fenetrePrincipale
    w?.on('blur', () => setTimeout(() => !w.isDestroyed() && !w.isFocused() && videoFlottante(true), 150))
    w?.on('minimize', () => videoFlottante(true))
    w?.on('focus', () => videoFlottante(false))
    enregistrerIpcNavigateur()
    enregistrerIpcAnalyse()
  },
  seconde() {
    const t = etatPartage().youtubeBloqueJusqua
    if (t && Date.now() > t) {
      kvEcrire('youtubeBloqueJusqua', 0)
      majEtat({ youtubeBloqueJusqua: 0 })
      try {
        new Notification({ title: 'YouTube est de nouveau disponible', body: 'Pour des tutos seulement 😉', silent: true }).show()
      } catch {
        /* ignore */
      }
    }
    // nettoie les accès temporaires expirés
    const tmp = etatPartage().sitesTemporaires
    if (Object.values(tmp).some((x) => x < Date.now())) majEtat({ sitesTemporaires: Object.fromEntries(Object.entries(tmp).filter(([, x]) => x > Date.now())) })
  }
})

export { jetonValide, kvLire, diffuser }
