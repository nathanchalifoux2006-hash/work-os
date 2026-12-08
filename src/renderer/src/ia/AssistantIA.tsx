// Bulle de l'assistant IA (toujours visible en bas à droite) et panneau qui glisse depuis la bulle.

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Icone } from '../composants/Icone'
import { PanneauIA } from './PanneauIA'
import { api, ecouter, reflet } from '../lib/api'
import { jouer } from '../lib/sons'

export function AssistantIA() {
  const [ouvert, setOuvert] = useState(false)
  const [monte, setMonte] = useState(false) // garde les conversations chargées après la 1re ouverture
  const [cache, setCache] = useState(false)
  const [largeur, setLargeur] = useState(() => Number(localStorage.getItem('ia:largeur')) || 500)
  const glisse = useRef<{ x: number; l: number } | null>(null)

  useEffect(() => ecouter('ia-basculer', () => basculer()), [])

  function basculer(v?: boolean) {
    jouer('whoosh')
    setMonte(true)
    setOuvert((o) => v ?? !o)
  }

  useEffect(() => {
    const bouger = (e: MouseEvent) => {
      if (!glisse.current) return
      const l = Math.min(Math.max(360, glisse.current.l + (glisse.current.x - e.clientX)), window.innerWidth - 120)
      setLargeur(l)
    }
    const fin = () => {
      if (glisse.current) localStorage.setItem('ia:largeur', String(largeur))
      glisse.current = null
      document.body.style.cursor = ''
    }
    window.addEventListener('mousemove', bouger)
    window.addEventListener('mouseup', fin)
    return () => {
      window.removeEventListener('mousemove', bouger)
      window.removeEventListener('mouseup', fin)
    }
  }, [largeur])

  return (
    <>
      <motion.button
        className="verre souleve fixed z-[60] w-16 h-16 rounded-full flex items-center justify-center p-0"
        style={{ right: 32, bottom: 28 }}
        aria-label="Ouvrir l’assistant IA (Ctrl+Maj+A)"
        title="Assistant IA (Ctrl+Maj+A)"
        onMouseMove={reflet}
        onMouseEnter={() => jouer('tick')}
        onClick={() => basculer()}
        animate={{ rotate: ouvert ? 45 : 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 18 }}
      >
        <Icone nom={ouvert ? 'plus' : 'etincelle'} taille={26} couleur="#5B47E0" epaisseur={1.8} />
      </motion.button>

      {monte && (
        <AnimatePresence>
          <motion.div
            key="panneau"
            className="verre fixed z-[59] flex flex-col"
            style={{
              right: 32,
              bottom: 104,
              width: largeur,
              height: 'min(760px, calc(100vh - 150px))',
              borderRadius: 28,
              transformOrigin: 'bottom right',
              background: 'linear-gradient(165deg, var(--verre-haut), var(--verre-haut))',
              visibility: cache ? 'hidden' : 'visible',
              pointerEvents: ouvert ? 'auto' : 'none'
            }}
            initial={false}
            animate={ouvert ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.2, y: 60 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          >
            <div
              className="absolute left-0 top-6 bottom-6 w-2 cursor-ew-resize z-10"
              title="Glisser pour redimensionner"
              onMouseDown={(e) => {
                glisse.current = { x: e.clientX, l: largeur }
                document.body.style.cursor = 'ew-resize'
              }}
            />
            <PanneauIA
              fermer={() => basculer(false)}
              masquer={setCache}
              detacher={async () => {
                basculer(false)
                await api('ia:detacher')
              }}
            />
          </motion.div>
        </AnimatePresence>
      )}
    </>
  )
}
