// Phase 3 : mini-barre flottante, filtre de nuit sur tout l'écran, morceau en cours, rappels bien-être.

import { BrowserWindow, Notification, screen, globalShortcut } from 'electron'
import { modules } from './modules'
import { bus, diffuser, etatPartage, majEtat } from './etat'
import { reglages } from './reglages'
import { fenetreCourante, sonderFenetre, estWorkOS, inactifDepuis, definirEcranVerrouille } from './surveillance'
import { creerMiniBarre, miniBarre, fenetrePrincipale, montrerAccueil, creerFenetreIA, fenetreIA } from './fenetres'
import { morceauEnCours, toucheMedia } from './helper'
import { gerer } from './ipc'
import { correspondJoker } from './logique/correspondance'
import { detecterMusique } from './detection'
import { lancerLogiciel } from './lanceur'
import { spawn } from 'child_process'
import type { InfoFenetre } from './helper'

let filtreNuit: BrowserWindow | null = null
let compteurSecondes = 0
let secondesActivesYeux = 0
let miniReduite = false
let miniDeplacee = false
const ecoutes = new WeakSet<BrowserWindow>()

function creerFiltreNuit() {
  if (filtreNuit && !filtreNuit.isDestroyed()) return filtreNuit
  const d = screen.getPrimaryDisplay().bounds
  filtreNuit = new BrowserWindow({
    ...d,
    frame: false,
    transparent: true,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    resizable: false,
    show: false,
    hasShadow: false,
    webPreferences: { contextIsolation: true, sandbox: true }
  })
  filtreNuit.setIgnoreMouseEvents(true)
  filtreNuit.setAlwaysOnTop(true, 'screen-saver')
  filtreNuit.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent('<html><body style="margin:0;background:transparent"><div id="f" style="position:fixed;inset:0;background:rgba(255,140,40,0.12)"></div></body></html>'))
  filtreNuit.on('closed', () => (filtreNuit = null))
  return filtreNuit
}

function majFiltreNuit(f: InfoFenetre | null) {
  const r = reglages()
  const voulu = !!etatPartage().nuitActive && !!r.nuit?.filtreEcran
  const pause = !!f && (r.nuit?.pauseDans ?? []).some((m: string) => correspondJoker(f.exe || '', m))
  if (!voulu || pause) {
    if (filtreNuit?.isVisible()) filtreNuit.hide()
    return
  }
  const w = creerFiltreNuit()
  const a = Math.min(0.3, (r.nuit?.intensite ?? 0.35) * 0.4)
  w.webContents.executeJavaScript(`document.getElementById('f') && (document.getElementById('f').style.background='rgba(255,140,40,${a})')`).catch(() => {})
  if (!w.isVisible()) w.showInactive()
}

function majMiniBarre(f: InfoFenetre | null) {
  const r = reglages()
  if (r.miniBarre?.active !== true || !f) {
    miniBarre?.hide()
    return
  }
  const dansWorkOS = estWorkOS(f) || f.titre === 'WorkOS' || (fenetrePrincipale?.isFocused() ?? false)
  const masquerPleinEcran = r.miniBarre?.masquerEnPleinEcran !== false && f.pleinEcran
  if (dansWorkOS || masquerPleinEcran) {
    if (miniBarre?.isVisible() && !miniBarre.isFocused()) miniBarre.hide()
    return
  }
  const m = creerMiniBarre()
  if (!ecoutes.has(m)) {
    ecoutes.add(m)
    m.on('moved', () => (miniDeplacee = true))
  }
  if (!m.isVisible()) m.showInactive()
}

function positionMiniBarre(reduite: boolean) {
  const m = miniBarre
  if (!m) return
  const zone = screen.getDisplayMatching(m.getBounds()).workArea
  const b = m.getBounds()
  const largeur = reduite ? 132 : 560
  const x = miniDeplacee ? Math.min(Math.max(zone.x, b.x + (b.width - largeur) / 2), zone.x + zone.width - largeur) : zone.x + (zone.width - largeur) / 2
  m.setBounds({ x: Math.round(x), y: b.y, width: largeur, height: 64 })
}

