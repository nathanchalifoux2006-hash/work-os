// Navigateur de ton choix (Chrome, Edge, Brave) supervisé par WorkOS.
// - Il s'ouvre avec un profil « WorkOS » à part : tes mots de passe y sont enregistrés, et tu peux t'y connecter
//   à ton compte Google pour retrouver ceux que tu as déjà (synchronisation Chrome).
// - Les sites inconnus sont analysés (travail ou divertissement), et chaque vidéo YouTube est classée tuto ou
//   divertissement comme dans le navigateur intégré.
// - WorkOS surveille les onglets (protocole de débogage local de Chromium, seulement sur 127.0.0.1) : une page
//   non autorisée est remplacée par une page « Site bloqué ». Mêmes règles que le navigateur intégré : liste des
//   sites, liens de confiance depuis un site autorisé, distractions toujours bloquées.
// Réglage : « navigateurExterne » = 'chrome' | 'edge' | 'brave' (Réglages → Navigateur). Vide = navigateur intégré.

import { CODE_SANS_APERCU, CODE_RESTER_ACTIF } from '../shared/sansApercu'
import { codeAlerteVideo } from '../shared/alerteVideo'
import { spawn } from 'child_process'
import { existsSync, mkdirSync } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import { gerer } from './ipc'
import { modules } from './modules'
import { reglages } from './reglages'
import { urlAutorisee, faireConfiance, besoinAnalyse, raisonBlocage, penaliserYoutube, PARTITION_NAV } from './navigateur'
import { etatPartage } from './etat'
import { analyserPage } from './analyseSites'
import { lireConfig } from './config'
import { hoteDe } from './logique/domaines'
import { CODE_INFOS_PAGE } from './logique/sites'
import { classerVideo, estUrlVideo, estYoutube, idShort, lireVideoHtml } from './logique/youtube'

const PORT = 9333
const NAVIGATEURS: Record<string, { nom: string; chemins: string[] }> = {
  chrome: { nom: 'Google Chrome', chemins: ['%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe', '%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe', '%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe'] },
  edge: { nom: 'Microsoft Edge', chemins: ['%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe', '%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe'] },
  brave: { nom: 'Brave', chemins: ['%ProgramFiles%\\BraveSoftware\\Brave-Browser\\Application\\brave.exe', '%LOCALAPPDATA%\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'] }
}

const env = (p: string) => p.replace(/%([^%]+)%/g, (_, k) => process.env[k] ?? '')

export function navigateursInstalles() {
  return Object.entries(NAVIGATEURS)
    .map(([id, n]) => ({ id, nom: n.nom, chemin: n.chemins.map(env).find((c) => existsSync(c)) }))
    .filter((n) => n.chemin) as { id: string; nom: string; chemin: string }[]
}

function choisi() {
  const id = reglages().navigateurExterne
  return id ? navigateursInstalles().find((n) => n.id === id) : undefined
}

/** Dossier des profils « WorkOS » : un navigateur lancé avec l'un d'eux est supervisé. */
export const dossierProfilsNavigateur = () => join(app.getPath('userData'), 'navigateur-externe')

/** Ouvre une adresse dans le navigateur choisi (nouvel onglet si déjà ouvert : même profil). */
export function ouvrirDansNavigateurExterne(url: string) {
  const n = choisi()
  if (!n) throw new Error('Aucun navigateur choisi.')
  const profil = join(dossierProfilsNavigateur(), n.id)
  mkdirSync(profil, { recursive: true })
  spawn(n.chemin, [`--remote-debugging-port=${PORT}`, '--remote-allow-origins=http://127.0.0.1', `--user-data-dir=${profil}`, '--no-first-run', '--no-default-browser-check', url || 'about:blank'], {
    detached: true,
    stdio: 'ignore'
  }).unref()
  surveiller()
}

/**
 * Processus principal du navigateur supervisé (profil « WorkOS »), s'il est ouvert. Sert à ne jamais confondre
 * ses fenêtres avec celles d'un Chrome ordinaire (ton profil habituel, sans les restrictions).
 */
export async function pidNavigateurSupervise(): Promise<number | undefined> {
  try {
    const v = await (await fetch(`http://127.0.0.1:${PORT}/json/version`, { signal: AbortSignal.timeout(1500) })).json()
    if (!v?.webSocketDebuggerUrl) return undefined
    return await new Promise<number | undefined>((ok) => {
      const s = new WebSocket(v.webSocketDebuggerUrl)
      const fin = setTimeout(() => (s.close(), ok(undefined)), 3000)
      s.onopen = () => s.send(JSON.stringify({ id: 1, method: 'SystemInfo.getProcessInfo' }))
      s.onmessage = (m) => {
        const r = JSON.parse(String(m.data))
        if (r.id !== 1) return
        clearTimeout(fin)
        s.close()
        ok(r.result?.processInfo?.find((p: any) => p.type === 'browser')?.id)
      }
      s.onerror = () => (clearTimeout(fin), ok(undefined))
    })
  } catch {
    return undefined // pas ouvert
  }
}

