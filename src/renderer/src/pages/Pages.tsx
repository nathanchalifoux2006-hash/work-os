import type { Onglet } from '../lib/store'
import { Projets } from './Projets'
import { Tutos } from './Tutos'
import { Stats } from './Stats'
import { Reglages } from './Reglages'

export function Pages({ onglet }: { onglet: Onglet }) {
  if (onglet === 'projets') return <Projets />
  if (onglet === 'tutos') return <Tutos />
  if (onglet === 'stats') return <Stats />
  if (onglet === 'reglages') return <Reglages />
  return null // le navigateur est toujours monté à part (voir App)
}
