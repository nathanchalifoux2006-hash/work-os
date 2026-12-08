// Phase 5 : statistiques, score Focus, XP et niveaux, défi du jour, séries, badges, récap de session, export CSV.

import { BrowserWindow, dialog } from 'electron'
import { writeFileSync } from 'fs'
import { bd, kvLire, kvEcrire, evenement } from './db'
import { bus, diffuser, etatPartage } from './etat'
import { reglages } from './reglages'
import { gerer } from './ipc'
import { modules } from './modules'
import { resultatScan } from './detection'
import { vider, fermerSegment } from './suivi'
import { lireConfig } from './config'
import { scoreFocus, couleurScore, niveauDepuisXp, calculerSerie, jourLocal, jourPrecedent, XP } from './logique/score'
import type { Badge, Defi, Stats, RecapSession, Session } from '../shared/types'

const q = <T = any>(sql: string, ...a: any[]) => bd().prepare(sql).all(...a) as T[]
const q1 = <T = any>(sql: string, ...a: any[]) => bd().prepare(sql).get(...a) as T

function secondes(jour: string, type: string, cle?: string): number {
  return cle
    ? (q1<{ s: number }>('SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE jour = ? AND type = ? AND cle = ?', jour, type, cle)?.s ?? 0)
    : (q1<{ s: number }>('SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE jour = ? AND type = ?', jour, type)?.s ?? 0)
}

function pomodorosJour(jour: string, sansDistraction = false) {
  return q1<{ n: number }>(`SELECT COUNT(*) n FROM pomodoros WHERE jour = ? ${sansDistraction ? 'AND sans_distraction = 1' : ''}`, jour).n
}

function totalXp(depuis?: number) {
  return depuis ? q1<{ s: number }>('SELECT COALESCE(SUM(montant),0) s FROM xp WHERE ts >= ?', depuis).s : q1<{ s: number }>('SELECT COALESCE(SUM(montant),0) s FROM xp').s
}

export function score(jour = jourLocal()) {
  const r = reglages().scoreFocus ?? {}
  return scoreFocus(secondes(jour, 'creation'), secondes(jour, 'session'), pomodorosJour(jour), { bonusParPomodoro: r.bonusParPomodoro ?? 2, bonusMax: r.bonusMax ?? 10 })
}

function joursCreation(): Record<string, number> {
  const o: Record<string, number> = {}
  for (const r of q<{ jour: string; s: number }>("SELECT jour, SUM(secondes) s FROM suivi WHERE type = 'creation' GROUP BY jour")) o[r.jour] = r.s
  return o
}

export function serie() {
  vider()
  return calculerSerie(joursCreation(), jourLocal(), (reglages().serieSeuilMinutes ?? 60) * 60)
}

// ---------------- XP et niveaux ----------------
export function ajouterXp(montant: number, raison: string) {
  if (montant <= 0) return
  const avant = niveauDepuisXp(totalXp())
  bd().prepare('INSERT INTO xp (ts, jour, montant, raison) VALUES (?, ?, ?, ?)').run(Date.now(), jourLocal(), montant, raison)
  const apres = niveauDepuisXp(totalXp())
  diffuser('xp', { montant, raison })
  if (apres.niveau > avant.niveau) {
    evenement(jourLocal(), 'niveau', apres)
    diffuser('niveau', apres)
  }
}

// ---------------- Défi du jour ----------------
interface ModeleDefi {
  id: string
  texte: (o: number) => string
  xp: number
  objectif: (moyenne: number) => number
  mesure: (jour: string) => number
}

const DEFIS: ModeleDefi[] = [
  { id: 'pomodoros-calmes', texte: (o) => `${o} pomodoros sans distraction`, xp: 150, objectif: (m) => (m > 7200 ? 4 : 3), mesure: (j) => pomodorosJour(j, true) },
  { id: 'creation', texte: (o) => `${Math.round(o / 360) / 10} h de création`, xp: 120, objectif: (m) => Math.min(4 * 3600, Math.max(1800, Math.round((m * 1.15) / 900) * 900 || 3600)), mesure: (j) => secondes(j, 'creation') },
  { id: 'taches', texte: (o) => `Cocher ${o} tâches de tes projets`, xp: 100, objectif: () => 3, mesure: (j) => q1<{ n: number }>("SELECT COUNT(*) n FROM taches WHERE fait = 1 AND fait_ts >= ?", debutJour(j)).n },
  { id: 'pomodoros', texte: (o) => `Terminer ${o} pomodoros`, xp: 130, objectif: (m) => (m > 3 * 3600 ? 5 : 4), mesure: (j) => pomodorosJour(j) },
  { id: 'projet', texte: (o) => `${Math.round(o / 60)} min sur un projet`, xp: 90, objectif: () => 45 * 60, mesure: (j) => secondes(j, 'projet') },
  { id: 'focus', texte: () => `Score Focus de 75 % avec au moins 1 h de création`, xp: 150, objectif: () => 100, mesure: (j) => Math.round(Math.min(1, score(j) / 75) * Math.min(1, secondes(j, 'creation') / 3600) * 100) }
]

