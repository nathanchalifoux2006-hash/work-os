// Score Focus, niveaux et séries.

import type { Niveau } from '../../shared/types'

export interface ReglesScore {
  bonusParPomodoro: number
  bonusMax: number
}

/**
 * Score Focus du jour (0 à 100).
 * = part du temps de session passée dans les logiciels de création (et le navigateur sur des tutos),
 * + un petit bonus par pomodoro terminé, plafonné.
 */
export function scoreFocus(secondesCreation: number, secondesSession: number, pomodoros: number, r: ReglesScore): number {
  if (secondesSession <= 0) return 0
  const base = Math.min(1, secondesCreation / secondesSession) * 100
  const bonus = Math.min(r.bonusMax, pomodoros * r.bonusParPomodoro)
  return Math.max(0, Math.min(100, Math.round(base + bonus)))
}

export function couleurScore(score: number, seuilVert = 67, seuilJaune = 34): 'vert' | 'jaune' | 'rouge' {
  if (score >= seuilVert) return 'vert'
  if (score >= seuilJaune) return 'jaune'
  return 'rouge'
}

export const TITRES = [
  'Apprenti',
  'Apprenti curieux',
  'Bricoleur',
  'Artisan',
  'Artisan habile',
  'Créateur',
  'Créateur confirmé',
  'Maître artisan',
  'Virtuose',
  'Grand maître',
  'Légende'
]

/** XP nécessaire pour atteindre le niveau n (niveau 1 = 0 XP). Courbe douce : 300, 700, 1200, … */
export function xpPourNiveau(n: number): number {
  if (n <= 1) return 0
  let total = 0
  for (let i = 1; i < n; i++) total += 200 + i * 100
  return total
}

export function niveauDepuisXp(xp: number): Niveau {
  let n = 1
  while (xpPourNiveau(n + 1) <= xp) n++
  const titre = TITRES[Math.min(TITRES.length - 1, Math.floor((n - 1) / 2))]
  return { niveau: n, titre, xp, xpNiveau: xpPourNiveau(n), xpSuivant: xpPourNiveau(n + 1) }
}

/** XP gagnée : 1 XP par minute de création, 25 par pomodoro, 10 par tâche cochée. */
export const XP = {
  parMinuteCreation: 1,
  parPomodoro: 25,
  parTache: 10,
  projetTermine: 200
}

export function jourLocal(d: Date | number = new Date()): string {
  const x = typeof d === 'number' ? new Date(d) : d
  const m = String(x.getMonth() + 1).padStart(2, '0')
  const j = String(x.getDate()).padStart(2, '0')
  return `${x.getFullYear()}-${m}-${j}`
}

export function jourPrecedent(jour: string): string {
  const [a, m, j] = jour.split('-').map(Number)
  return jourLocal(new Date(a, m - 1, j - 1, 12))
}

/**
 * Série : nombre de jours d'affilée (jusqu'à aujourd'hui, ou hier si aujourd'hui n'est pas encore validé)
 * où le temps de création dépasse le seuil. Renvoie aussi le record.
 */
export function calculerSerie(jours: Record<string, number>, aujourdhui: string, seuilSecondes: number): { serie: number; record: number } {
  const valides = new Set(Object.entries(jours).filter(([, s]) => s >= seuilSecondes).map(([j]) => j))
  let serie = 0
  let j = valides.has(aujourdhui) ? aujourdhui : jourPrecedent(aujourdhui)
  while (valides.has(j)) {
    serie++
    j = jourPrecedent(j)
  }
  // record : plus longue suite de jours consécutifs
  const tries = [...valides].sort()
  let record = 0
  let cour = 0
  let prec: string | null = null
  for (const d of tries) {
    cour = prec && jourPrecedent(d) === prec ? cour + 1 : 1
    record = Math.max(record, cour)
    prec = d
  }
  return { serie, record: Math.max(record, serie) }
}

export function formatDuree(secondes: number): string {
  const h = Math.floor(secondes / 3600)
  const m = Math.floor((secondes % 3600) / 60)
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')}`
  return `${m} min`
}