// ---------- Surveillance des onglets ----------
const precedente = new Map<string, string>() // onglet → dernière adresse autorisée
let minuterie: NodeJS.Timeout | null = null

function pageBloquee(url: string, raison?: string) {
  const d = hoteDe(url) ?? url
  const echap = (t: string) => t.replace(/[<>&"]/g, '')
  const detail = raison
    ? `<p style="margin:0 0 6px;opacity:.85"><b>${echap(d)}</b> : c’est du divertissement.</p><p style="margin:0 0 6px;opacity:.6">${echap(raison)}</p><p style="margin:0;opacity:.6">Tu n’es pas d’accord ? WorkOS → Réglages → Sites analysés.</p>`
    : ''
  const html = `<!doctype html><meta charset="utf-8"><title>Site bloqué</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#11141c;color:#eef1f7;font:16px system-ui,sans-serif"><div style="text-align:center;max-width:460px;padding:32px;border-radius:28px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)"><div style="font-size:40px">🔒</div><h1 style="font-size:26px;margin:12px 0 8px">Site bloqué par WorkOS</h1>${detail || `<p style="margin:0 0 6px;opacity:.85"><b>${echap(d)}</b> n’est pas dans ta liste.</p><p style="margin:0;opacity:.6">Reviens à ta création ! Pour l’autoriser : WorkOS → Réglages → Sites autorisés.</p>`}</div>`
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html)
}

async function naviguer(ws: string, url: string) {
  await new Promise<void>((ok) => {
    try {
      const s = new WebSocket(ws)
      const fin = setTimeout(() => (s.close(), ok()), 3000)
      s.onopen = () => s.send(JSON.stringify({ id: 1, method: 'Page.navigate', params: { url } }))
      s.onmessage = () => (clearTimeout(fin), s.close(), ok())
      s.onerror = () => (clearTimeout(fin), ok())
    } catch {
      ok()
    }
  })
}

/** Exécute du code dans un onglet (protocole de débogage local) et renvoie le résultat. */
async function evaluer<T = any>(ws: string, expression: string): Promise<T | undefined> {
  return new Promise((ok) => {
    try {
      const s = new WebSocket(ws)
      const fin = setTimeout(() => (s.close(), ok(undefined)), 6000)
      s.onopen = () => s.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }))
      s.onmessage = (m) => {
        const r = JSON.parse(String(m.data))
        if (r.id !== 1) return
        clearTimeout(fin)
        s.close()
        ok(r.result?.result?.value)
      }
      s.onerror = () => (clearTimeout(fin), ok(undefined))
    } catch {
      ok(undefined)
    }
  })
}

const videos = new Map<string, string>() // id de vidéo → verdict
const sansApercu = new Map<string, string>() // onglet → adresse où le script « pas d'aperçu au survol » a été posé
let occupe = false

/** Vidéo YouTube : on relit sa page (titre, catégorie, description) et on bloque le divertissement. */
const titresVideos = new Map<string, string>() // id de vidéo → titre
const alertes = new Map<string, { video: string; fin: number }>() // onglet → alerte en cours

/**
 * Vidéo YouTube : on relit sa page (titre, catégorie, description). Divertissement : alerte dans la page
 * (pause, écran qui pulse en rouge, son, compte à rebours). Si tu es encore sur la vidéo à la fin : YouTube bloqué 30 min.
 */
