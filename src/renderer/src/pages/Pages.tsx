import type { Onglet } from '../lib/store'
import { Projets } from './Projets'
import { Tutos } from './Tutos'

export function Pages({ onglet }: { onglet: Onglet }) {
  if (onglet === 'projets') return <Projets />
  if (onglet === 'tutos') return <Tutos />
  if (onglet === 'navigateur') return null // toujours monté à part (voir App)
  return (
    <div className="text-[15px]" style={{ color: 'var(--texte2)' }}>
      Onglet « {onglet} » : bientôt.
    </div>
  )
}
