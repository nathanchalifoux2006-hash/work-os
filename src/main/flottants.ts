// Fenêtres flottantes ouvertes depuis la barre du bas : Centre de contrôle, Messages, menu Démarrer.
// Elles s'affichent PAR-DESSUS ton logiciel (sans repasser par l'accueil de WorkOS), en verre acrylique,
// juste au-dessus de la barre, et se ferment quand tu cliques ailleurs (comme les menus de Windows et du Mac).

import { BrowserWindow, screen } from 'electron'
import { join } from 'path'
import { gerer } from './ipc'
import { modules } from './modules'
import { zoneDock, garderDock } from './dock'
import { montrerAccueil } from './fenetres'
import { diffuser } from './etat'

type Vue = 'centre' | 'messages' | 'demarrer'
const TAILLES: Record<Vue, { l: number; h: number; ancre: 'gauche' | 'centre' | 'droite' }> = {
  centre: { l: 392, h: 660, ancre: 'droite' },
  messages: { l: 760, h: 840, ancre: 'gauche' },
  demarrer: { l: 760, h: 720, ancre: 'centre' }
}

const fenetres = new Map<Vue, BrowserWindow>()
const hauteurs = new Map<Vue, number>() // hauteur réelle du contenu (envoyée par l'interface)

function charger(w: BrowserWindow, vue: Vue) {
  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) w.loadURL(`${url}#/flottant?vue=${vue}`)
  else w.loadFile(join(__dirname, '../renderer/index.html'), { hash: `/flottant?vue=${vue}` })
}

function placer(w: BrowserWindow, vue: Vue) {
  const t = TAILLES[vue]
  const ecran = screen.getPrimaryDisplay().bounds
  const d = zoneDock()
  const h = Math.min(hauteurs.get(vue) ?? t.h, t.h, d.yHaut - ecran.y - 16)
  const x = t.ancre === 'centre' ? d.x + (d.l - t.l) / 2 : t.ancre === 'droite' ? d.x + d.l - t.l : d.x
  w.setBounds({ x: Math.round(Math.max(ecran.x + 8, Math.min(x, ecran.x + ecran.width - t.l - 8))), y: Math.round(d.yHaut - h - 10), width: t.l, height: h })
}

function creer(vue: Vue) {
  const w = new BrowserWindow({
    width: TAILLES[vue].l,
    height: TAILLES[vue].h,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    backgroundMaterial: 'acrylic',
    backgroundColor: '#00000000',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, sandbox: false, webviewTag: true }
  })
  w.setAlwaysOnTop(true, 'pop-up-menu')
  charger(w, vue)
  // clic ailleurs : le menu se ferme
  w.on('blur', () => setTimeout(() => !w.isDestroyed() && !w.isFocused() && fermer(vue), 120))
  w.on('closed', () => fenetres.delete(vue))
  fenetres.set(vue, w)
  return w
}

export function ouvrirFlottant(vue: Vue) {
  const w = fenetres.get(vue) ?? creer(vue)
  placer(w, vue)
  for (const [v] of fenetres) if (v !== vue) fermer(v)
  garderDock(true)
  const montrer = () => {
    w.show()
    w.focus()
    w.webContents.send('flottant:ouvert', vue)
  }
  if (w.webContents.isLoading()) w.webContents.once('did-finish-load', montrer)
  else montrer()
}

export function fermer(vue: Vue) {
  const w = fenetres.get(vue)
  if (w && !w.isDestroyed() && w.isVisible()) w.hide()
  if (![...fenetres.values()].some((x) => !x.isDestroyed() && x.isVisible())) garderDock(false)
}

export function basculerFlottant(vue: Vue) {
  const w = fenetres.get(vue)
  if (w && !w.isDestroyed() && w.isVisible()) fermer(vue)
  else ouvrirFlottant(vue)
}

/** Fenêtre flottante visible ? (la barre du bas reste alors affichée) */
export function flottantOuvert() {
  return [...fenetres.values()].some((w) => !w.isDestroyed() && w.isVisible())
}

modules.push({
  nom: 'flottants',
  demarrer() {
    gerer('flottant:basculer', (vue: Vue) => basculerFlottant(vue))
    gerer('flottant:fermer', (vue: Vue) => fermer(vue))
    gerer('flottant:taille', (vue: Vue, h: number) => {
      hauteurs.set(vue, Math.ceil(h))
      const w = fenetres.get(vue)
      if (w && !w.isDestroyed()) placer(w, vue)
    })
    // Boutons de la barre du bas : par-dessus ton logiciel, sans repasser par l'accueil
    gerer('dock:messages', () => basculerFlottant('messages'))
    gerer('dock:reglages', () => basculerFlottant('centre'))
    gerer('dock:conversation', (cv: unknown) => {
      ouvrirFlottant('messages')
      const w = fenetres.get('messages')
      const envoyer = () => w?.webContents.send('ouvrir-conversation', cv)
      if (w?.webContents.isLoading()) w.webContents.once('did-finish-load', () => setTimeout(envoyer, 300))
      else envoyer()
    })
    // Réglages et Quitter demandent le mot de passe : là, on revient dans WorkOS
    gerer('flottant:vers-workos', (action: 'reglages' | 'quitter') => {
      for (const v of fenetres.keys()) fermer(v)
      montrerAccueil()
      diffuser(action === 'quitter' ? 'demander-quitter' : 'ouvrir-reglages')
    })
    // les menus sont préparés à l'avance (chargés mais cachés) : ils s'ouvrent instantanément
    setTimeout(() => (['centre', 'demarrer'] as Vue[]).forEach((v) => !fenetres.has(v) && creer(v)), 6000)
  },
  arreter() {
    for (const w of fenetres.values()) if (!w.isDestroyed()) w.destroy()
  }
})
