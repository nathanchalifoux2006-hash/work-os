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
import { fenetreActive, reduireFenetre, etatBarre, definirEtatBarre, cacherBarre, montrerBarre, restaurerBarreSynchrone, fermerFenetre, listerFenetres, poserAppBar, retirerAppBar, retirerAppBarSynchrone } from './helper'
import { exeVersLogiciel } from './detection'
import { allerA } from './premierPlan'
import { fenetreCourante } from './surveillance'
import { resultatScan } from './detection'
import { montrerAccueil, fenetrePrincipale, creerFenetreIA, fenetreIA } from './fenetres'
import { etatPartage, diffuser } from './etat'
import type { FenetreOuverte } from '../shared/types'
import { fenetreInternet, iconeInternet } from './fenetreInternet'
import { enArrierePlan } from './arrierePlanEtat'
import { boostersEnAttente } from './cartes'
import { suivreDock } from './boosterBarre'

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
let widgetsSignature = ''
/** Fenêtre de la barre (menus natifs posés dessus, applis épinglées). */
export const fenetreDock = () => (dock && !dock.isDestroyed() ? dock : null)

function largeurDock() {
  // logo + objectif + séparateurs + apps + minuteur et musique
  // + boutons IA, Messages, Réglages et conversations épinglées
  const conversations = Math.min(4, (reglages().conversations ?? []).length)
  // largeur des widgets choisis (doit correspondre à WidgetsBarre.tsx)
  const L: Record<string, number> = { pomodoro: 110, musique: 330, horloge: 96, serie: 100, ressources: 128, volume: 84 }
  const widgets = ((reglages().barreWidgets as string[] | undefined) ?? ['pomodoro', 'musique', 'horloge']).reduce((s, id) => s + (L[id] ?? 0) + 8, 0)
  const el = (reglages().barreElements ?? {}) as Record<string, boolean>
  const m = (id: string) => el[id] !== false
  const boutons = ['internet', 'ia', 'messages', 'reglages'].filter(m).length * 44
  // emplacement du booster de cartes (quand un booster attend)
  const booster = boostersEnAttente() > 0 ? 54 : 0
  return Math.min(1800, 110 + booster + (m('demarrer') ? 48 : 0) + boutons + widgets + (m('conversations') ? conversations * 42 : 0) + (avecObjectif && m('objectif') ? 210 : 0) + Math.max(1, new Set([...toutes.map((o) => (o.chemin || o.exe).toLowerCase()), ...((reglages().barreEpingles ?? []) as { cle: string }[]).map((e) => e.cle)]).size) * 54)
}

/** Barre « verrouillée » (réglage barreFixe) : toute la largeur, toujours visible, place réservée comme la barre de Windows. */
export function barreFixe() {
  return reglages().barreFixe === true
}

function positions() {
  const zone = screen.getPrimaryDisplay().bounds
  // verrouillée : toujours visible… sauf devant une vidéo ou un jeu en plein écran, où elle descend sous l'écran
  // (sinon elle cache les boutons du lecteur, comme « quitter le plein écran »)
  if (barreFixe()) return { l: zone.width, x: zone.x, yVisible: zone.y + zone.height - HAUTEUR, yCache: zone.y + zone.height + 4 }
  const l = largeurDock()
  const x = Math.round(zone.x + (zone.width - l) / 2)
  return { l, x, yVisible: zone.y + zone.height - HAUTEUR - MARGE, yCache: zone.y + zone.height + 4 }
}

/** Fenêtres affichées dans la barre (pour les aperçus au survol). */
export function fenetresDock() {
  return toutes
}

/** Où se trouve la barre (pour placer les menus flottants juste au-dessus). */
export function zoneDock() {
  const p = positions()
  return { x: p.x, l: p.l, yHaut: p.yVisible }
}