function debutJour(j: string) {
  const [a, m, d] = j.split('-').map(Number)
  return new Date(a, m - 1, d).getTime()
}

function moyenneCreation7j() {
  let total = 0
  let j = jourLocal()
  for (let i = 0; i < 7; i++) {
    j = jourPrecedent(j)
    total += secondes(j, 'creation')
  }
  return total / 7
}

export function defiDuJour(jour = jourLocal()): Defi {
  let choix = kvLire<{ jour: string; id: string; objectif: number } | null>('defi', null)
  if (!choix || choix.jour !== jour) {
    const n = Number(jour.replace(/-/g, ''))
    const modele = DEFIS[(n * 7 + 3) % DEFIS.length]
    choix = { jour, id: modele.id, objectif: modele.objectif(moyenneCreation7j()) }
    kvEcrire('defi', choix)
  }
  const m = DEFIS.find((d) => d.id === choix!.id) ?? DEFIS[0]
  const progression = m.mesure(jour)
  const reussi = kvLire<string[]>('defisReussis', []).includes(jour)
  return { id: m.id, texte: m.texte(choix.objectif), xp: m.xp, progression: Math.min(progression, choix.objectif), objectif: choix.objectif, reussi }
}

function verifierDefi() {
  const d = defiDuJour()
  if (d.reussi || d.progression < d.objectif) return
  const jour = jourLocal()
  kvEcrire('defisReussis', [...kvLire<string[]>('defisReussis', []), jour])
  ajouterXp(d.xp, 'Défi du jour : ' + d.texte)
  evenement(jour, 'defi-reussi', d)
  diffuser('defi-reussi', { ...d, reussi: true })
}

// ---------------- Badges ----------------
interface ModeleBadge {
  id: string
  nom: string
  description: string
  icone: string
  test: () => boolean
}

const appSecondes = (id: string) => q1<{ s: number }>("SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE type = 'app' AND cle = ?", id).s
const creationTotale = () => q1<{ s: number }>("SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE type = 'creation'").s

