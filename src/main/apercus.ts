// Aperçus des fenêtres au survol d'une icône de la barre du bas (comme la barre des tâches de Windows) :
// une miniature en direct de chaque fenêtre de l'appli ; clic = y aller, ✕ = la fermer.

import { BrowserWindow, desktopCapturer, nativeTheme, screen } from 'electron'
import { join } from 'path'
import { gerer } from './ipc'
import { modules } from './modules'
import { zoneDock, garderDock, fenetresDock } from './dock'
import { allerA } from './premierPlan'
import { fermerFenetre } from './helper'
import { forcerFermeture, peutForcer } from './forcerFermeture'

const L = 248 // largeur d'une miniature
const H = 206
let fen: BrowserWindow | null = null
let survolApercu = false
let minuterie: NodeJS.Timeout | null = null
let demande = 0

function creer() {
  if (fen && !fen.isDestroyed()) return fen
  fen = new BrowserWindow({
    width: L + 24,
    height: H,
    frame: false,
    resizable: false,
    movable: false,
    focusable: false, // l'aperçu ne vole pas le focus à ton logiciel
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    // fenêtre transparente : la carte est dessinée par WorkOS (coins, couleurs du thème), sans le cadre gris de Windows
    transparent: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, sandbox: false }
  })
  fen.setAlwaysOnTop(true, 'screen-saver')
  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) fen.loadURL(`${url}#/apercu`)
  else fen.loadFile(join(__dirname, '../renderer/index.html'), { hash: '/apercu' })
  fen.on('closed', () => (fen = null))
  return fen
}

function cacher() {
  if (fen && !fen.isDestroyed() && fen.isVisible()) fen.hide()
  garderDock(false, 'apercu')
}

async function montrer(hwnds: number[], centreX: number) {
  const n = ++demande
  const w = creer()
  const infos = fenetresDock().filter((f) => hwnds.includes(f.hwnd))
  if (!infos.length) return
  const ecran = screen.getPrimaryDisplay()
  const sources = await desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width: (L - 16) * ecran.scaleFactor, height: (H - 60) * ecran.scaleFactor }, fetchWindowIcons: false }).catch(() => [])
  if (n !== demande) return // la souris est déjà ailleurs
  const parHwnd = new Map(sources.map((s) => [Number(s.id.split(':')[1]), s]))
  const donnees = infos.map((f) => ({ hwnd: f.hwnd, titre: f.titre, forcable: peutForcer(f.hwnd), image: parHwnd.get(f.hwnd)?.thumbnail.toDataURL() }))
  const d = zoneDock()
  const largeur = donnees.length * L + 24
  const x = Math.round(Math.max(ecran.bounds.x + 8, Math.min(d.x + centreX - largeur / 2, ecran.bounds.x + ecran.bounds.width - largeur - 8)))
  w.setBounds({ x, y: Math.round(d.yHaut - H - 8), width: largeur, height: H })
  w.webContents.send('apercu:donnees', { fenetres: donnees, sombre: nativeTheme.shouldUseDarkColors })
  garderDock(true, 'apercu')
  w.showInactive()
}

modules.push({
  nom: 'apercus',
  demarrer() {
    gerer('dock:apercu', (hwnds: number[], centreX: number) => {
      if (minuterie) clearTimeout(minuterie)
      return montrer(hwnds, centreX)
    })
    gerer('dock:apercu-fin', () => {
      if (minuterie) clearTimeout(minuterie)
      demande++
      // un court délai : le temps de passer de l'icône à l'aperçu
      minuterie = setTimeout(() => !survolApercu && cacher(), 260)
    })
    gerer('apercu:survol', (dedans: boolean) => {
      survolApercu = dedans
      if (!dedans) minuterie = setTimeout(cacher, 260)
      else if (minuterie) clearTimeout(minuterie)
    })
    gerer('apercu:aller', async (hwnd: number) => {
      cacher()
      await allerA(hwnd)
    })
    gerer('apercu:fermer', async (hwnd: number) => {
      await fermerFenetre(hwnd)
      cacher()
    })
    // logiciel bloqué : on arrête son processus
    gerer('apercu:forcer', async (hwnd: number) => {
      cacher()
      return forcerFermeture(hwnd)
    })
    // préparée à l'avance : l'aperçu apparaît sans attendre
    setTimeout(creer, 7000)
  },
  arreter() {
    if (fen && !fen.isDestroyed()) fen.destroy()
  }
})
