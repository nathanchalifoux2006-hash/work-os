// Chargement partagé de la liste des projets.

import { useEffect, useSyncExternalStore } from 'react'
import { api } from './api'
import { toast } from './store'
import { jouer } from './sons'
import { annoncerLancement } from '../composants/Lancement'
import type { Projet } from '../../../shared/types'

let projets: Projet[] = []
const abonnes = new Set<() => void>()

export async function rechargerProjets() {
  const r = await api('projets:liste').catch(() => null)
  if (r) {
    projets = r
    abonnes.forEach((f) => f())
  }
  return projets
}

export function useProjets(): Projet[] {
  useEffect(() => {
    rechargerProjets()
  }, [])
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f)
      return () => abonnes.delete(f)
    },
    () => projets
  )
}

export async function lancerProjet(p: Projet, fichier?: string) {
  jouer('pop')
  if (p.logiciel || p.fichiers.some((f) => /\.(uproject|uefnproject)$/i.test(f))) annoncerLancement(p.logiciel ?? (p.fichiers.some((f) => /\.uefnproject$/i.test(f)) ? 'uefn' : 'unreal'))
  const r = await api('projets:lancer', p.id, fichier).catch((e: Error) => ({ ok: false, raison: e.message }))
  if (r && !r.ok) toast(r.raison ?? 'Impossible de lancer', 'erreur')

}

export const COULEURS_PROJET = ['#2F6BFF', '#0E9AAE', '#F2701F', '#E8364F', '#8B5CF6', '#E0408F', '#1F9D55', '#C98A00', '#5B6B86']

export function pourcentage(p: Projet) {
  return p.tachesTotal ? Math.round((p.tachesFaites / p.tachesTotal) * 100) : 0
}
