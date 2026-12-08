import type { Onglet } from '../lib/store'

// Les autres onglets sont ajoutés phase après phase.
export function Pages({ onglet }: { onglet: Onglet }) {
  return (
    <div className="text-[15px]" style={{ color: 'var(--texte2)' }}>
      Onglet « {onglet} » : bientôt.
    </div>
  )
}
