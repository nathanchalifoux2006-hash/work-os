// Animation de fermeture (~2 s) : l'écran se givre, les lettres « WorkOS » se dé-tracent, « À bientôt », puis fondu.

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { jouer } from '../lib/sons'
import { useMagasin } from '../lib/store'

export function Fermeture({ fin }: { fin: () => void }) {
  const prenom = useMagasin((e) => e.reglages.prenom ?? 'Nathan')
  useEffect(() => {
    jouer('fermeture')
    const t = setTimeout(fin, 2200)
    return () => clearTimeout(t)
  }, [])

  return (
    <motion.div className="fixed inset-0 z-[200] flex items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} style={{ backdropFilter: 'blur(40px) saturate(160%)', background: 'rgba(238,241,247,.55)' }}>
      <style>{`
        .detrace { stroke-dasharray: 900; stroke-dashoffset: 0; fill-opacity: 1;
          animation: vider .45s ease .2s forwards, effacer 1.1s cubic-bezier(.6,.05,.3,1) .55s forwards; }
        @keyframes vider { to { fill-opacity: 0 } }
        @keyframes effacer { to { stroke-dashoffset: 900; opacity: .2 } }
      `}</style>
      <motion.div className="flex flex-col items-center gap-3" initial={{ scale: 1 }} animate={{ scale: 0.92 }} transition={{ duration: 2, ease: 'easeIn' }}>
        <svg width="560" height="150" viewBox="0 0 560 150" aria-label="WorkOS">
          <defs>
            <linearGradient id="degradeF" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#5B9BFF" />
              <stop offset="1" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <text className="detrace" x="50%" y="108" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight="700" fontSize="118" letterSpacing="-5" fill="url(#degradeF)" stroke="url(#degradeF)" strokeWidth="2.2">
            WorkOS
          </text>
        </svg>
        <motion.span className="text-[18px] font-medium" style={{ color: 'var(--texte2)' }} initial={{ opacity: 0, y: 6 }} animate={{ opacity: [0, 1, 1, 0], y: 0 }} transition={{ duration: 1.9, times: [0, 0.25, 0.75, 1] }}>
          À bientôt, {prenom}. Beau travail aujourd’hui.
        </motion.span>
      </motion.div>
      <motion.div className="absolute inset-0 pointer-events-none" style={{ background: '#0F1424' }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.92] }} transition={{ duration: 2.1, times: [0, 0.75, 1] }} />
    </motion.div>
  )
}
