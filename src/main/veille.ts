// Écran de veille de WorkOS : après quelques minutes sans souris ni clavier, si aucune vidéo ni musique ne joue
// et qu'aucun logiciel n'est en plein écran, un écran plein apparaît (grande horloge sur une aurore animée,
// façon « En veille » de l'iPhone, ou écran noir). Il disparaît au moindre geste.
// Réglages : veille.actif, veille.minutes (5 par défaut), veille.style ('horloge' | 'noir').

import { enArrierePlan } from './arrierePlanEtat'
import { BrowserWindow, app, screen } from 'electron'
import { join } from 'path'
import { gerer } from './ipc'
import { modules } from './modules'
import { reglages } from './reglages'
import { etatPartage } from './etat'
import { fenetreCourante, inactifDepuis } from './surveillance'

let fen: BrowserWindow | null = null
let ouvertA = 0

function ouvrir() {
  if (fen && !fen.isDestroyed()) return
  const d = screen.getPrimaryDisplay().bounds
  fen = new BrowserWindow({
    ...d,
    frame: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    backgroundColor: '#000000',
    fullscreen: true, // couvre tout l'écran, barre des tâches comprise
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, sandbox: false }
  })
  fen.setAlwaysOnTop(true, 'screen-saver')
  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) fen.loadURL(`${url}#/veille`)
  else fen.loadFile(join(__dirname, '../renderer/index.html'), { hash: '/veille' })
  fen.once('ready-to-show', () => fen?.showInactive())
  fen.on('closed', () => (fen = null))
  ouvertA = Date.now()
}

export function fermerVeille() {
  if (fen && !fen.isDestroyed()) fen.destroy()
  fen = null
}

function verifier() {
  if (enArrierePlan()) return
  const r = reglages().veille ?? {}
  if (r.actif === false) return
  const minutes = r.minutes ?? 5
  const inactif = inactifDepuis()
  // un geste (souris, clavier) : on ferme
  if (fen && inactif < 2 && Date.now() - ouvertA > 1500) return fermerVeille()
  if (fen || inactif < minutes * 60) return
  // pas pendant une vidéo / musique, ni par-dessus un logiciel en plein écran
  if (etatPartage().morceau?.lecture) return
  if (fenetreCourante()?.pleinEcran) return
  ouvrir()
}

modules.push({
  nom: 'veille',
  demarrer({ kiosque }) {
    gerer('veille:fin', () => fermerVeille())
    gerer('veille:tester', () => ouvrir())
    // jamais pendant les tests automatiques ni en développement (sauf test explicite)
    if (kiosque || process.env.WORKOS_CAPTURE || (!app.isPackaged && !process.env.WORKOS_TEST_VEILLE)) return
    setInterval(verifier, 1000)
  },
  arreter() {
    fermerVeille()
  }
})
