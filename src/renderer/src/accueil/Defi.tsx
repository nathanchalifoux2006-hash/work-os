// Défis du jour (accueil) : un défi général + des défis tirés de tes projets.

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { api, ecouter } from '../lib/api'
import type { Defi } from '../../../shared/types'

export function DefiDuJour() {
  const [defis, setDefis] = useState<Defi[]>([])
  const [yeux, setYeux] = useState<number | null>(null)

  useEffect(() => {
    const charger = () => {
      api('stats:defis').then((d) => d && setDefis(d)).catch(() => {})
      api('bienetre:prochainYeux').then(setYeux).catch(() => {})
    }
    charger()
    const t = setInterval(charger, 30_000)
    const off = ecouter('defi-reussi', () => charger())
    return () => {
      clearInterval(t)
      off()
    }
  }, [])

  if (!defis.length) return null
  return (
    <Verre as="section" rayon={28} className="flex flex-col gap-4" style={{ padding: '18px 20px' }}>
      <h2 className="m-0 text-[17px] font-bold">Défis du jour</h2>
      {defis.map((d) => {
        const segments = d.objectif <= 6 ? d.objectif : 4
        const parSeg = d.objectif / segments
        return (
          <div key={d.id} className="flex flex-col gap-2">
            <div className="flex justify-between items-start gap-2">
              <span className="text-[14px] leading-snug flex items-start gap-2" style={{ textDecoration: d.reussi ? 'line-through' : 'none', color: d.reussi ? 'var(--texte2)' : 'var(--texte)' }}>
                {d.projet && <Icone nom="dossier" taille={14} couleur="var(--accent)" className="mt-[3px] flex-none" />}
                {d.texte}
              </span>
              <span className="flex-none text-[12px] font-semibold rounded-full px-[9px] py-[3px]" style={{ color: '#11845A', background: 'rgba(16,185,129,.14)' }}>
                {d.reussi ? '✓' : `+${d.xp} XP`}
              </span>
            </div>
            <div className="flex gap-[6px]">
              {Array.from({ length: segments }, (_, i) => {
                const rempli = Math.max(0, Math.min(1, (d.progression - i * parSeg) / parSeg))
                return (
                  <span key={i} className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--piste)' }}>
                    <motion.span className="block h-full rounded-full" style={{ background: '#10B981' }} initial={{ width: 0 }} animate={{ width: `${rempli * 100}%` }} transition={{ duration: 0.8, delay: i * 0.1 }} />
                  </span>
                )
              })}
            </div>
          </div>
        )
      })}
      {yeux !== null && (
        <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
          Pause des yeux dans {Math.max(1, Math.round(yeux / 60))} min · règle 20-20-20
        </span>
      )}
    </Verre>
  )
}
