// Alerte plein écran quand une appli de distraction passe devant (jeu, Netflix, TikTok…) : l'écran pulse en rouge,
// compte à rebours, « Je retourne travailler ». À la fin, WorkOS ferme l'appli et l'XP perdue tombe en rouge.

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api, ecouter } from './lib/api'
import { jouer } from './lib/sons'

export function AlerteAppli() {
  const p = new URLSearchParams(location.hash.split('?')[1])
  const nom = p.get('nom') ?? 'Cette appli'
  const raison = p.get('raison') ?? ''
  const total = Number(p.get('s') ?? 10)
  const xpPrevue = Number(p.get('xp') ?? 50)
  const [reste, setReste] = useState(total)
  const [fin, setFin] = useState<{ penalite: boolean; xp: number } | null>(null)

  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
    jouer('erreur')
    const debut = Date.now()
    const t = setInterval(() => {
      const r = Math.max(0, total - Math.floor((Date.now() - debut) / 1000))
      setReste((avant) => {
        if (r !== avant && r > 0 && r <= 3) jouer('tick')
        return r
      })
    }, 200)
    const off = ecouter('alerte-appli:fin', (d) => {
      clearInterval(t)
      setFin(d)
      jouer(d.penalite ? 'erreur' : 'coche')
    })
    return () => (clearInterval(t), off())
  }, [])

  return (
    <div className="fixed inset-0 flex items-center justify-center" style={{ fontFamily: 'Inter, Segoe UI, system-ui, sans-serif' }}>
      <motion.div
        className="absolute inset-0"
        style={{ background: 'rgba(15,20,36,.62)', backdropFilter: 'blur(10px)' }}
        animate={{ boxShadow: ['inset 0 0 140px 50px rgba(232,54,79,.5)', 'inset 0 0 260px 110px rgba(232,54,79,.85)', 'inset 0 0 140px 50px rgba(232,54,79,.5)'] }}
        transition={{ duration: 1, repeat: fin ? 0 : Infinity }}
      />
      <motion.div
        className="relative flex flex-col items-center gap-3 text-center rounded-[32px] p-9"
        style={{ width: 470, background: 'rgba(255,255,255,.94)', color: '#0F1424', boxShadow: '0 30px 90px -20px rgba(0,0,0,.65)' }}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, x: fin ? 0 : [0, -12, 12, -8, 8, -4, 0] }}
        transition={{ type: 'spring', stiffness: 360, damping: 22 }}
      >
        <AnimatePresence mode="wait">
          {!fin ? (
            <motion.div key="compte" className="flex flex-col items-center gap-3" exit={{ opacity: 0, scale: 0.9 }}>
              <motion.span key={reste} className="text-[60px] font-extrabold leading-none" style={{ color: '#E8364F', fontVariantNumeric: 'tabular-nums' }} initial={{ scale: 1.5, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }}>
                {reste}
              </motion.span>
              <h1 className="m-0 text-[24px] font-bold">C’est de la distraction, tu retournes travailler ?</h1>
              <p className="m-0 text-[14px] opacity-60 truncate max-w-full">
                {nom}
                {raison ? ` · ${raison}` : ''}
              </p>
              <p className="m-0 text-[14px] font-medium">
                Si tu restes, WorkOS ferme l’appli et tu perds <b style={{ color: '#E8364F' }}>{xpPrevue} XP</b>.
              </p>
              <button className="border-0 rounded-full h-12 px-8 text-[15px] font-bold text-white mt-2" style={{ background: '#0F1424' }} onClick={() => api('alerte-appli:retour')}>
                Je retourne travailler
              </button>
            </motion.div>
          ) : fin.penalite ? (
            <motion.div key="perte" className="relative flex flex-col items-center gap-2 py-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <motion.span
                className="text-[64px] font-extrabold leading-none"
                style={{ color: '#E8364F', fontVariantNumeric: 'tabular-nums' }}
                initial={{ y: -30, scale: 1.6, opacity: 0 }}
                animate={{ y: [-30, 0, 0, 8], scale: [1.6, 1, 1.12, 1], opacity: [0, 1, 1, 1], x: [0, 0, -8, 0] }}
                transition={{ duration: 1.6, times: [0, 0.25, 0.6, 1] }}
              >
                −{fin.xp} XP
              </motion.span>
              {Array.from({ length: 10 }).map((_, i) => (
                <motion.span
                  key={i}
                  className="absolute w-2 h-2 rounded-full"
                  style={{ background: '#E8364F', left: '50%', top: 40 }}
                  initial={{ x: 0, y: 0, opacity: 1 }}
                  animate={{ x: Math.cos((i / 10) * Math.PI * 2) * 140, y: Math.sin((i / 10) * Math.PI * 2) * 80 + 90, opacity: 0 }}
                  transition={{ duration: 1.4, delay: 0.25, ease: 'easeOut' }}
                />
              ))}
              <h1 className="m-0 text-[22px] font-bold">{nom} est fermé.</h1>
              <p className="m-0 text-[14px] opacity-70">Retourne créer : chaque minute compte.</p>
            </motion.div>
          ) : (
            <motion.div key="bravo" className="flex flex-col items-center gap-2 py-4" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <span className="text-[48px]">💪</span>
              <h1 className="m-0 text-[22px] font-bold">Bien joué, au travail !</h1>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