const BADGES: ModeleBadge[] = [
  { id: 'premiere-session', nom: 'Premier pas', description: 'Commencer ta première session', icone: 'cible', test: () => q1('SELECT COUNT(*) n FROM sessions').n > 0 },
  { id: 'premier-pomodoro', nom: 'Tomate', description: 'Terminer ton premier pomodoro', icone: 'horloge', test: () => q1('SELECT COUNT(*) n FROM pomodoros').n >= 1 },
  { id: 'heure-unreal', nom: 'Architecte irréel', description: 'Ta première heure sur Unreal Engine', icone: 'manette', test: () => appSecondes('unreal') >= 3600 },
  { id: 'heure-uefn', nom: 'Bâtisseur d’îles', description: 'Ta première heure sur UEFN', icone: 'manette', test: () => appSecondes('uefn') >= 3600 },
  { id: 'heure-blender', nom: 'Sculpteur', description: 'Ta première heure sur Blender', icone: 'cube', test: () => appSecondes('blender') >= 3600 },
  { id: 'pomodoros-10-jour', nom: 'Marathon', description: '10 pomodoros dans une journée', icone: 'eclair', test: () => (q1('SELECT MAX(n) m FROM (SELECT COUNT(*) n FROM pomodoros GROUP BY jour)')?.m ?? 0) >= 10 },
  { id: 'pomodoros-100', nom: 'Potager', description: '100 pomodoros au total', icone: 'horloge', test: () => q1('SELECT COUNT(*) n FROM pomodoros').n >= 100 },
  { id: 'serie-3', nom: 'Lancé', description: 'Série de 3 jours', icone: 'flamme', test: () => serieCache.record >= 3 },
  { id: 'serie-7', nom: 'Semaine en feu', description: 'Série de 7 jours', icone: 'flamme', test: () => serieCache.record >= 7 },
  { id: 'serie-30', nom: 'Inarrêtable', description: 'Série de 30 jours', icone: 'flamme', test: () => serieCache.record >= 30 },
  { id: 'heures-10', nom: 'Apprenti assidu', description: '10 h de création', icone: 'trophee', test: () => creationTotale() >= 10 * 3600 },
  { id: 'heures-100', nom: 'Centurion', description: '100 h de création', icone: 'trophee', test: () => creationTotale() >= 100 * 3600 },
  { id: 'heures-500', nom: 'Légende de l’atelier', description: '500 h de création', icone: 'trophee', test: () => creationTotale() >= 500 * 3600 },
  { id: 'premier-projet', nom: 'Chef de projet', description: 'Créer ton premier projet', icone: 'dossier', test: () => q1('SELECT COUNT(*) n FROM projets').n >= 1 },
  { id: 'projet-termine', nom: 'Mission accomplie', description: 'Finir un projet à 100 %', icone: 'coche', test: () => kvLire<number[]>('projetsTermines', []).length >= 1 },
  { id: 'taches-50', nom: 'Coche-tout', description: 'Cocher 50 tâches', icone: 'coche', test: () => q1('SELECT COUNT(*) n FROM taches WHERE fait = 1').n >= 50 },
  { id: 'leve-tot', nom: 'Lève-tôt', description: '30 min de création avant 8 h', icone: 'soleil', test: () => (q1("SELECT MAX(secondes) m FROM suivi WHERE type = 'moment' AND cle = 'matin'")?.m ?? 0) >= 1800 },
  { id: 'objectif-atteint', nom: 'Dans le mille', description: 'Atteindre l’objectif d’une session', icone: 'cible', test: () => q1("SELECT COUNT(*) n FROM sessions WHERE resultat = 'oui'").n >= 1 },
  { id: 'focus-90', nom: 'Laser', description: 'Score Focus de 90 % sur une journée d’au moins 2 h', icone: 'eclair', test: () => focusMax >= 90 },
  { id: 'tutos-5h', nom: 'Élève studieux', description: '5 h de tutos regardés', icone: 'youtube', test: () => q1('SELECT COALESCE(SUM(secondes),0) s FROM tutos').s >= 5 * 3600 },
  { id: 'touche-a-tout', nom: 'Touche-à-tout', description: '5 logiciels différents dans une journée', icone: 'calques', test: () => (q1("SELECT MAX(n) m FROM (SELECT COUNT(DISTINCT cle) n FROM suivi WHERE type = 'app' AND secondes >= 300 GROUP BY jour)")?.m ?? 0) >= 5 },
  { id: 'premier-defi', nom: 'Défi relevé', description: 'Réussir un défi du jour', icone: 'etincelle', test: () => kvLire<string[]>('defisReussis', []).length >= 1 },
  { id: 'defis-10', nom: 'Chasseur de défis', description: 'Réussir 10 défis du jour', icone: 'etincelle', test: () => kvLire<string[]>('defisReussis', []).length >= 10 }
]

let serieCache = { serie: 0, record: 0 }
let focusMax = 0

export function verifierBadges() {
  serieCache = serie()
  const jour = jourLocal()
  if (secondes(jour, 'creation') >= 7200) focusMax = Math.max(focusMax, score(jour))
  const obtenus = new Set(q<{ id: string }>('SELECT id FROM badges').map((b) => b.id))
  for (const b of BADGES) {
    if (obtenus.has(b.id)) continue
    let ok = false
    try {
      ok = b.test()
    } catch {
      ok = false
    }
    if (ok) {
      bd().prepare('INSERT OR IGNORE INTO badges (id, ts) VALUES (?, ?)').run(b.id, Date.now())
      evenement(jour, 'badge', { id: b.id })
      ajouterXp(50, 'Badge : ' + b.nom)
      diffuser('badge', { id: b.id, nom: b.nom, description: b.description, icone: b.icone })
    }
  }
}

