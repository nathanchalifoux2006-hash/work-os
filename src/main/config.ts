// Lecture et écriture des fichiers JSON de config/.

import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, renameSync } from 'fs'
import { dossierConfig } from './chemins'

const cache = new Map<string, any>()

export function lireConfig<T = any>(nom: string, defaut: T = {} as T): T {
  if (cache.has(nom)) return cache.get(nom)
  const f = join(dossierConfig(), nom + '.json')
  let val: any = defaut
  try {
    if (existsSync(f)) {
      const txt = readFileSync(f, 'utf8').replace(/^﻿/, '')
      val = JSON.parse(txt)
    }
  } catch (e) {
    console.error(`[config] ${nom}.json illisible, valeurs par défaut utilisées :`, (e as Error).message)
  }
  cache.set(nom, val)
  return val
}

export function ecrireConfig(nom: string, valeur: any) {
  const f = join(dossierConfig(), nom + '.json')
  const tmp = f + '.tmp'
  writeFileSync(tmp, JSON.stringify(valeur, null, 2) + '\n', 'utf8')
  renameSync(tmp, f)
  cache.set(nom, valeur)
}

export function viderCacheConfig() {
  cache.clear()
}

/** Fusion profonde simple (objets seulement), pour les réglages par-dessus les valeurs par défaut. */
export function fusionner<T>(base: T, ajout: any): T {
  if (!ajout || typeof ajout !== 'object' || Array.isArray(ajout)) return (ajout ?? base) as T
  const res: any = Array.isArray(base) ? [...(base as any)] : { ...(base as any) }
  for (const [k, v] of Object.entries(ajout)) {
    const b = (base as any)?.[k]
    res[k] = b && typeof b === 'object' && !Array.isArray(b) && v && typeof v === 'object' && !Array.isArray(v) ? fusionner(b, v) : v
  }
  return res
}
