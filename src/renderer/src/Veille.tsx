// Écran de veille (#/veille) : grande horloge sur une aurore qui ondule lentement (façon « En veille » de
// l'iPhone), avec la date, le morceau en cours et ta série ; ou écran noir avec une petite horloge qui se
// déplace doucement (pour ne pas marquer l'écran). Le moindre geste le ferme.

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { api, ecouter } from './lib/api'
import { maj, useMagasin } from './lib/store'

export function Veille() {
  const [d, setD] = useState(new Date())
  const style = useMagasin((e) => e.reglages.veille?.style ?? 'horloge')
  const morceau = useMagasin((e) => e.etat?.morceau)
  const [serie, setSerie] = useState<number | null>(null)
  const depart = useRef<{ x: number; y: number } | null>(null)
  const [pos, setPos] = useState({ x: 50, y: 45 })

  useEffect(() => {
    document.documentElement.style.background = '#000'
    document.body.style.background = '#000'
    document.body.style.cursor = 'none'
    api('init').then((i) => i && maj({ etat: i.etat, reglages: i.reglages, theme: i.theme }))
    api('stats:resume').then((r) => r && setSerie(r.serie)).catch(() => {})
    const off = ecouter('etat', (e) => maj({ etat: e }))
    const t = setInterval(() => setD(new Date()), 5000)
    // écran noir : l'horloge change de place chaque minute
    const p = setInterval(() => setPos({ x: 25 + Math.random() * 50, y: 25 + Math.random() * 50 }), 60_000)
    const fin = () => api('veille:fin')
    const bouge = (e: PointerEvent) => {
      if (!depart.current) return (depart.current = { x: e.clientX, y: e.clientY })
      if (Math.hypot(e.clientX - depart.current.x, e.clientY - depart.current.y) > 12) fin()
    }
    window.addEventListener('pointermove', bouge)
    window.addEventListener('pointerdown', fin)
    window.addEventListener('keydown', fin)
    window.addEventListener('wheel', fin)
    return () => {
      off()
      clearInterval(t)
      clearInterval(p)
      window.removeEventListener('pointermove', bouge)
      window.removeEventListener('pointerdown', fin)
      window.removeEventListener('keydown', fin)
      window.removeEventListener('wheel', fin)
    }
  }, [])

  const heure = d.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' }).replace(' h ', ':')
  const date = d.toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' })

  if (style === 'noir')
    return (
      <div className="h-screen w-screen relative select-none" style={{ background: '#000', color: 'rgba(255,255,255,.55)', fontFamily: 'Inter, system-ui, sans-serif' }}>
        <motion.div className="absolute flex flex-col items-center" animate={{ left: `${pos.x}%`, top: `${pos.y}%` }} transition={{ duration: 3, ease: 'easeInOut' }} style={{ transform: 'translate(-50%, -50%)' }}>
          <span className="chiffres text-[64px] font-light leading-none">{heure}</span>
          <span className="text-[15px] capitalize mt-2">{date}</span>
        </motion.div>
      </div>
    )

  return (
    <div className="h-screen w-screen relative overflow-hidden select-none" style={{ background: '#05060c', color: '#fff', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* aurore : grandes taches de couleur floues qui dérivent très lentement */}
      <div className="aurore a1" />
      <div className="aurore a2" />
      <div className="aurore a3" />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,.55) 100%)' }} />
      <motion.div className="absolute inset-0 flex flex-col items-center justify-center gap-3" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}>
        <span className="text-[22px] font-semibold capitalize" style={{ opacity: 0.85 }}>
          {date}
        </span>
        <span className="chiffres font-bold leading-none" style={{ fontSize: 'min(26vw, 300px)', letterSpacing: '-0.05em', textShadow: '0 10px 60px rgba(0,0,0,.35)' }}>
          {heure}
        </span>
        <div className="flex items-center gap-3 mt-4">
          {morceau?.titre && (
            <span className="flex items-center gap-3 rounded-full px-5 py-3" style={{ background: 'rgba(255,255,255,.12)', backdropFilter: 'blur(30px) saturate(180%)', border: '1px solid rgba(255,255,255,.18)' }}>
              <span className="text-[18px]">♪</span>
              <span className="flex flex-col leading-tight max-w-[360px]">
                <span className="text-[15px] font-semibold truncate">{morceau.titre}</span>
                <span className="text-[13px] truncate" style={{ opacity: 0.7 }}>
                  {morceau.artiste}
                </span>
              </span>
            </span>
          )}
          {serie !== null && serie > 0 && (
            <span className="flex items-center gap-2 rounded-full px-5 py-3 text-[15px] font-semibold" style={{ background: 'rgba(255,255,255,.12)', backdropFilter: 'blur(30px) saturate(180%)', border: '1px solid rgba(255,255,255,.18)' }}>
              🔥 {serie} jour{serie > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </motion.div>
    </div>
  )
}
