// Création des fenêtres : accueil (plein écran) et panneau IA détaché. (La barre du bas est dans dock.ts.)

import { reveiller } from './arrierePlanEtat'
import { BrowserWindow, screen, shell } from 'electron'
import { join } from 'path'

export let fenetrePrincipale: BrowserWindow | null = null
export let fenetreIA: BrowserWindow | null = null
let pleinEcranVoulu = false

const preload = () => join(__dirname, '../preload/index.js')

function charger(w: BrowserWindow, vue: string) {
  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) w.loadURL(`${url}#/${vue}`)
  else w.loadFile(join(__dirname, '../renderer/index.html'), { hash: `/${vue}` })
}

function securiserLiens(w: BrowserWindow) {
  // Aucune fenêtre externe : les liens s'ouvrent dans le navigateur intégré (voir navigateur.ts).
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  w.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('http://localhost') && !url.startsWith('file://')) e.preventDefault()
  })
}

export function creerFenetrePrincipale(opts: { pleinEcran: boolean; kiosque: boolean }) {
  pleinEcranVoulu = opts.pleinEcran
  fenetrePrincipale = new BrowserWindow({
    // WorkOS remplace le bureau : pas de barre de titre (ni de X) dans la version installée, même hors plein écran
    frame: !opts.pleinEcran,
    width: 1440,
    height: 960,
    minWidth: 1000,
    minHeight: 700,
    show: false,
    backgroundColor: '#EEF1F7',
    title: 'WorkOS',
    autoHideMenuBar: true,
    fullscreen: opts.pleinEcran,
    kiosk: opts.kiosque,
    webPreferences: {
      preload: preload(),
      webviewTag: true,
      contextIsolation: true,
      sandbox: false,
      backgroundThrottling: false,
      spellcheck: false
    }
  })
  securiserLiens(fenetrePrincipale)
  fenetrePrincipale.once('ready-to-show', () => {
    fenetrePrincipale?.show()
    // WorkOS est le fond de l'écran, jamais « toujours au-dessus » : les logiciels lancés passent devant.
    fenetrePrincipale?.setAlwaysOnTop(false)
    if (!opts.pleinEcran) fenetrePrincipale?.maximize()
  })
  charger(fenetrePrincipale, '')
  // Économie : quand WorkOS n'est pas la fenêtre active (tu travailles dans un logiciel), ses animations s'arrêtent.
  const visibilite = (active: boolean) => fenetrePrincipale?.webContents.send('premier-plan', active)
  fenetrePrincipale.on('focus', () => visibilite(true))
  fenetrePrincipale.on('blur', () => visibilite(false))
  fenetrePrincipale.on('minimize', () => visibilite(false))
  fenetrePrincipale.on('hide', () => visibilite(false))
  fenetrePrincipale.on('closed', () => (fenetrePrincipale = null))
  // L'affichage a planté : on recharge au lieu de laisser un écran blanc
  fenetrePrincipale.webContents.on('render-process-gone', (_e, d) => {
    if (d.reason !== 'clean-exit') setTimeout(() => fenetrePrincipale?.webContents.reload(), 500)
  })
  return fenetrePrincipale
}

export function creerFenetreIA(id?: string) {
  if (fenetreIA && !fenetreIA.isDestroyed()) {
    fenetreIA.show()
    fenetreIA.focus()
    return fenetreIA
  }
  const zone = screen.getPrimaryDisplay().workArea
  fenetreIA = new BrowserWindow({
    width: 460,
    height: Math.min(820, zone.height - 80),
    x: zone.x + zone.width - 480,
    y: zone.y + 60,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: false,
    title: 'Assistant IA — WorkOS',
    webPreferences: { preload: preload(), webviewTag: true, contextIsolation: true, sandbox: false }
  })
  fenetreIA.setAlwaysOnTop(true, 'floating')
  securiserLiens(fenetreIA)
  charger(fenetreIA, 'ia' + (id ? `?id=${id}` : ''))
  fenetreIA.on('closed', () => (fenetreIA = null))
  return fenetreIA
}

export function montrerAccueil() {
  const w = fenetrePrincipale
  if (!w) return
  reveiller() // WorkOS était en arrière-plan : son interface revient
  if (w.isMinimized()) w.restore()
  // Une fenêtre réduite puis restaurée peut sortir du plein écran : on l'y remet
  if (pleinEcranVoulu && !w.isFullScreen()) w.setFullScreen(true)
  w.show()
  w.setAlwaysOnTop(true)
  w.focus()
  w.setAlwaysOnTop(false)
}

export { shell }
