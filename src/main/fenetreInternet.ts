// L'app « Internet » de WorkOS : une vraie fenêtre à part (pas un onglet de l'accueil), avec sa propre place dans la
// barre de Windows et dans la barre WorkOS. Tu peux l'ancrer d'un côté de l'écran (Windows + flèche, ou glisser
// au bord) et ton logiciel de l'autre, ou cliquer « Côte à côte ». Mêmes protections que le navigateur intégré :
// sites analysés (travail / divertissement), YouTube tutos seulement, téléchargements dans l'étagère.

import { BrowserWindow, nativeImage, screen } from 'electron'
import { join } from 'path'
import { dossierRessources } from './chemins'
import { gerer } from './ipc'
import { modules } from './modules'
import { kvLire, kvEcrire } from './db'
import { reglages } from './reglages'
import { lireConfig } from './config'
import { listerFenetres, placerFenetre } from './helper'
import { allerA } from './premierPlan'
import { montrerAccueil } from './fenetres'
import { diffuser } from './etat'

let fenetre: BrowserWindow | null = null
let urlEnAttente: string | null = null
let kiosque = false

export function fenetreInternet() {
  return fenetre && !fenetre.isDestroyed() ? fenetre : null
}

export function iconeInternet() {
  return nativeImage.createFromPath(dossierRessources('assets', 'icones', 'internet.png'))
}

function sombre() {
  return !!lireConfig<any>('theme').palettes?.[reglages().palette ?? 'verre']?.sombre
}

function creer() {
  const b = kvLire<{ x: number; y: number; width: number; height: number } | null>('internetPosition', null)
  const zone = screen.getPrimaryDisplay().workArea
  const w = new BrowserWindow({
    width: b?.width ?? Math.round(zone.width * 0.6),
    height: b?.height ?? Math.round(zone.height * 0.85),
    x: b?.x,
    y: b?.y,
    minWidth: 420,
    minHeight: 360,
    title: 'Internet',
    icon: iconeInternet(),
    show: false,
    // barre de titre maison avec les vrais boutons de Windows (dont la grille d'ancrage au survol de « agrandir »)
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#00000000', symbolColor: sombre() ? '#EEF1F7' : '#0F1424', height: 44 },
    backgroundColor: sombre() ? '#11141c' : '#eef1f7',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, sandbox: false, webviewTag: true }
  })
  // Une app à part dans la barre des tâches de Windows (pas regroupée avec WorkOS)
  if (process.platform === 'win32') w.setAppDetails({ appId: 'WorkOS.Internet', relaunchDisplayName: 'Internet (WorkOS)' })
  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) w.loadURL(`${url}#/internet`)
  else w.loadFile(join(__dirname, '../renderer/index.html'), { hash: '/internet' })
  w.once('ready-to-show', () => {
    w.show()
    w.focus()
  })
  w.webContents.on('did-finish-load', () => {
    if (urlEnAttente) w.webContents.send('ouvrir-url', urlEnAttente)
    urlEnAttente = null
  })
  let t: NodeJS.Timeout | null = null
  const memoriser = () => {
    if (t) clearTimeout(t)
    t = setTimeout(() => !w.isDestroyed() && !w.isMaximized() && !w.isMinimized() && kvEcrire('internetPosition', w.getBounds()), 600)
  }
  w.on('resize', memoriser)
  w.on('move', memoriser)
  w.on('closed', () => (fenetre = null))
  fenetre = w
  return w
}

/** Ouvre l'app Internet (ou la met devant) ; avec une adresse, l'ouvre dans un onglet. */
export function ouvrirFenetreInternet(url?: string) {
  // Mode kiosque : un seul écran, le navigateur reste dans WorkOS
  if (kiosque) {
    montrerAccueil()
    return url ? diffuser('ouvrir-url', url) : diffuser('ouvrir-onglet', 'navigateur')
  }
  const existante = fenetreInternet()
  if (!existante) {
    urlEnAttente = url ?? null
    creer()
    return
  }
  if (existante.isMinimized()) existante.restore()
  existante.show()
  existante.focus()
  if (url) existante.webContents.send('ouvrir-url', url)
}

/** Côte à côte : ton logiciel à gauche, Internet à droite (sur l'écran où se trouve Internet). */
export async function coteACote(hwndTravail?: number) {
  const w = fenetreInternet()
  if (!w) return false
  const ecran = screen.getDisplayMatching(w.getBounds())
  const z = ecran.workArea
  const moitie = Math.round(z.width / 2)
  if (w.isMaximized()) w.unmaximize()
  w.setBounds({ x: z.x + moitie, y: z.y, width: z.width - moitie, height: z.height })
  if (hwndTravail) {
    const fenetres = await listerFenetres().catch(() => [])
    if (fenetres.some((f: any) => f.hwnd === hwndTravail)) {
      // le logiciel est placé en pixels réels de l'écran
      const r = screen.dipToScreenRect(null, { x: z.x, y: z.y, width: moitie, height: z.height })
      await placerFenetre(hwndTravail, r).catch(() => false)
      await allerA(hwndTravail)
    }
  }
  w.focus()
  return true
}

modules.push({
  nom: 'fenetreInternet',
  demarrer(o) {
    kiosque = o.kiosque
    gerer('internet:ouvrir', (url?: string) => ouvrirFenetreInternet(url))
  }
})
