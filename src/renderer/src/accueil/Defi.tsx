// Défi du jour (accueil) avec rappel de la prochaine pause des yeux.

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Verre } from '../composants/Verre'
import { api, ecouter } from '../lib/api'
import type { Defi } from '../../../shared/types'

export function DefiDuJour() {
  const [d, setD] = useState<Defi | null>(null)
  const [yeux, setYeux] = useState<number | null>(null)

  useEffect(() => {
    const charger = () => {
      api('stats:defi').then(setD).catch(() => {})
      api('bienetre:prochainYeux').then(setYeux).catch(() => {})
    }
    charger()
    const t = setInterval(charger, 30_000)
    const off = ecouter('defi-reussi', (x) => setD(x))
    return () => {
      clearInterval(t)
      off()
    }
  }, [])

  if (!d) return null
  const segments = d.objectif <= 6 ? d.objectif : 4
  const parSeg = d.objectif / segments
  return (
    <Verre as="section" rayon={28} className="flex flex-col gap-[10px]" style={{ padding: '18px 20px' }}>
      <div className="flex justify-between items-center">
        <h2 className="m-0 text-[17px] font-bold">Défi du jour</h2>
        <span className="text-[13px] font-semibold rounded-full px-[10px] py-1" style={{ color: '#11845A', background: 'rgba(16,185,129,.14)' }}>
          {d.reussi ? '✓ Réussi' : `+${d.xp} XP`}
        </span>
      </div>
      <span className="text-[15px]">{d.texte}</span>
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
      {yeux !== null && (
        <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
          Pause des yeux dans {Math.max(1, Math.round(yeux / 60))} min · règle 20-20-20
        </span>
      )}
    </Verre>
  )
}
