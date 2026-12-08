// Navigateur de ton choix (Chrome, Edge, Brave) supervisé par WorkOS.
// - Il s'ouvre avec un profil « WorkOS » à part : tes mots de passe y sont enregistrés, et tu peux t'y connecter
//   à ton compte Google pour retrouver ceux que tu as déjà (synchronisation Chrome).
// - WorkOS surveille les onglets (protocole de débogage local de Chromium, seulement sur 127.0.0.1) : une page
//   non autorisée est remplacée par une page « Site bloqué ». Mêmes règles que le navigateur intégré : liste des
//   sites, liens de confiance depuis un site autorisé, distractions toujours bloquées.
// Réglage : « navigateurExterne » = 'chrome' | 'edge' | 'brave' (Réglages → Navigateur). Vide = navigateur intégré.

import { spawn } from 'child_process'
import { existsSync, mkdirSync } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import { gerer } from './ipc'
import { modules } from './modules'
import { reglages } from './reglages'
import { urlAutorisee, faireConfiance, PARTITION_NAV } from './navigateur'
import { hoteDe } from './logique/domaines'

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

/** Ouvre une adresse dans le navigateur choisi (nouvel onglet si déjà ouvert : même profil). */
export function ouvrirDansNavigateurExterne(url: string) {
  const n = choisi()
  if (!n) throw new Error('Aucun navigateur choisi.')
  const profil = join(app.getPath('userData'), 'navigateur-externe', n.id)
  mkdirSync(profil, { recursive: true })
  spawn(n.chemin, [`--remote-debugging-port=${PORT}`, '--remote-allow-origins=http://127.0.0.1', `--user-data-dir=${profil}`, '--no-first-run', '--no-default-browser-check', url || 'about:blank'], {
    detached: true,
    stdio: 'ignore'
  }).unref()
  surveiller()
}

// ---------- Surveillance des onglets ----------
const precedente = new Map<string, string>() // onglet → dernière adresse autorisée
let minuterie: NodeJS.Timeout | null = null

function pageBloquee(url: string) {
  const d = hoteDe(url) ?? url
  const html = `<!doctype html><meta charset="utf-8"><title>Site bloqué</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#11141c;color:#eef1f7;font:16px system-ui,sans-serif"><div style="text-align:center;max-width:460px;padding:32px;border-radius:28px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)"><div style="font-size:40px">🔒</div><h1 style="font-size:26px;margin:12px 0 8px">Site bloqué par WorkOS</h1><p style="margin:0 0 6px;opacity:.85"><b>${d.replace(/[<>&"]/g, '')}</b> n’est pas dans ta liste.</p><p style="margin:0;opacity:.6">Reviens à ta création ! Pour l’autoriser : WorkOS → Réglages → Sites autorisés.</p></div>`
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

async function verifierOnglets() {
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
    if (urlAutorisee(o.url, PARTITION_NAV) || faireConfiance(o.url, precedente.get(o.id), PARTITION_NAV)) {
      precedente.set(o.id, o.url)
      continue
    }
    if (o.webSocketDebuggerUrl) await naviguer(o.webSocketDebuggerUrl, pageBloquee(o.url))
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
  }
})
