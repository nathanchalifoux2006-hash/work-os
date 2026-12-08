// Barre WorkOS (remplace la barre des tâches de Windows) :
// - la vraie barre des tâches est cachée pendant que WorkOS tourne, et remise comme avant à la fermeture ;
// - la barre WorkOS n'affiche que les logiciels ouverts EN CE MOMENT (pas les plus utilisés) ;
// - elle n'existe pas quand rien n'est ouvert ;
// - elle reste cachée sous le bord de l'écran et ne glisse vers le haut que quand la souris touche le bas de l'écran.

import { BrowserWindow, screen, app } from 'electron'
import { join } from 'path'
import { gerer } from './ipc'
import { modules } from './modules'
import { kvLire, kvEcrire } from './db'
import { reglages } from './reglages'
import { etatBarre, definirEtatBarre, cacherBarre, montrerBarre, restaurerBarreSynchrone, fermerFenetre } from './helper'
import { fenetresOuvertes } from './lanceur'
import { allerA } from './premierPlan'
import { fenetreCourante } from './surveillance'
import { resultatScan } from './detection'
import { montrerAccueil, fenetrePrincipale } from './fenetres'
import type { FenetreOuverte } from '../shared/types'

let dock: BrowserWindow | null = null
let visible = false
let derniereProximite = 0
let ouverts: FenetreOuverte[] = []
let barreCachee = false
let tic = 0
const HAUTEUR = 96

function charger(w: BrowserWindow) {
  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) w.loadURL(`${url}#/dock`)
  else w.loadFile(join(__dirname, '../renderer/index.html'), { hash: '/dock' })
}

function largeurDock() {
  return Math.min(1200, 120 + ouverts.length * 68)
}

function creerDock() {
  if (dock && !dock.isDestroyed()) return dock
  const zone = screen.getPrimaryDisplay().bounds
  const l = largeurDock()
  dock = new BrowserWindow({
    width: l,
    height: HAUTEUR,
    x: Math.round(zone.x + (zone.width - l) / 2),
    y: zone.y + zone.height - HAUTEUR,
    frame: false,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: false, // cliquer dans la barre ne vole pas le focus au logiciel
    show: false,
    hasShadow: false,
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, sandbox: false }
  })
  dock.setAlwaysOnTop(true, 'screen-saver')
  dock.setIgnoreMouseEvents(true) // cachée = la souris passe à travers
  charger(dock)
  dock.on('closed', () => (dock = null))
  return dock
}

function placer() {
  if (!dock) return
  const zone = screen.getPrimaryDisplay().bounds
  const l = largeurDock()
  dock.setBounds({ x: Math.round(zone.x + (zone.width - l) / 2), y: zone.y + zone.height - HAUTEUR, width: l, height: HAUTEUR })
}

function definirVisible(v: boolean) {
  if (!dock || visible === v) return
  visible = v
  dock.setIgnoreMouseEvents(!v)
  dock.webContents.send('dock-visible', v)
}

/** Toutes les 120 ms : la souris touche-t-elle le bas de l'écran ? */
function suivreSouris() {
  if (!dock || ouverts.length === 0) return
  const p = screen.getCursorScreenPoint()
  const d = screen.getDisplayNearestPoint(p).bounds
  const principal = screen.getPrimaryDisplay().bounds
  if (d.x !== principal.x || d.y !== principal.y) return definirVisible(false)
  const bas = principal.y + principal.height
  const b = dock.getBounds()
  const dansLaBarre = visible && p.y >= bas - HAUTEUR && p.x >= b.x - 20 && p.x <= b.x + b.width + 20
  if (p.y >= bas - 2 || dansLaBarre) {
    derniereProximite = Date.now()
    definirVisible(true)
  } else if (visible && Date.now() - derniereProximite > 700) definirVisible(false)
}

async function majOuverts() {
  const liste = await fenetresOuvertes().catch(() => [] as FenetreOuverte[])
  const avant = JSON.stringify(ouverts.map((o) => o.hwnd))
  ouverts = liste
  if (ouverts.length === 0) {
    definirVisible(false)
    dock?.hide()
  } else {
    const d = creerDock()
    if (JSON.stringify(ouverts.map((o) => o.hwnd)) !== avant) placer()
    if (!d.isVisible()) d.showInactive()
  }
  envoyer()
}

function envoyer() {
  const scan = resultatScan()
  const actif = fenetreCourante()?.hwnd
  const donnees = ouverts.map((o) => {
    const l = scan?.logiciels.find((x) => x.id === o.logicielId)
    const couleur = scan?.categories.find((c) => c.id === l?.categories[0])?.couleur ?? '#5B6478'
    return { ...o, nom: l?.nom ?? o.exe, icone: l?.icone ?? l?.logoCouleur, logo: l?.logoFichier, couleur, actif: o.hwnd === actif }
  })
  dock?.webContents.send('dock-apps', donnees)
  fenetrePrincipale?.webContents.send('ouverts', ouverts)
}

// ---------- Barre des tâches de Windows ----------
async function cacherBarreWindows() {
  if (barreCachee) return
  // Si WorkOS s'est mal fermé la dernière fois, l'état d'origine est déjà mémorisé.
  let origine = kvLire<number | null>('barreOrigine', null)
  if (origine === null) {
    origine = (await etatBarre()) ?? 0
    kvEcrire('barreOrigine', origine)
  }
  await definirEtatBarre(origine | 1) // masquage automatique : les logiciels prennent tout l'écran
  await cacherBarre()
  barreCachee = true
}

export function restaurerBarreWindows() {
  const origine = kvLire<number | null>('barreOrigine', null)
  if (origine === null && !barreCachee) return
  restaurerBarreSynchrone(origine ?? 0)
  kvEcrire('barreOrigine', null)
  barreCachee = false
}

modules.push({
  nom: 'dock',
  demarrer({ kiosque }) {
    gerer('dock:aller', (hwnd: number) => allerA(hwnd))
    gerer('dock:fermer', async (hwnd: number) => {
      await fermerFenetre(hwnd)
      setTimeout(majOuverts, 800)
    })
    gerer('dock:accueil', () => montrerAccueil())
    gerer('barre:restaurer', () => restaurerBarreWindows())
    // En mode kiosque il n'y a pas de barre Windows (le bureau est remplacé) ; dans les tests automatiques on n'y touche pas.
    const cacher = !kiosque && !process.env.WORKOS_CAPTURE && reglages().cacherBarreWindows !== false
    if (cacher) cacherBarreWindows()
    // Filets de sécurité : la barre revient même si WorkOS s'arrête brutalement.
    app.on('will-quit', restaurerBarreWindows)
    process.on('exit', restaurerBarreWindows)
    process.on('uncaughtException', (e) => {
      console.error(e)
      restaurerBarreWindows()
    })
    setInterval(suivreSouris, 120)
  },
  seconde() {
    tic++
    if (tic % 2 === 0) majOuverts()
    else envoyer()
    // L'Explorateur peut réafficher sa barre (touche Windows, changement d'écran) : on la recache.
    if (barreCachee && tic % 3 === 0) cacherBarre()
  },
  verrouEcran(v) {
    if (v) definirVisible(false)
  },
  arreter() {
    restaurerBarreWindows()
    dock?.destroy()
  }
})
