import type { Onglet } from '../lib/store'
import { Projets } from './Projets'
import { Tutos } from './Tutos'
import { Stats } from './Stats'
import { Reglages } from './Reglages'
import { Fichiers } from './Fichiers'
import { Moniteur } from './Moniteur'

export function Pages({ onglet }: { onglet: Onglet }) {
  if (onglet === 'projets') return <Projets />
  if (onglet === 'tutos') return <Tutos />
  if (onglet === 'stats') return <Stats />
  if (onglet === 'reglages') return <Reglages />
  if (onglet === 'fichiers') return <Fichiers />
  if (onglet === 'moniteur') return <Moniteur />
  return null // le navigateur est toujours monté à part (voir App)
}
