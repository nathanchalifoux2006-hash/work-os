// Fenêtre d'aperçu au survol d'une icône de la barre (#/apercu) : miniatures en direct des fenêtres de l'appli.

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { api, ecouter } from './lib/api'
import { jouer } from './lib/sons'
import { Icone } from './composants/Icone'

interface Apercu {
  hwnd: number
  titre: string
  image?: string
}

export function Apercus() {
  const [liste, setListe] = useState<Apercu[]>([])
  const [cle, setCle] = useState(0)
  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
    return ecouter('apercu:donnees', (d: Apercu[]) => (setListe(d), setCle((c) => c + 1)))
  }, [])
  const sombre = matchMedia('(prefers-color-scheme: dark)').matches
  return (
    <div
      className="h-screen w-screen flex items-stretch gap-2 p-3 select-none"
      style={{ color: sombre ? '#EEF1F7' : '#0F1424', background: sombre ? 'rgba(14,18,32,.35)' : 'rgba(255,255,255,.3)', fontFamily: 'Inter, system-ui, sans-serif' }}
      onMouseEnter={() => api('apercu:survol', true)}
      onMouseLeave={() => api('apercu:survol', false)}
    >
      {liste.map((a, i) => (
        <motion.div
          key={cle + '-' + a.hwnd}
          className="relative flex flex-col gap-2 rounded-2xl p-2 cursor-pointer group"
          style={{ width: 232 }}
          initial={{ opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: i * 0.03, type: 'spring', stiffness: 520, damping: 34 } }}
          whileHover={{ backgroundColor: sombre ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.55)' }}
          onClick={() => (jouer('pop'), api('apercu:aller', a.hwnd))}
        >
          <span className="text-[12px] font-semibold truncate pr-6">{a.titre}</span>
          <span className="flex-1 rounded-xl overflow-hidden flex items-center justify-center" style={{ background: 'rgba(0,0,0,.12)' }}>
            {a.image ? <img src={a.image} alt="" className="max-w-full max-h-full object-contain" draggable={false} /> : <Icone nom="fichier" taille={28} />}
          </span>
          <button
            className="absolute top-1 right-1 w-6 h-6 rounded-full border-0 items-center justify-center p-0 hidden group-hover:flex"
            style={{ background: '#E8364F' }}
            aria-label={`Fermer ${a.titre}`}
            onClick={(e) => (e.stopPropagation(), jouer('whoosh'), api('apercu:fermer', a.hwnd))}
          >
            <Icone nom="fermer" taille={10} couleur="#fff" epaisseur={3} />
          </button>
        </motion.div>
      ))}
    </div>
  )
}
