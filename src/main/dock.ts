// Barre WorkOS (remplace la barre des tâches de Windows) :
// - la vraie barre des tâches est cachée pendant que WorkOS tourne, et remise comme avant à la fermeture ;
// - la barre WorkOS n'affiche que les logiciels ouverts EN CE MOMENT (pas les plus utilisés) ;
// - elle n'existe pas quand rien n'est ouvert ;
// - elle reste cachée sous le bord de l'écran et ne glisse vers le haut que quand la souris touche le bas de l'écran.

import { BrowserWindow, screen, app, nativeTheme } from 'electron'
import { lireConfig } from './config'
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
import { montrerAccueil, fenetrePrincipale, creerFenetreIA, fenetreIA } from './fenetres'
import { etatPartage, diffuser } from './etat'
import type { FenetreOuverte } from '../shared/types'

let dock: BrowserWindow | null = null
let visible = false
let derniereProximite = 0
let ouverts: FenetreOuverte[] = []
let barreCachee = false
let tic = 0
let animation: NodeJS.Timeout | null = null
let testForce = false
let derniereSignature = ''
const HAUTEUR = 64
const MARGE = 10

function charger(w: BrowserWindow) {
  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) w.loadURL(`${url}#/dock`)
  else w.loadFile(join(__dirname, '../renderer/index.html'), { hash: '/dock' })
}

let avecObjectif = false
let nbConversations = 0
function largeurDock() {
  // logo + objectif + séparateurs + apps + minuteur et musique
  // + boutons IA, Messages, Réglages et conversations épinglées
  const conversations = Math.min(4, (reglages().conversations ?? []).length)
  return Math.min(1600, 520 + 150 + conversations * 42 + (avecObjectif ? 210 : 0) + Math.max(1, ouverts.length) * 54)
}

function positions() {
  const zone = screen.getPrimaryDisplay().bounds
  const l = largeurDock()
  const x = Math.round(zone.x + (zone.width - l) / 2)
  return { l, x, yVisible: zone.y + zone.height - HAUTEUR - MARGE, yCache: zone.y + zone.height + 4 }
}

/**
 * La barre est une vraie fenêtre en verre acrylique de Windows 11 : elle floute ce qui est derrière
 * (ton logiciel), ce qu'aucun effet CSS ne peut faire dans une fenêtre séparée.
 */
function creerDock() {
  if (dock && !dock.isDestroyed()) return dock
  if (process.env.WORKOS_SANS_DOCK && !app.isPackaged) return null as unknown as BrowserWindow
  const p = positions()
  dock = new BrowserWindow({
    width: p.l,
    height: HAUTEUR,
    x: p.x,
    y: p.yCache,
    frame: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: false, // cliquer dans la barre ne vole pas le focus au logiciel
    show: false,
    backgroundMaterial: 'acrylic',
    backgroundColor: '#00000000',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, sandbox: false }
  })
  dock.setAlwaysOnTop(true, 'screen-saver')
  charger(dock)
  dock.webContents.on('did-finish-load', () => (derniereSignature = ''))
  dock.on('closed', () => (dock = null))
  return dock
}

/** Glisse la fenêtre vers le haut (visible) ou sous le bord de l'écran (cachée). */
function glisser(versVisible: boolean) {
  if (!dock) return
  if (animation) clearInterval(animation)
  const p = positions()
  const depart = dock.getBounds().y
  const arrivee = versVisible ? p.yVisible : p.yCache
  const debut = Date.now()
  const duree = versVisible ? 200 : 160
  animation = setInterval(() => {
    if (!dock || dock.isDestroyed()) return clearInterval(animation!)
    const t = Math.min(1, (Date.now() - debut) / duree)
    const e = 1 - Math.pow(1 - t, 3)
    dock.setBounds({ x: p.x, y: Math.round(depart + (arrivee - depart) * e), width: p.l, height: HAUTEUR })
    if (t >= 1) {
      clearInterval(animation!)
      animation = null
    }
  }, 12)
}

function placer() {
  if (!dock) return
  const p = positions()
  dock.setBounds({ x: p.x, y: visible ? p.yVisible : p.yCache, width: p.l, height: HAUTEUR })
}