function listeBadges(): Badge[] {
  const obtenus = new Map(q<{ id: string; ts: number }>('SELECT id, ts FROM badges').map((b) => [b.id, b.ts]))
  return BADGES.map((b) => ({ id: b.id, nom: b.nom, description: b.description, icone: b.icone, obtenu: obtenus.get(b.id) ?? null }))
}

// ---------------- Statistiques ----------------
function nomDe(type: string, cle: string): { nom: string; couleur: string } {
  const scan = resultatScan()
  const theme = lireConfig<any>('theme')
  if (type === 'app') {
    const l = scan?.logiciels.find((x) => x.id === cle)
    return { nom: l?.nom ?? cle, couleur: theme.categories?.[l?.categories[0] ?? ''] ?? '#5B6478' }
  }
  if (type === 'categorie') return { nom: scan?.categories.find((c) => c.id === cle)?.nom ?? cle, couleur: theme.categories?.[cle] ?? '#5B6478' }
  if (type === 'projet') {
    const p = q1<{ nom: string; couleur: string }>('SELECT nom, couleur FROM projets WHERE id = ?', Number(cle))
    return { nom: p?.nom ?? 'Projet supprimé', couleur: p?.couleur ?? '#5B6478' }
  }
  return { nom: cle, couleur: /youtube/.test(cle) ? '#FF0000' : '#2F6BFF' }
}

function repartition(type: string, depuis: string) {
  return q<{ cle: string; s: number }>('SELECT cle, SUM(secondes) s FROM suivi WHERE type = ? AND jour >= ? GROUP BY cle ORDER BY s DESC LIMIT 12', type, depuis).map((r) => ({ cle: r.cle, secondes: r.s, ...nomDe(type, r.cle) }))
}

function decalerJours(jour: string, n: number) {
  let j = jour
  for (let i = 0; i < n; i++) j = jourPrecedent(j)
  return j
}

export function statsCompletes(periode: 'jour' | 'semaine' | 'mois' = 'semaine'): Stats {
  vider()
  const jour = jourLocal()
  const depuis = periode === 'jour' ? jour : decalerJours(jour, periode === 'semaine' ? 6 : 29)
  const s = serie()
  const semaineJours = Array.from({ length: 7 }, (_, i) => decalerJours(jour, 6 - i)).map((j) => ({ jour: j, secondes: secondes(j, 'creation') }))
  const debutCal = decalerJours(jour, 7 * 26 - 1)
  const parJour = joursCreation()
  const calendrier = Array.from({ length: 7 * 26 }, (_, i) => decalerJours(jour, 7 * 26 - 1 - i)).map((j) => ({ jour: j, secondes: parJour[j] ?? 0 }))
  void debutCal
  return {
    aujourdhui: { jour, secondesCreation: secondes(jour, 'creation'), secondesSession: secondes(jour, 'session'), score: score(jour), pomodoros: pomodorosJour(jour), xp: q1('SELECT COALESCE(SUM(montant),0) s FROM xp WHERE jour = ?', jour).s },
    semaine: q1("SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE type = 'creation' AND jour >= ?", decalerJours(jour, 6)).s,
    mois: q1("SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE type = 'creation' AND jour >= ?", decalerJours(jour, 29)).s,
    parLogiciel: repartition('app', depuis),
    parCategorie: repartition('categorie', depuis),
    parProjet: repartition('projet', depuis),
    parSite: repartition('site', depuis),
    semaineJours,
    calendrier,
    serie: s.serie,
    record: s.record,
    niveau: niveauDepuisXp(totalXp()),
    badges: listeBadges(),
    historique: q('SELECT id, debut, fin, objectif, resultat, secondes duree FROM sessions ORDER BY debut DESC LIMIT 30'),
    defi: defiDuJour()
  }
}

export function resume() {
  vider()
  const jour = jourLocal()
  const r = reglages().scoreFocus ?? {}
  const sc = score(jour)
  const s = serie()
  const visee = etatPartage().session?.objectif?.dureeVisee
  return { score: sc, couleurScore: couleurScore(sc, r.seuilVert ?? 67, r.seuilJaune ?? 34), secondesCreation: secondes(jour, 'creation'), serie: s.serie, record: s.record, objectifMinutes: visee ?? 240 }
}

