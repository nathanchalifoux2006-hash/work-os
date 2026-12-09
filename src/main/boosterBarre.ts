// Le petit bout de booster qui dépasse de la barre du bas, avec sa poussière d'étoile.
// La barre est en verre acrylique de Windows (tout son fond est flouté) : le booster vit donc dans une minuscule
// fenêtre transparente posée sur elle, au-dessus de son emplacement. Elle n'existe que tant qu'un booster attend
// (détruite ensuite, pour ne pas garder de mémoire) et laisse passer les clics partout sauf sur le booster.

import { BrowserWindow } from 'electron'
import { join } from 'path'
import { gerer } from './ipc'

const L = 76
const H = 112
/** hauteur qui dépasse au-dessus du bord de la barre */
const DEPASSE = 50

let fen: BrowserWindow | null = null
let dock = { x: 0, y: 0, visible: false }
let slotX = -1
let actif = false
let bloque = false

function charger(w: BrowserWindow) {
  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) w.loadURL(`${url}#/booster-barre`)
  else w.loadFile(join(__dirname, '../renderer/index.html'), { hash: '/booster-barre' })
}

function creer() {
  fen = new BrowserWindow({
    width: L,
    height: H,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: false,
    show: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, sandbox: false }
  })
  fen.setAlwaysOnTop(true, 'screen-saver', 1)
  fen.setIgnoreMouseEvents(true, { forward: true })
  charger(fen)
  fen.on('closed', () => (fen = null))
}

function maj() {
  const voulu = actif && !bloque && dock.visible && slotX >= 0
  if (!voulu) {
    if (fen && !fen.isDestroyed()) {
      if (!actif) fen.destroy()
      else fen.hide()
    }
    return
  }
  if (!fen || fen.isDestroyed()) creer()
  fen!.setBounds({ x: Math.round(dock.x + slotX - L / 2), y: Math.round(dock.y - DEPASSE), width: L, height: H })
  if (!fen!.isVisible()) fen!.showInactive()
}

/** Appelé par la barre à chaque déplacement (elle glisse en bas de l'écran). */
export function suivreDock(b: { x: number; y: number }, visible: boolean) {
  dock = { x: b.x, y: b.y, visible }
  maj()
}
/** Position (centre) de l'emplacement du booster dans la barre, en pixels depuis son bord gauche ; -1 = pas d'emplacement. */
export function definirSlot(x: number) {
  slotX = x
  maj()
}
export function boosterActif(a: boolean) {
  if (a === actif) return
  actif = a
  maj()
}
/** Pendant le déballage, le booster de la barre disparaît (c'est lui qui s'envole). */
export function bloquerBooster(b: boolean) {
  bloque = b
  maj()
}
/** Où est le booster à l'écran (point de départ de son envol). */
export function rectBooster() {
  if (!fen || fen.isDestroyed() || !fen.isVisible()) return null
  const b = fen.getBounds()
  return { x: b.x + L / 2 - 18, y: b.y + 24, w: 36, h: 54 }
}

gerer('booster:traverser', (v: boolean) => {
  if (fen && !fen.isDestroyed()) fen.setIgnoreMouseEvents(!!v, { forward: true })
})
