import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { jouer } from '../lib/sons'

/**
 * Animation de démarrage (≈ 2,6 s) : les lettres de « WorkOS » se tracent en trait lumineux,
 * se remplissent puis s'illuminent doucement sur fond de verre dépoli. Un clic ou une touche la passe.
 */
export function Intro({ fin }: { fin: () => void }) {
  const fini = useRef(false)
  const terminer = () => {
    if (fini.current) return
    fini.current = true
    fin()
  }

  useEffect(() => {
    jouer('demarrage')
    const t = setTimeout(terminer, 2700)
    const k = () => terminer()
    window.addEventListener('keydown', k)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', k)
    }
  }, [])

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center cursor-pointer"
      onClick={terminer}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
      transition={{ duration: 0.5 }}
      style={{ backdropFilter: 'blur(40px) saturate(180%)', background: 'rgba(238,241,247,.55)' }}
      role="button"
      aria-label="Passer l'animation"
    >
      <style>{`
        .trait { stroke-dasharray: 900; stroke-dashoffset: 900; fill-opacity: 0;
          animation: tracer 1.35s cubic-bezier(.6,.05,.3,1) .15s forwards, remplir .7s ease 1.3s forwards, briller 1.2s ease 1.7s forwards; }
        @keyframes tracer { to { stroke-dashoffset: 0 } }
        @keyframes remplir { to { fill-opacity: 1 } }
        @keyframes briller { 0% { filter: drop-shadow(0 0 0 rgba(76,130,255,0)) } 50% { filter: drop-shadow(0 0 18px rgba(76,130,255,.65)) } 100% { filter: drop-shadow(0 0 8px rgba(47,107,255,.35)) } }
        .sous { opacity: 0; animation: monter .6s ease 1.8s forwards }
      `}</style>
      <div className="flex flex-col items-center gap-3">
        <svg width="560" height="150" viewBox="0 0 560 150" aria-label="WorkOS">
          <defs>
            <linearGradient id="degrade" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#5B9BFF" />
              <stop offset="1" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <text
            className="trait"
            x="50%"
            y="108"
            textAnchor="middle"
            fontFamily="Inter, system-ui, sans-serif"
            fontWeight="700"
            fontSize="118"
            letterSpacing="-5"
            fill="url(#degrade)"
            stroke="url(#degrade)"
            strokeWidth="2.2"
          >
            WorkOS
          </text>
        </svg>
        <div className="sous text-[15px]" style={{ color: 'var(--texte2)' }}>
          Ton espace de création
        </div>
      </div>
    </motion.div>
  )
}
