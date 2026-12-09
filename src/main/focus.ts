// Phase 3 : filtre de nuit sur tout l'écran, morceau en cours, rappels bien-être.

import { noterMusique } from './journalMusique'
import { enArrierePlan } from './arrierePlanEtat'
import { app, Notification, globalShortcut } from 'electron'
import { modules } from './modules'
import { bus, diffuser, etatPartage, majEtat } from './etat'
import { reglages } from './reglages'
import { fenetreCourante, sonderFenetre, estWorkOS, inactifDepuis, definirEcranVerrouille } from './surveillance'
import { fenetrePrincipale, montrerAccueil, creerFenetreIA, fenetreIA } from './fenetres'
import { morceauEnCours, toucheMedia, definirGamma, gammaNormalSynchrone } from './helper'
import { kvLire, kvEcrire } from './db'
import { couleurTemperature, temperatureDepuisIntensite } from './logique/nuit'
import { niveauVinyle } from '../shared/vinyle'
import { gerer } from './ipc'
import { correspondJoker } from './logique/correspondance'
import { detecterMusique } from './detection'
import { lancerLogiciel } from './lanceur'
import { spawn } from 'child_process'
import type { InfoFenetre } from './helper'

let compteurSecondes = 0
let secondesActivesYeux = 0

// ---------- Mode nuit, comme la veilleuse de Windows ----------
// Pas une fenêtre orange posée par-dessus : la température de couleur de tous les écrans baisse (moins de bleu),
// barre des tâches, barre WorkOS et tous les logiciels compris. Transition douce de 3 s, comme Windows.
// Partout, comme Windows (Photoshop compris). Option « couleursVraies » : les logiciels de « pauseDans »
// (étalonnage, retouche photo) gardent alors leurs vraies couleurs.
let gammaActuel: [number, number, number] = [1, 1, 1]
let gammaVise: [number, number, number] = [1, 1, 1]
let transition: NodeJS.Timeout | null = null

function allerVersGamma(cible: [number, number, number]) {
  if (cible.every((v, i) => Math.abs(v - gammaVise[i]) < 0.002)) return
  gammaVise = cible
  if (transition) clearInterval(transition)
  const depart = gammaActuel
  let pas = 0
  const PAS = 20
  transition = setInterval(() => {
    pas++
    const k = pas / PAS
    gammaActuel = depart.map((v, i) => v + (cible[i] - v) * k) as [number, number, number]
    kvEcrire('gammaModifie', gammaActuel.some((v) => v < 0.999))
    definirGamma(...gammaActuel).catch(() => {})
    if (pas >= PAS && transition) {
      clearInterval(transition)
      transition = null
    }
  }, 150)
}

function majFiltreNuit(f: InfoFenetre | null) {
  const r = reglages()
  const voulu = !enArrierePlan() && !!etatPartage().nuitActive && r.nuit?.filtreEcran !== false
  const pause = !!r.nuit?.couleursVraies && !!f && (r.nuit?.pauseDans ?? []).some((m: string) => correspondJoker(f.exe || '', m))
  if (!voulu || pause) return allerVersGamma([1, 1, 1])
  allerVersGamma(couleurTemperature(temperatureDepuisIntensite(r.nuit?.intensite ?? 0.35)))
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
    const visible = fenetrePrincipale?.isFocused()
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

// ---------- Temps d'écoute (vinyle du widget Musique) ----------
// Compté seulement quand un morceau joue vraiment ; gardé dans la base, d'une session à l'autre.
let musiqueSecondes = -1
function compterMusique() {
  if (musiqueSecondes < 0) {
    musiqueSecondes = kvLire<number>('musiqueSecondes', 0)
    majEtat({ musiqueSecondes })
  }
  if (!etatPartage().morceau?.lecture) return
  const avant = niveauVinyle(musiqueSecondes).actuel
  musiqueSecondes++
  if (musiqueSecondes % 15 === 0) kvEcrire('musiqueSecondes', musiqueSecondes)
  if (musiqueSecondes % 60 === 0) majEtat({ musiqueSecondes })
  const apres = niveauVinyle(musiqueSecondes).actuel
  if (apres.niveau > avant.niveau) {
    majEtat({ musiqueSecondes })
    diffuser('vinyle-niveau', apres)
    try {
      new Notification({ title: `Ton vinyle évolue : ${apres.nom} !`, body: `${apres.heures} h de musique écoutée. Continue, le prochain niveau t’attend.`, silent: true }).show()
    } catch {
      /* ignore */
    }
  }
}

async function sonderMorceau() {
  const m = await morceauEnCours().catch(() => null)
  const actuel = etatPartage().morceau
  const nouveau = m && !(m as any).erreur && (m.titre || m.artiste) ? m : null
  if (JSON.stringify(actuel) !== JSON.stringify(nouveau)) {
    if (actuel?.titre !== nouveau?.titre || actuel?.lecture !== nouveau?.lecture) noterMusique(`Windows voit : ${nouveau ? `« ${nouveau.titre} » ${nouveau.lecture ? 'en lecture' : 'en pause'} (${nouveau.app})` : 'aucune musique'}`)
    majEtat({ morceau: nouveau })
  }
}

export function enregistrerIpcFocus() {
  // Tests automatiques seulement : voir chaque niveau du vinyle
  if (process.env.WORKOS_CAPTURE)
    gerer('debug:musique', (secondes: number, lecture: boolean) => {
      musiqueSecondes = secondes
      majEtat({ musiqueSecondes, morceau: { titre: 'Lofi pour créer', artiste: 'Test', app: 'Spotify', lecture } })
    })
  gerer('media', async (a: 'play' | 'next' | 'prev') => {
    noterMusique(`touche média « ${a} » (bouton de WorkOS)`)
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
    // WorkOS s'est arrêté brutalement en mode nuit la dernière fois : on remet les vraies couleurs
    if (kvLire('gammaModifie', false)) definirGamma(1, 1, 1).then(() => kvEcrire('gammaModifie', false)).catch(() => {})
    process.on('exit', () => kvLire('gammaModifie', false) && gammaNormalSynchrone())
    void app
    bus.on('fenetre-active', (f: InfoFenetre) => {
      if (etatPartage().morceau?.lecture || etatPartage().morceau) noterMusique(`premier plan : ${f.exe} « ${(f.titre || '').slice(0, 60)} »`)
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
    compterMusique()
    // mode nuit : suit l'heure, ton bouton et l'intensité choisie (vérifié toutes les 2 s)
    if (compteurSecondes % 2 === 0) majFiltreNuit(fenetreCourante())
    if (compteurSecondes % 20 === 0) tickFinDeJournee()
  },
  verrouEcran(v) {
    definirEcranVerrouille(v)
  },
  arreter() {
    if (transition) clearInterval(transition)
    if (kvLire('gammaModifie', false)) {
      gammaNormalSynchrone()
      kvEcrire('gammaModifie', false)
    }
  }
})

