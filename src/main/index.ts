// Point d'entrée de WorkOS (processus principal Electron).

import { app, globalShortcut, protocol, net, powerMonitor, components } from 'electron'
import { join, normalize } from 'path'
import { pathToFileURL } from 'url'
import { existsSync } from 'fs'
import { ouvrirDb } from './db'
import { scanner } from './detection'
import { creerFenetrePrincipale, fenetrePrincipale, montrerAccueil } from './fenetres'
import { enregistrerIpcBase } from './ipc'
import { initialiserEtat, tickPomodoro, etatPartage, terminerSession } from './etat'
import { reglages } from './reglages'
import { arreterHelper } from './helper'
import { dossierSons } from './chemins'
import { modules } from './modules'
import { lancerCapture } from './capture'
import { enregistrerIpcProjets } from './projets'
import { enregistrerIpcInstallation } from './installation'
import './focus'
import './navigateur'
import './suivi'
import './stats'
import './kiosque'
import './dock'
import './github'
import './fichiers'
import './systeme'

// --- Modes ---
// MODE_DEV=1 : verrouillage toujours désactivé (développement).
// --kiosque : lancé par le compte « Création » (voir scripts/installer-kiosque.ps1).
export const MODE_DEV = process.env.MODE_DEV === '1' || !app.isPackaged
export const KIOSQUE = !MODE_DEV && (process.argv.includes('--kiosque') || process.env.WORKOS_KIOSQUE === '1')

// Profils séparés : la version de développement et les tests ne partagent jamais le profil de l'app installée.
if (!app.isPackaged) {
  if (process.env.WORKOS_CAPTURE && process.env.WORKOS_DATA) app.setPath('userData', join(process.env.WORKOS_DATA, 'profil'))
  else app.setPath('userData', join(app.getPath('appData'), 'WorkOS-dev'))
}

// Une seule instance de WorkOS à la fois.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => montrerAccueil())
}

protocol.registerSchemesAsPrivileged([{ scheme: 'workos-son', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }])

app.setAppUserModelId('WorkOS')

let quitterAutorise = false
export function quitterApp() {
  quitterAutorise = true
  try {
    if (etatPartage().session) terminerSession(null)
  } catch {
    /* base fermée */
  }
  app.quit()
}

app.whenReady().then(async () => {
  // Widevine (castLabs) : nécessaire pour Spotify, Apple Music, Deezer… intégrés. Téléchargé au 1er lancement.
  await Promise.race([
    (components as any)?.whenReady?.().then(() => console.log('[widevine]', JSON.stringify((components as any).status()))).catch((e: Error) => console.error('[widevine]', e.message)),
    new Promise((r) => setTimeout(r, 10_000))
  ])
  ouvrirDb()
  initialiserEtat({ verrouillage: KIOSQUE, modeDev: MODE_DEV })

  // Sons locaux (sons/ui et sons/ambiance) accessibles par workos-son://ambiance/pluie.mp3
  protocol.handle('workos-son', async (req) => {
    const u = new URL(req.url)
    const rel = decodeURIComponent(u.hostname + u.pathname)
    const f = normalize(join(dossierSons(), rel))
    if (!f.startsWith(normalize(dossierSons())) || !existsSync(f)) return new Response('', { status: 404 })
    const r = await net.fetch(pathToFileURL(f).toString())
    return new Response(r.body, { status: r.status, headers: { 'Content-Type': r.headers.get('Content-Type') ?? 'audio/mpeg', 'Access-Control-Allow-Origin': '*' } })
  })

  enregistrerIpcBase({ modeDev: MODE_DEV, verrouillage: KIOSQUE, quitter: quitterApp })
  enregistrerIpcProjets()
  enregistrerIpcInstallation()

  const w = creerFenetrePrincipale({ pleinEcran: !MODE_DEV || process.env.WORKOS_PLEIN_ECRAN === '1', kiosque: KIOSQUE })

  // En mode verrouillé, la fenêtre ne se ferme qu'avec le mot de passe (Alt+F4 bloqué).
  w.on('close', (e) => {
    if (KIOSQUE && !quitterAutorise) e.preventDefault()
  })

  if (process.env.WORKOS_CAPTURE) w.webContents.once('did-finish-load', () => lancerCapture(w))

  // Scan des logiciels en arrière-plan pendant l'animation de démarrage.
  scanner().then((r) => fenetrePrincipale?.webContents.send('scan', r))

  // Raccourci global pour revenir à l'accueil.
  const raccourci = reglages().raccourcis?.accueil ?? 'Ctrl+Shift+Space'
  if (!globalShortcut.register(raccourci.replace('Ctrl', 'CommandOrControl'), () => montrerAccueil())) console.warn('Raccourci déjà pris :', raccourci)

  for (const m of modules) await m.demarrer?.({ modeDev: MODE_DEV, kiosque: KIOSQUE })

  // Horloge commune : Pomodoro + modules (suivi du temps, rappels…)
  setInterval(() => {
    tickPomodoro()
    for (const m of modules) m.seconde?.()
  }, 1000)

  powerMonitor.on('lock-screen', () => modules.forEach((m) => m.verrouEcran?.(true)))
  powerMonitor.on('unlock-screen', () => modules.forEach((m) => m.verrouEcran?.(false)))
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  arreterHelper()
  for (const m of modules) m.arreter?.()
})

app.on('window-all-closed', () => {
  if (!KIOSQUE || quitterAutorise) app.quit()
})