// Barre verrouillée : sa place est réservée (AppBar de Windows), les fenêtres agrandies s'arrêtent au-dessus.
let modeKiosque = false
let appbarHwnd = 0
function majAppBar() {
  if (!dock || dock.isDestroyed()) return
  const voulu = barreFixe() && !process.env.WORKOS_CAPTURE && !enArrierePlan()
  if (voulu && !appbarHwnd) {
    const b = dock.getNativeWindowHandle()
    appbarHwnd = b.length >= 8 ? Number(b.readBigUInt64LE(0)) : b.readUInt32LE(0)
    poserAppBar(appbarHwnd, Math.round(HAUTEUR * screen.getPrimaryDisplay().scaleFactor)).catch(() => {})
    placer()
    definirVisible(true)
    dock.webContents.send('dock-fixe', true)
  } else if (!voulu && appbarHwnd) {
    retirerAppBar(appbarHwnd).catch(() => {})
    appbarHwnd = 0
    placer()
    dock.webContents.send('dock-fixe', false)
  }
}

/** Un menu flottant est ouvert : la barre reste affichée. */
// raisons de garder la barre affichée (menu flottant ouvert, aperçu au survol…)
const gardes = new Set<string>()
export function garderDock(v: boolean, raison = 'menu') {
  v ? gardes.add(raison) : gardes.delete(raison)
  if (v) definirVisible(true)
}

/** Touche Windows : la barre apparaît (et le menu Démarrer de WorkOS s'ouvre). */
export function montrerDock() {
  derniereProximite = Date.now() + 1500
  definirVisible(true)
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
    if (versVisible) suivreDock({ x: p.x, y: Math.round(depart + (arrivee - depart) * e) }, t >= 1)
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
  suivreDock({ x: p.x, y: visible ? p.yVisible : p.yCache }, visible)
}

function definirVisible(v: boolean) {
  if (!dock || visible === v) return
  visible = v
  dock.webContents.send('dock-visible', v)
  if (!v) suivreDock(dock.getBounds(), false)
  glisser(v)
}