function definirVisible(v: boolean) {
  if (!dock || visible === v) return
  visible = v
  dock.webContents.send('dock-visible', v)
  glisser(v)
}

/** Toutes les 100 ms : la souris touche-t-elle le bas de l'écran ? (pas quand WorkOS est devant : il a déjà tout) */
function suivreSouris() {
  if (!dock || testForce) return
  const p = screen.getCursorScreenPoint()
  const principal = screen.getPrimaryDisplay().bounds
  const d = screen.getDisplayNearestPoint(p).bounds
  if (d.x !== principal.x || d.y !== principal.y) return definirVisible(false)
  if (fenetrePrincipale?.isFocused()) return definirVisible(false)
  const bas = principal.y + principal.height
  const pos = positions()
  const dansLaBarre = visible && p.y >= bas - HAUTEUR - MARGE - 6 && p.x >= pos.x - 20 && p.x <= pos.x + pos.l + 20
  if (p.y >= bas - 2 || dansLaBarre) {
    derniereProximite = Date.now()
    definirVisible(true)
  } else if (visible && Date.now() - derniereProximite > 600) definirVisible(false)
}

async function majOuverts() {
  const liste = await fenetresOuvertes().catch(() => [] as FenetreOuverte[])
  const avant = JSON.stringify(ouverts.map((o) => o.hwnd))
  ouverts = liste
  // la barre existe dès que WorkOS tourne (minuteur, musique, retour à l'accueil) ; elle reste cachée sous l'écran
  const d = creerDock()
  if (JSON.stringify(ouverts.map((o) => o.hwnd)) !== avant) placer()
  if (d && !d.isVisible()) d.showInactive()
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
  // n'envoie que si quelque chose a changé (évite de redessiner l'interface chaque seconde)
  const signature = JSON.stringify(donnees.map((d) => [d.hwnd, d.titre, d.actif]))
  if (signature === derniereSignature) return
  derniereSignature = signature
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
    // Assistant IA en fenêtre flottante, au-dessus de tes logiciels (ex. pour régler un problème dans Photoshop)
    gerer('dock:ia', () => {
      if (fenetreIA && !fenetreIA.isDestroyed() && fenetreIA.isVisible()) return fenetreIA.hide()
      creerFenetreIA()
      diffuser('ia-detache', true)
    })
    gerer('dock:messages', () => (montrerAccueil(), diffuser('ouvrir-panneau', 'messages')))
    gerer('dock:conversation', (cv: any) => (montrerAccueil(), diffuser('ouvrir-conversation', cv)))
    gerer('dock:reglages', () => (montrerAccueil(), diffuser('ouvrir-centre')))
    gerer('barre:restaurer', () => restaurerBarreWindows())
    if (process.env.WORKOS_CAPTURE) gerer('dock:test-visible', (v: boolean) => (testForce = v, definirVisible(v)))
    // En mode kiosque il n'y a pas de barre Windows (le bureau est remplacé) ; dans les tests automatiques on n'y touche pas.
    // Verre acrylique clair pour les thèmes clairs, foncé pour les thèmes sombres
    const majTheme = () => {
      const pal = lireConfig<any>('theme').palettes?.[reglages().palette ?? 'verre']
      nativeTheme.themeSource = pal?.sombre ? 'dark' : 'light'
    }
    majTheme()
    setInterval(majTheme, 5000)
    // L'objectif de la session s'affiche dans la barre (il était dans l'ancienne barre du haut) : on l'élargit quand il change
    setInterval(() => {
      const a = !!etatPartage().session?.objectif?.texte
      const n = (reglages().conversations ?? []).length
      if (a !== avecObjectif || n !== nbConversations) {
        avecObjectif = a
        nbConversations = n
        placer()
      }
    }, 1000)
    const cacher = !kiosque && !process.env.WORKOS_CAPTURE && reglages().cacherBarreWindows !== false
    if (cacher) cacherBarreWindows()
    // Filets de sécurité : la barre revient même si WorkOS s'arrête brutalement.
    app.on('will-quit', restaurerBarreWindows)
    process.on('exit', restaurerBarreWindows)
    process.on('uncaughtException', (e) => {
      console.error(e)
      restaurerBarreWindows()
    })
    setInterval(suivreSouris, 100)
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
