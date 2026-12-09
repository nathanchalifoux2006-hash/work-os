// Mémoire des sites analysés : WorkOS retient si un site est pour le travail ou le divertissement
// (décidé par l'analyse ou par toi), pour ne pas le réanalyser à chaque visite.
// Les sites « incertains » sont permis 2 h sans redemander ; tu peux les classer toi-même.

import { gerer } from './ipc'
import { kvLire, kvEcrire, evenement } from './db'
import { reglages } from './reglages'
import { jourLocal } from './logique/score'
import { classerDomaine, classerPage, type InfosPage, type Usage, type Verdict } from './logique/sites'

interface Memoire {
  usage: Exclude<Usage, 'incertain'>
  source: 'auto' | 'toi'
  raison: string
  ts: number
}

const incertains = new Map<string, number>() // domaine → permis jusqu'à

function hote(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return url.toLowerCase().replace(/^www\./, '')
  }
}

function memoire(): Record<string, Memoire> {
  return kvLire<Record<string, Memoire>>('sitesVerdicts', {})
}

export function analyseActive(): boolean {
  return reglages().analyseSites !== false
}

/** Ce que WorkOS sait déjà de cette adresse : ton choix, puis l'analyse retenue, puis les listes connues. */
export function verdictConnu(url: string): (Verdict & { source: 'auto' | 'toi' | 'liste' }) | null {
  const h = hote(url)
  const m = memoire()
  // le domaine exact d'abord, puis ses parents (ex. images.exemple.com → exemple.com)
  const parties = h.split('.')
  for (let i = 0; i < parties.length - 1; i++) {
    const d = parties.slice(i).join('.')
    if (m[d]) return { usage: m[d].usage, raison: m[d].source === 'toi' ? 'Classé par toi' : m[d].raison, source: m[d].source }
  }
  const l = classerDomaine(url)
  return l ? { ...l, source: 'liste' } : null
}

export function incertainPermis(url: string): boolean {
  const t = incertains.get(hote(url))
  return !!t && t > Date.now()
}

export function retenir(domaine: string, usage: Usage | null, source: 'auto' | 'toi', raison = '') {
  const d = hote(domaine)
  const m = { ...memoire() }
  if (usage === null) delete m[d]
  else if (usage === 'incertain') {
    delete m[d]
    incertains.set(d, Date.now() + 2 * 3600_000)
  } else m[d] = { usage, source, raison, ts: Date.now() }
  kvEcrire('sitesVerdicts', m)
}

/** Analyse le contenu d'une page et retient le résultat. */
export function analyserPage(infos: InfosPage): Verdict {
  const v = classerPage(infos)
  retenir(infos.url, v.usage, 'auto', v.raison)
  evenement(jourLocal(), 'site-analyse', { domaine: hote(infos.url), usage: v.usage, raison: v.raison })
  return v
}

export function enregistrerIpcAnalyse() {
  gerer('sites:verdicts', () =>
    Object.entries(memoire())
      .map(([domaine, m]) => ({ domaine, ...m }))
      .sort((a, b) => b.ts - a.ts)
  )
  gerer('sites:choisir', (domaine: string, usage: Usage | null) => {
    retenir(domaine, usage, 'toi', 'Classé par toi')
    evenement(jourLocal(), 'site-classe', { domaine: hote(domaine), usage })
    return true
  })
}
