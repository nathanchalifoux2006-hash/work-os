// Réglages : valeurs de config/reglages.json + modifications faites dans l'app (stockées en base).

import { lireConfig, fusionner } from './config'
import { kvLire, kvEcrire } from './db'
import type { Reglages } from '../shared/types'

export function reglages(): Reglages {
  return fusionner(lireConfig<Reglages>('reglages'), kvLire('reglages', {}))
}

export function modifierReglages(partiel: Reglages): Reglages {
  const actuel = kvLire<Reglages>('reglages', {})
  kvEcrire('reglages', fusionner(actuel, partiel))
  return reglages()
}