async function verifierVideo(o: { id: string; url: string; webSocketDebuggerUrl?: string }) {
  const id = new URL(o.url).searchParams.get('v') ?? ''
  if (!o.webSocketDebuggerUrl) return
  if (!videos.has(id)) {
    const html = await evaluer<string>(o.webSocketDebuggerUrl, `fetch(${JSON.stringify(o.url)}, { credentials: 'include' }).then((r) => r.text())`)
    if (!html) return
    const v = lireVideoHtml(html, o.url)
    videos.set(id, classerVideo(v, lireConfig<any>('youtube')))
    titresVideos.set(id, v.titre)
  }
  if (videos.get(id) !== 'divertissement') return void alertes.delete(o.id)
  const a = alertes.get(o.id)
  if (!a || a.video !== id) {
    const secondes = lireConfig<any>('youtube').avertissementSecondes ?? 15
    alertes.set(o.id, { video: id, fin: Date.now() + secondes * 1000 })
    await evaluer(o.webSocketDebuggerUrl, codeAlerteVideo(secondes, titresVideos.get(id) ?? ''))
    return
  }
  if (Date.now() < a.fin) {
    // la page a été rechargée : l'alerte revient (le compte à rebours, lui, continue)
    await evaluer(o.webSocketDebuggerUrl, codeAlerteVideo(Math.ceil((a.fin - Date.now()) / 1000), titresVideos.get(id) ?? ''))
    return
  }
  alertes.delete(o.id)
  const r = penaliserYoutube(o.url)
  await naviguer(o.webSocketDebuggerUrl, pageBloquee(o.url, `Vidéo de divertissement : « ${titresVideos.get(id) ?? ''} ». Tu es resté : YouTube est bloqué ${r.minutes} min.`))
}

/** Site inconnu : on lit la page une fois chargée et on bloque si c'est du divertissement. */
async function verifierSite(o: { url: string; webSocketDebuggerUrl?: string }) {
  if (!o.webSocketDebuggerUrl) return
  const infos = await evaluer<any>(o.webSocketDebuggerUrl, CODE_INFOS_PAGE)
  if (!infos || !infos.pret || !besoinAnalyse(o.url)) return
  const v = analyserPage({ ...infos, url: o.url })
  if (v.usage === 'divertissement') await naviguer(o.webSocketDebuggerUrl, pageBloquee(o.url, v.raison))
}

async function verifierOnglets() {
  if (occupe) return
  occupe = true
  try {
    await verifierOngletsUneFois()
  } finally {
    occupe = false
  }
}

async function verifierOngletsUneFois() {
  let onglets: { id: string; type: string; url: string; webSocketDebuggerUrl?: string }[]
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/list`, { signal: AbortSignal.timeout(1500) })
    onglets = await r.json()
  } catch {
    // navigateur fermé : on arrête de surveiller
    if (minuterie) clearInterval(minuterie)
    minuterie = null
    precedente.clear()
    return
  }
  for (const o of onglets) {
    if (o.type !== 'page' || !/^https?:/i.test(o.url)) continue
    // Short : ouvert comme une vidéo normale, pour être vérifié (tuto ou divertissement)
    const short = idShort(o.url)
    if (short && o.webSocketDebuggerUrl && urlAutorisee(o.url, PARTITION_NAV)) {
      await naviguer(o.webSocketDebuggerUrl, `https://www.youtube.com/watch?v=${short}`)
      continue
    }
    if (urlAutorisee(o.url, PARTITION_NAV) || faireConfiance(o.url, precedente.get(o.id), PARTITION_NAV)) {
      precedente.set(o.id, o.url)
      // pas de vidéo lancée par le survol de la souris (posé une fois par page ; sans effet s'il y est déjà)
      if (o.webSocketDebuggerUrl && sansApercu.get(o.id) !== o.url) {
        sansApercu.set(o.id, o.url)
        await evaluer(o.webSocketDebuggerUrl, CODE_SANS_APERCU)
        await evaluer(o.webSocketDebuggerUrl, CODE_RESTER_ACTIF)
      }
      if (estUrlVideo(o.url)) await verifierVideo(o)
      else if (besoinAnalyse(o.url)) await verifierSite(o)
      continue
    }
    const reste = Math.ceil((etatPartage().youtubeBloqueJusqua - Date.now()) / 60000)
    const raison = estYoutube(o.url) && reste > 0 ? `YouTube est bloqué encore ${reste} min : tu regardais du divertissement.` : raisonBlocage(o.url)
    if (o.webSocketDebuggerUrl) await naviguer(o.webSocketDebuggerUrl, pageBloquee(o.url, raison))
  }
}

function surveiller() {
  if (minuterie) return
  minuterie = setInterval(() => verifierOnglets().catch(() => {}), 1000)
}

modules.push({
  nom: 'navigateurExterne',
  demarrer() {
    gerer('navexterne:liste', () => navigateursInstalles().map(({ id, nom }) => ({ id, nom })))
    gerer('navexterne:ouvrir', (url: string) => ouvrirDansNavigateurExterne(url))
    // déjà ouvert d'une session précédente : on reprend la surveillance
    if (reglages().navigateurExterne) surveiller()
  },
  arreter() {
    if (minuterie) clearInterval(minuterie)
  },
  arrierePlan(actif) {
    if (actif) {
      if (minuterie) clearInterval(minuterie)
      minuterie = null
    } else if (reglages().navigateurExterne) surveiller()
  }
})
