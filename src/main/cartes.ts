// Cartes à collectionner Élan : 30 minutes de création = 1 booster de 5 cartes.
// - le premier booster est offert (sa dernière carte est une Légendaire) ;
// - les heures faites avant l'arrivée des boosters ne comptent pas ;
// - la fenêtre de déballage n'existe que pendant le déballage (détruite ensuite : ni mémoire ni carte graphique gardées).

import { BrowserWindow, Notification, screen } from 'electron'
import { join } from 'path'
import { bd, kvLire, kvEcrire, evenement } from './db'
import { gerer } from './ipc'
import { modules } from './modules'
import { diffuser } from './etat'
import { appliquerBooster, crediterHeures, etatVide, fabriquer, nbDifferentes, tirerBooster, tranchesCreditees } from './logique/cartes'
import { boosterActif, bloquerBooster, definirSlot, rectBooster } from './boosterBarre'
import { GARANTIE_LEGENDAIRE, NB_CARTES, SECONDES_BOOSTER, type EtatCartes } from '../shared/cartes'
import { jourLocal } from './logique/score'

const CLE = 'cartes'
let etat: EtatCartes | null = null
let deballage: BrowserWindow | null = null
let depart: { x: number; y: number; w: number; h: number } | null = null

const secondesCreation = () => (bd().prepare("SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE type = 'creation'").get() as { s: number }).s

function lire(): EtatCartes {
  if (etat) return etat
  const sauve = kvLire<EtatCartes | null>(CLE, null)
  etat = sauve ?? etatVide(Math.floor(secondesCreation() / SECONDES_BOOSTER))
  if (!sauve) kvEcrire(CLE, etat)
  return etat
}

function ecrire(e: EtatCartes) {
  etat = e
  kvEcrire(CLE, e)
  publier()
}

/** Pour les trophées. */
export function etatCartes() {
  return lire()
}
export function boostersEnAttente() {
  return lire().stock
}

function resume() {
  const e = lire()
  const s = secondesCreation()
  return {
    stock: e.stock,
    eclats: e.eclats,
    collection: e.collection,
    ouverts: e.ouverts,
    brillantsOuverts: e.brillantsOuverts,
    sansLegendaire: e.sansLegendaire,
    garantie: GARANTIE_LEGENDAIRE,
    differentes: nbDifferentes(e),
    total: NB_CARTES,
    prochainDans: Math.max(0, (tranchesCreditees(e) + 1) * SECONDES_BOOSTER - s)
  }
}

function publier() {
  const r = resume()
  diffuser('cartes', r)
  boosterActif(r.stock > 0)
}

function charger(w: BrowserWindow) {
  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) w.loadURL(`${url}#/deballage`)
  else w.loadFile(join(__dirname, '../renderer/index.html'), { hash: '/deballage' })
}

/** Ouvre le déballage par-dessus tout (même Photoshop), en partant du booster de la barre. */
function ouvrirDeballage(rect?: { x: number; y: number; w: number; h: number } | null) {
  if (deballage && !deballage.isDestroyed()) {
    deballage.focus()
    return true
  }
  if (lire().stock <= 0) return false
  const d = screen.getPrimaryDisplay().bounds
  const r = rect ?? rectBooster() ?? { x: d.x + d.width / 2 - 18, y: d.y + d.height - 80, w: 36, h: 54 }
  depart = { x: r.x - d.x, y: r.y - d.y, w: r.w, h: r.h }
  deballage = new BrowserWindow({
    x: d.x,
    y: d.y,
    width: d.width,
    height: d.height,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, sandbox: false }
  })
  deballage.setAlwaysOnTop(true, 'screen-saver', 2)
  charger(deballage)
  deballage.once('ready-to-show', () => {
    deballage?.show()
    deballage?.focus()
  })
  deballage.on('closed', () => {
    deballage = null
    bloquerBooster(false)
  })
  bloquerBooster(true)
  return true
}

let tic = 0
modules.push({
  nom: 'cartes',
  demarrer() {
    gerer('cartes:etat', resume)
    gerer('cartes:ouvrir', (rect?: { x: number; y: number; w: number; h: number }) => ouvrirDeballage(rect))
    gerer('cartes:depart', () => depart)
    gerer('cartes:slot', (x: number) => definirSlot(typeof x === 'number' ? x : -1))
    // Le tirage est enregistré tout de suite : fermer le déballage en plein milieu ne fait rien perdre.
    gerer('cartes:tirer', () => {
      const e = lire()
      if (e.stock <= 0) return null
      const t = tirerBooster(Math.random, { premier: e.premierOffert, sansLegendaire: e.sansLegendaire })
      const { etat: n, resultat } = appliquerBooster(e, t)
      ecrire(n)
      evenement(jourLocal(), 'booster', { cartes: t.cartes, brillant: t.brillant })
      return { ...resultat, reste: n.stock, differentes: nbDifferentes(n), total: NB_CARTES }
    })
    gerer('cartes:fermer', () => {
      if (deballage && !deballage.isDestroyed()) deballage.destroy()
    })
    gerer('cartes:fabriquer', (n: number) => {
      const r = fabriquer(lire(), n)
      if (!r) return false
      ecrire(r)
      return true
    })
    publier()
  },
  // toutes les 30 s : chaque demi-heure de création terminée devient un booster
  seconde() {
    if (++tic % 30) return
    const { etat: n, gagnes } = crediterHeures(lire(), secondesCreation())
    if (!gagnes) return
    ecrire(n)
    try {
      new Notification({ title: gagnes > 1 ? `${gagnes} nouveaux boosters !` : 'Nouveau booster !', body: '30 minutes de création de plus : ton booster t’attend dans la barre du bas.', silent: true }).show()
    } catch {}
  },
  arreter() {
    if (deballage && !deballage.isDestroyed()) deballage.destroy()
  }
})
