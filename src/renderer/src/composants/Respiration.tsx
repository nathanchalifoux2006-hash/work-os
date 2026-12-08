// Respiration guidée d'une minute : une bulle de verre qui gonfle (inspire 4 s) et se dégonfle (expire 6 s).

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Modale } from './Modale'
import { jouer } from '../lib/sons'

const CYCLE = 10 // secondes
const TOTAL = 60

export function Respiration({ fermer }: { fermer: () => void }) {
  const [t, setT] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setT((x) => x + 1), 1000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    if (t >= TOTAL) {
      jouer('cloche')
      const id = setTimeout(fermer, 1500)
      return () => clearTimeout(id)
    }
  }, [t])
  const dansCycle = t % CYCLE
  const inspire = dansCycle < 4

  return (
    <Modale titre="Respiration guidée" fermer={fermer} largeur={440}>
      <div className="flex flex-col items-center gap-5 py-4">
        <div className="relative w-[240px] h-[240px] flex items-center justify-center">
          <motion.div
            className="verre absolute rounded-full"
            style={{ width: 240, height: 240, background: 'radial-gradient(circle at 35% 30%, rgba(255,255,255,.95), rgba(169,196,255,.55) 55%, rgba(139,92,246,.35))' }}
            animate={{ scale: [0.55, 1, 1, 0.55] }}
            transition={{ duration: CYCLE, times: [0, 0.4, 0.4, 1], repeat: Infinity, ease: 'easeInOut' }}
          />
          <span className="relative text-[20px] font-semibold" aria-live="polite">
            {t >= TOTAL ? 'Bravo' : inspire ? 'Inspire…' : 'Expire…'}
          </span>
        </div>
        <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
          {Math.max(0, TOTAL - t)} s · suis la bulle, sans forcer
        </span>
      </div>
    </Modale>
  )
}