/** Rappels bien-être : 20-20-20 pour les yeux (compté seulement quand je suis actif). */
function tickBienEtre() {
  const r = reglages()
  if (!r.yeux?.actif) return
  if (inactifDepuis() < 60) secondesActivesYeux++
  else if (inactifDepuis() > 300) secondesActivesYeux = 0 // une vraie pause remet le compteur à zéro
  if (secondesActivesYeux >= (r.yeux.intervalleMinutes ?? 20) * 60) {
    secondesActivesYeux = 0
    diffuser('rappel', { type: 'yeux', duree: r.yeux.dureeSecondes ?? 20 })
    const visible = fenetrePrincipale?.isFocused() || miniBarre?.isVisible()
    if (!visible)
      try {
        new Notification({ title: 'Pause pour les yeux', body: 'Regarde au loin (6 mètres) pendant 20 secondes.', silent: true }).show()
      } catch {
        /* ignore */
      }
  }
}

export function prochainRappelYeux() {
  const r = reglages()
  return Math.max(0, (r.yeux?.intervalleMinutes ?? 20) * 60 - secondesActivesYeux)
}

let dernierFinJournee = ''
function tickFinDeJournee() {
  const r = reglages()
  if (!r.finDeJournee?.actif) return
  const d = new Date()
  const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  const jour = d.toDateString()
  if (hhmm === r.finDeJournee.heure && dernierFinJournee !== jour) {
    dernierFinJournee = jour
    montrerAccueil()
    diffuser('fin-journee')
  }
}

async function sonderMorceau() {
  const m = await morceauEnCours().catch(() => null)
  const actuel = etatPartage().morceau
  const nouveau = m && !(m as any).erreur && (m.titre || m.artiste) ? m : null
  if (JSON.stringify(actuel) !== JSON.stringify(nouveau)) majEtat({ morceau: nouveau })
}

export function enregistrerIpcFocus() {
  gerer('media', async (a: 'play' | 'next' | 'prev') => {
    await toucheMedia(a)
    setTimeout(sonderMorceau, 600)
  })
  gerer('musique:lancer', async (id: string) => {
    const s = detecterMusique().find((x) => x.id === id)
    if (!s) throw new Error('Service inconnu')
    if (s.typeCible === 'exe' && s.cible) {
      spawn(s.cible, [], { detached: true, stdio: 'ignore' }).unref()
      return { ok: true }
    }
    if (s.typeCible === 'appx' && s.cible) {
      spawn('explorer.exe', [`shell:AppsFolder\\${s.cible}`], { detached: true, stdio: 'ignore' }).unref()
      return { ok: true }
    }
    return { ok: true, web: s.web, drm: s.drm }
  })
  gerer('minibarre:reduire', (r: boolean) => {
    miniReduite = r
    positionMiniBarre(r)
  })
  gerer('minibarre:deplacee', () => (miniDeplacee = true))
  gerer('minibarre:cacher', () => miniBarre?.hide())
  gerer('bienetre:prochainYeux', () => prochainRappelYeux())
  gerer('ia:detacher', (id?: string) => {
    creerFenetreIA(id)
    diffuser('ia-detache', true)
  })
  gerer('ia:fermer-detache', () => fenetreIA?.close())
  void lancerLogiciel
}

modules.push({
  nom: 'focus',
  demarrer() {
    enregistrerIpcFocus()
    bus.on('fenetre-active', (f: InfoFenetre) => {
      majMiniBarre(f)
      majFiltreNuit(f)
    })
    // Palette de commandes partout (comme PowerToys Run) : Alt+Espace
    if (!globalShortcut.register('Alt+Space', () => (montrerAccueil(), diffuser('palette')))) console.warn('Alt+Espace déjà pris')
    // Raccourci global pour le panneau IA
    const r = reglages().raccourcis?.assistant ?? 'Ctrl+Shift+A'
    globalShortcut.register(r.replace('Ctrl', 'CommandOrControl'), () => {
      if (fenetreIA && !fenetreIA.isDestroyed()) {
        fenetreIA.isVisible() && fenetreIA.isFocused() ? fenetreIA.hide() : (fenetreIA.show(), fenetreIA.focus())
        return
      }
      montrerAccueil()
      diffuser('ia-basculer')
    })
  },
  seconde() {
    compteurSecondes++
    sonderFenetre()
    tickBienEtre()
    if (compteurSecondes % 3 === 0) sonderMorceau()
    if (compteurSecondes % 20 === 0) {
      tickFinDeJournee()
      majFiltreNuit(fenetreCourante())
    }
  },
  verrouEcran(v) {
    definirEcranVerrouille(v)
    if (v) miniBarre?.hide()
  },
  arreter() {
    filtreNuit?.destroy()
  }
})

export { miniReduite }
