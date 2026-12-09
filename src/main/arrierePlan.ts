// Quitter WorkOS = le mettre en arrière-plan (réglage « suiviArrierePlan », activé par défaut).
// L'interface s'arrête (accueil caché, barre des tâches Windows remise, touche Windows et fond d'écran rendus),
// mais WorkOS continue de noter le temps passé dans tes applis et sur les sites, pour un vrai temps d'écran.
// Une icône près de l'horloge permet de rouvrir WorkOS ou de le quitter complètement.

import { app, Menu, nativeImage, Notification, Tray } from 'electron'
import { modules } from './modules'
import { fenetrePrincipale, montrerAccueil } from './fenetres'
import { enArrierePlan, definirArrierePlan, surReveil } from './arrierePlanEtat'
import { dossierRessources } from './chemins'
import { gerer } from './ipc'

let tray: Tray | null = null
let quitterDefinitif: (() => void) | null = null

function creerTray() {
  if (tray && !tray.isDestroyed()) return
  tray = new Tray(nativeImage.createFromPath(dossierRessources('assets', 'icones', 'workos.png')).resize({ width: 16, height: 16 }))
  tray.setToolTip('WorkOS : suivi de ton temps en arrière-plan')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Ouvrir WorkOS', click: () => montrerAccueil() },
      { type: 'separator' },
      { label: 'Quitter complètement (plus de suivi)', click: () => quitterDefinitif?.() }
    ])
  )
  tray.on('double-click', () => montrerAccueil())
}

export function passerEnArrierePlan() {
  if (enArrierePlan()) return
  definirArrierePlan(true)
  for (const m of modules) {
    try {
      m.arrierePlan?.(true)
    } catch (e) {
      console.error(`[arrière-plan] ${m.nom}`, e)
    }
  }
  fenetrePrincipale?.hide()
  creerTray()
  try {
    new Notification({ title: 'WorkOS continue en arrière-plan', body: 'Il compte ton temps dans tes applis et sur les sites. Clic droit sur son icône près de l’horloge pour le rouvrir ou le quitter.', silent: true }).show()
  } catch {
    /* ignore */
  }
}

function sortirArrierePlan() {
  if (!enArrierePlan()) return
  definirArrierePlan(false)
  for (const m of modules) {
    try {
      m.arrierePlan?.(false)
    } catch (e) {
      console.error(`[arrière-plan] ${m.nom}`, e)
    }
  }
  tray?.destroy()
  tray = null
  fenetrePrincipale?.webContents.send('reveil')
}

/** quitter : la vraie fermeture de WorkOS (index.ts), utilisée par « Quitter complètement ». */
export function initialiserArrierePlan(quitter: () => void) {
  quitterDefinitif = quitter
  surReveil(sortirArrierePlan)
  gerer('arriere-plan:quitter-completement', () => quitter())
  app.on('before-quit', () => tray?.destroy())
}
