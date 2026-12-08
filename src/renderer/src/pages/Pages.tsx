import type { Onglet } from '../lib/store'
import { Projets } from './Projets'

export function Pages({ onglet }: { onglet: Onglet }) {
  if (onglet === 'projets') return <Projets />
  return (
    <div className="text-[15px]" style={{ color: 'var(--texte2)' }}>
      Onglet « {onglet} » : bientôt.
    </div>
  )
}