/** Récap d'une session : temps, logiciels utilisés (segments), pomodoros, score, XP. */
export function recapSession(s: Session): RecapSession {
  vider()
  const fin = Date.now()
  const segs = q<{ cle: string; s: number }>('SELECT cle, SUM(fin - debut) / 1000 s FROM segments WHERE debut >= ? AND creation = 1 GROUP BY cle ORDER BY s DESC LIMIT 8', s.debut)
  const scan = resultatScan()
  const logiciels = segs.map((x) => ({ nom: scan?.logiciels.find((l) => l.id === x.cle)?.nom ?? x.cle.replace(/^site:/, ''), secondes: Math.round(x.s) }))
  const total = q1<{ s: number }>('SELECT COALESCE(SUM(fin - debut),0) / 1000 s FROM segments WHERE debut >= ?', s.debut).s
  const creation = logiciels.reduce((a, b) => a + b.secondes, 0)
  const pomodoros = q1<{ n: number }>('SELECT COUNT(*) n FROM pomodoros WHERE ts >= ?', s.debut).n
  const r = reglages().scoreFocus ?? {}
  return {
    duree: Math.round((fin - s.debut) / 1000),
    logiciels,
    pomodoros,
    score: scoreFocus(creation, Math.max(total, creation), pomodoros, { bonusParPomodoro: r.bonusParPomodoro ?? 2, bonusMax: r.bonusMax ?? 10 }),
    xp: totalXp(s.debut),
    defiReussi: defiDuJour().reussi
  }
}

function exporterCsv() {
  vider()
  const w = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  const f = dialog.showSaveDialogSync(w, { title: 'Exporter le suivi du temps', defaultPath: `workos-suivi-${jourLocal()}.csv`, filters: [{ name: 'CSV', extensions: ['csv'] }] })
  if (!f) return null
  const lignes = q<{ jour: string; type: string; cle: string; secondes: number }>('SELECT jour, type, cle, secondes FROM suivi ORDER BY jour, type, cle')
  const esc = (v: any) => `"${String(v).replace(/"/g, '""')}"`
  const csv = ['jour;type;element;nom;minutes', ...lignes.map((l) => [l.jour, l.type, l.cle, nomDe(l.type, l.cle).nom, (l.secondes / 60).toFixed(1)].map(esc).join(';'))].join('\r\n')
  writeFileSync(f, '﻿' + csv, 'utf8')
  return f
}

export function enregistrerIpcStats() {
  gerer('stats:resume', () => resume())
  gerer('stats:completes', (p?: 'jour' | 'semaine' | 'mois') => statsCompletes(p))
  gerer('stats:defi', () => defiDuJour())
  gerer('stats:niveau', () => niveauDepuisXp(totalXp()))
  gerer('stats:journee', () => {
    fermerSegment() // inclut le morceau de temps en cours
    vider()
    const jour = jourLocal()
    return q('SELECT debut, fin, cle, categorie, creation FROM segments WHERE jour = ? ORDER BY debut', jour).map((s: any) => ({ ...s, nom: s.cle.startsWith('site:') ? s.cle.slice(5) : resultatScan()?.logiciels.find((l) => l.id === s.cle)?.nom ?? s.cle }))
  })
  gerer('stats:bilan', () => {
    const st = statsCompletes('jour')
    return { ...st.aujourdhui, defi: st.defi, serie: st.serie, niveau: st.niveau }
  })
  gerer('stats:export', () => exporterCsv())
  gerer('session:recap', () => {
    const s = etatPartage().session
    return s ? recapSession(s) : null
  })
}

modules.push({
  nom: 'stats',
  demarrer() {
    enregistrerIpcStats()
    bus.on('minute-creation', () => {
      ajouterXp(XP.parMinuteCreation, 'Création')
      if (Math.random() < 0.2) verifierDefi()
    })
    bus.on('pomodoro-termine', () => {
      ajouterXp(XP.parPomodoro, 'Pomodoro terminé')
      verifierDefi()
      verifierBadges()
    })
    bus.on('tache-cochee', () => {
      ajouterXp(XP.parTache, 'Tâche cochée')
      verifierDefi()
    })
    bus.on('projet-termine', () => {
      ajouterXp(XP.projetTermine, 'Projet terminé !')
      verifierBadges()
    })
    bus.on('session-terminee', () => verifierBadges())
    setTimeout(verifierBadges, 8000)
  },
  seconde() {
    if (++tic % 120 === 0) {
      verifierBadges()
      verifierDefi()
    }
  }
})

let tic = 0