/** Toutes les 100 ms : la souris touche-t-elle le bas de l'écran ? (pas quand WorkOS est devant : il a déjà tout) */
function suivreSouris() {
  if (!dock || testForce || enArrierePlan()) return
  // Logiciel ou vidéo en plein écran (YouTube, jeu, présentation) : la barre s'efface, comme celle de Windows
  const f = fenetreCourante()
  if (f?.pleinEcran && !/^(workos|electron).exe$/i.test(f.exe ?? '') && !gardes.size) return definirVisible(false)
  if (gardes.size || barreFixe()) return definirVisible(true)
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

// Toutes les applis ouvertes sur l'ordinateur (pas seulement celles du catalogue de WorkOS) : pour un développeur,
// son propre programme en cours de test doit apparaître dans la barre. Seules les fenêtres internes de Windows sont ignorées.
const EXCLUS = /^(workos|electron|textinputhost|shellexperiencehost|searchhost|startmenuexperiencehost|lockapp|searchui|systemsettingsbroker|nvidia share|nvidia overlay|widgets|gamebar|windowsinternal\.composableshell\.experiences\.textinput\.inputapp)\.exe$/i
let toutes: (FenetreOuverte & { chemin?: string; nom?: string })[] = []
const icones = new Map<string, string | null>()

function nomDeFenetre(f: { exe: string; titre: string }) {
  if (/^applicationframehost\.exe$/i.test(f.exe)) return f.titre
  const parties = f.titre.split(/\s[-—–|]\s/)
  const fin = parties[parties.length - 1]?.trim()
  return parties.length > 1 && fin && fin.length <= 32 ? fin : f.exe.replace(/\.exe$/i, '').replace(/^./, (c) => c.toUpperCase())
}

async function majOuverts() {
  const brut = (await listerFenetres().catch(() => [])).filter((f) => f?.exe && !EXCLUS.test(f.exe) && f.titre?.trim())
  const liste: (FenetreOuverte & { chemin?: string; nom?: string })[] = brut
    .map((f) => ({ hwnd: f.hwnd, pid: f.pid, exe: f.exe, titre: f.titre, chemin: f.chemin, logicielId: exeVersLogiciel(f.exe, f.chemin, f.titre)?.id }))
  // L'app Internet de WorkOS est une appli à part : elle a sa place dans la barre comme tes logiciels
  const net = fenetreInternet()
  if (net && net.isVisible()) {
    const b = net.getNativeWindowHandle()
    if (!icones.has('workos:internet')) icones.set('workos:internet', iconeInternet().toDataURL())
    liste.push({ hwnd: b.length >= 8 ? Number(b.readBigUInt64LE(0)) : b.readUInt32LE(0), pid: process.pid, exe: 'internet', titre: net.getTitle(), chemin: 'workos:internet', nom: 'Internet', logicielId: undefined } as any)
  }
  const avant = JSON.stringify(toutes.map((o) => o.hwnd))
  toutes = liste
  ouverts = liste.filter((o) => o.logicielId)
  // icônes des applis inconnues de WorkOS : celle de leur .exe
  for (const o of liste)
    if (!o.logicielId && o.chemin && !icones.has(o.chemin)) {
      icones.set(o.chemin, null)
      app.getFileIcon(o.chemin, { size: 'large' }).then((i) => (icones.set(o.chemin!, i.toDataURL()), (derniereSignature = ''), envoyer())).catch(() => {})
    }
  // la barre existe dès que WorkOS tourne (minuteur, musique, retour à l'accueil) ; elle reste cachée sous l'écran
  const d = creerDock()
  if (JSON.stringify(toutes.map((o) => o.hwnd)) !== avant) placer()
  if (d && !d.isVisible()) d.showInactive()
  envoyer()
}

function envoyer() {
  const scan = resultatScan()
  const actif = fenetreCourante()?.hwnd
  const donnees = toutes.map((o) => {
    const l = scan?.logiciels.find((x) => x.id === o.logicielId)
    const couleur = scan?.categories.find((c) => c.id === l?.categories[0])?.couleur ?? '#5B6478'
    return { ...o, nom: l?.nom ?? o.nom ?? nomDeFenetre(o), icone: l?.icone ?? l?.logoCouleur ?? (o.chemin ? icones.get(o.chemin) ?? undefined : undefined), logo: l?.logoFichier, couleur, actif: o.hwnd === actif }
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
    modeKiosque = kiosque
    gerer('dock:aller', (hwnd: number) => allerA(hwnd))
    // clic sur l'icône de l'appli déjà au premier plan : elle se réduit (comme la barre des tâches de Windows)
    gerer('dock:basculer', async (hwnd: number) => {
      const devant = (await fenetreActive().catch(() => null))?.hwnd ?? fenetreCourante()?.hwnd
      if (devant === hwnd) {
        await reduireFenetre(hwnd)
        setTimeout(majOuverts, 300)
        return 'reduite'
      }
      await allerA(hwnd)
      return 'devant'
    })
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
    // Messages, conversations et réglages : fenêtres flottantes (voir flottants.ts)
    gerer('barre:restaurer', () => restaurerBarreWindows())
    if (process.env.WORKOS_CAPTURE) gerer('dock:test-visible', (v: boolean, garder?: boolean) => ((testForce = v || !!garder), definirVisible(v)))
    if (process.env.WORKOS_CAPTURE) gerer('dock:test-etat', () => ({ fg: fenetreCourante(), gardes: [...gardes], visible, testForce, arriere: enArrierePlan(), y: dock?.getBounds().y }))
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
      const w = JSON.stringify([reglages().barreWidgets ?? null, reglages().barreElements ?? null, boostersEnAttente() > 0, (reglages().barreEpingles ?? []).length])
      if (a !== avecObjectif || n !== nbConversations || w !== widgetsSignature) {
        avecObjectif = a
        nbConversations = n
        widgetsSignature = w
        placer()
      }
      majAppBar()
    }, 1000)
    app.on('will-quit', () => appbarHwnd && retirerAppBarSynchrone(appbarHwnd))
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
    if (enArrierePlan()) return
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
  },
  // WorkOS en arrière-plan : barre des tâches Windows remise, barre WorkOS cachée ; elle revient avec WorkOS
  arrierePlan(actif) {
    if (actif) {
      restaurerBarreWindows()
      majAppBar()
      dock?.hide()
      suivreDock({ x: 0, y: 0 }, false)
      return
    }
    if (!modeKiosque && !process.env.WORKOS_CAPTURE && reglages().cacherBarreWindows !== false) cacherBarreWindows()
    majOuverts()
  }
})
