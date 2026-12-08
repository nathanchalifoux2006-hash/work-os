// État partagé entre toutes les fenêtres (accueil, mini-barre, panneau IA) :
// session en cours, Pomodoro, morceau en cours, logiciel actif, pénalités YouTube.

import { BrowserWindow, Notification } from 'electron'
import { EventEmitter } from 'events'
import { bd, kvLire, kvEcrire, evenement } from './db'
import { reglages } from './reglages'
import { jourLocal } from './logique/score'
import type { EtatPartage, EtatPomodoro, ObjectifSession } from '../shared/types'

export const bus = new EventEmitter()

const etat: EtatPartage = {
  session: null,
  pomodoro: { phase: 'travail', enCours: false, restant: 25 * 60, total: 25 * 60, numero: 1, sur: 4, terminesAujourdhui: 0 },
  morceau: null,
  logicielActif: null,
  projetActifId: null,
  verrouillage: false,
  modeDev: false,
  youtubeBloqueJusqua: 0,
  sitesTemporaires: {},
  nuitActive: false
}

export function etatPartage(): EtatPartage {
  return etat
}

export function diffuser(canal: string, donnees?: any) {
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send(canal, donnees)
}

let envoiPrevu = false
export function majEtat(partiel: Partial<EtatPartage>) {
  Object.assign(etat, partiel)
  if (!envoiPrevu) {
    envoiPrevu = true
    setImmediate(() => {
      envoiPrevu = false
      diffuser('etat', etat)
    })
  }
}

export function initialiserEtat(opts: { verrouillage: boolean; modeDev: boolean }) {
  const p = reglages().pomodoro
  const jour = jourLocal()
  const n = (bd().prepare('SELECT COUNT(*) n FROM pomodoros WHERE jour = ?').get(jour) as { n: number }).n
  etat.pomodoro = { phase: 'travail', enCours: false, restant: p.travail * 60, total: p.travail * 60, numero: (n % p.sessionsAvantLonguePause) + 1, sur: p.sessionsAvantLonguePause, terminesAujourdhui: n }
  etat.verrouillage = opts.verrouillage
  etat.modeDev = opts.modeDev
  etat.youtubeBloqueJusqua = kvLire('youtubeBloqueJusqua', 0)
  // une session restée ouverte (plantage) est fermée proprement
  bd().prepare('UPDATE sessions SET fin = COALESCE(fin, debut + secondes * 1000) WHERE fin IS NULL').run()
}

// ---------------- Session ----------------
export function demarrerSession(objectif: ObjectifSession | null) {
  if (etat.session) terminerSessionSansRecap()
  const debut = Date.now()
  const r = bd()
    .prepare('INSERT INTO sessions (debut, objectif, duree_visee, categorie, projet_id) VALUES (?, ?, ?, ?, ?)')
    .run(debut, objectif?.texte ?? '', objectif?.dureeVisee ?? null, objectif?.categorie ?? null, objectif?.projetId ?? null)
  majEtat({ session: { id: Number(r.lastInsertRowid), debut, objectif }, projetActifId: objectif?.projetId ?? etat.projetActifId })
  kvEcrire('dernierObjectif', objectif)
}

export function modifierObjectif(objectif: ObjectifSession | null) {
  if (!etat.session) return demarrerSession(objectif)
  bd()
    .prepare('UPDATE sessions SET objectif = ?, duree_visee = ?, categorie = ?, projet_id = ? WHERE id = ?')
    .run(objectif?.texte ?? '', objectif?.dureeVisee ?? null, objectif?.categorie ?? null, objectif?.projetId ?? null, etat.session.id)
  majEtat({ session: { ...etat.session, objectif }, projetActifId: objectif?.projetId ?? etat.projetActifId })
}

function terminerSessionSansRecap(resultat: string | null = null) {
  if (!etat.session) return
  bd().prepare('UPDATE sessions SET fin = ?, resultat = ? WHERE id = ?').run(Date.now(), resultat, etat.session.id)
  majEtat({ session: null })
}

export function terminerSession(resultat: string | null) {
  const s = etat.session
  terminerSessionSansRecap(resultat)
  if (s) bus.emit('session-terminee', s, resultat)
}

export function definirProjetActif(id: number | null) {
  majEtat({ projetActifId: id })
}

// ---------------- Pomodoro ----------------
function dureePhase(phase: EtatPomodoro['phase']): number {
  const p = reglages().pomodoro
  return (phase === 'travail' ? p.travail : phase === 'pause' ? p.pause : p.longuePause) * 60
}

export function pomodoroDemarrer() {
  majEtat({ pomodoro: { ...etat.pomodoro, enCours: true } })
  evenement(jourLocal(), 'pomodoro-demarre', { phase: etat.pomodoro.phase })
}

export function pomodoroPause() {
  majEtat({ pomodoro: { ...etat.pomodoro, enCours: false } })
}

export function pomodoroReinitialiser() {
  const total = dureePhase(etat.pomodoro.phase)
  majEtat({ pomodoro: { ...etat.pomodoro, enCours: false, restant: total, total } })
}

export function pomodoroPasser() {
  finDePhase(false)
}

function finDePhase(naturelle: boolean) {
  const p = etat.pomodoro
  const r = reglages().pomodoro
  let suivant: EtatPomodoro
  if (p.phase === 'travail') {
    let termines = p.terminesAujourdhui
    if (naturelle) {
      const jour = jourLocal()
      bd().prepare('INSERT INTO pomodoros (ts, jour, minutes, projet_id, sans_distraction) VALUES (?, ?, ?, ?, ?)').run(Date.now(), jour, Math.round(p.total / 60), etat.projetActifId, distractions < 60 ? 1 : 0)
      termines++
      // « sans distraction » = moins d'une minute passée hors des logiciels de création pendant le pomodoro
      bus.emit('pomodoro-termine', { sansDistraction: distractions < 60 })
    }
    const longue = p.numero >= r.sessionsAvantLonguePause
    const phase = longue ? 'longuePause' : 'pause'
    const total = dureePhase(phase)
    suivant = { ...p, phase, total, restant: total, enCours: naturelle, terminesAujourdhui: termines }
  } else {
    const numero = p.phase === 'longuePause' ? 1 : p.numero + 1
    const total = dureePhase('travail')
    suivant = { ...p, phase: 'travail', total, restant: total, numero, enCours: false }
  }
  distractions = 0
  majEtat({ pomodoro: { ...suivant, distraction: 0 } })
  diffuser('pomodoro-fin', { de: p.phase, vers: suivant.phase, naturelle })
  if (naturelle) {
    const titre = p.phase === 'travail' ? 'Pomodoro terminé, bravo !' : 'La pause est finie'
    const corps = p.phase === 'travail' ? (suivant.phase === 'longuePause' ? 'Longue pause : lève-toi, bois de l’eau.' : 'Petite pause : étire-toi, regarde au loin.') : 'Prêt pour la suite ? Lance le prochain pomodoro.'
    try {
      new Notification({ title: titre, body: corps, silent: true }).show()
    } catch {
      /* notifications indisponibles */
    }
  }
}

let distractions = 0
/** Appelé par le suivi quand je passe du temps hors des logiciels de création pendant un pomodoro. */
export function noterDistraction() {
  if (etat.pomodoro.enCours && etat.pomodoro.phase === 'travail') distractions++
}

export function tickPomodoro() {
  const p = etat.pomodoro
  if (!p.enCours) return
  const restant = p.restant - 1
  if (restant <= 0) finDePhase(true)
  else majEtat({ pomodoro: { ...p, restant, distraction: p.phase === 'travail' ? distractions : 0 } })
}
