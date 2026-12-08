// Choix du thème de couleur (sans mot de passe : c'est du confort).

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Icone } from './Icone'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, useMagasin } from '../lib/store'

export function SelecteurTheme() {
  const [ouvert, setOuvert] = useState(false)
  const palettes = useMagasin((e) => e.theme?.palettes)
  const actuel = useMagasin((e) => e.reglages.palette ?? 'verre')
  const liste = Object.entries(palettes ?? {}).filter(([k]) => !k.startsWith('_')) as [string, any][]

  async function choisir(id: string) {
    jouer('whoosh')
    const r = await api('reglages:modifier', { palette: id })
    if (r) maj({ reglages: r })
  }

  return (
    <div className="relative">
      <button
        className="souleve w-11 h-11 rounded-full flex items-center justify-center p-0"
        style={{ border: '1px solid var(--verre-bord)', background: 'var(--verre-haut)' }}
        aria-label="Thème de couleur"
        title="Thème de couleur"
        aria-expanded={ouvert}
        onClick={() => (jouer('pop'), setOuvert((o) => !o))}
      >
        <Icone nom="palette" taille={18} epaisseur={1.8} />
      </button>
      <AnimatePresence>
        {ouvert && (
          <motion.div
            className="verre absolute right-0 top-14 z-50 p-3 grid grid-cols-3 gap-2"
            style={{ borderRadius: 22, width: 330, background: 'linear-gradient(165deg, var(--verre-haut), var(--verre-haut))', backdropFilter: 'blur(24px) saturate(180%)' }}
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            onMouseLeave={() => setOuvert(false)}
          >
            {liste.map(([id, p]) => (
              <button
                key={id}
                className="border-0 rounded-2xl p-2 flex flex-col items-center gap-1 text-[12px] font-medium"
                style={{ background: id === actuel ? 'var(--piste)' : 'transparent', outline: id === actuel ? `2px solid ${p.accent}` : 'none' }}
                onMouseEnter={() => jouer('tick')}
                onClick={() => choisir(id)}
              >
                <span className="relative w-full h-12 rounded-xl overflow-hidden" style={{ background: p.fond }}>
                  {p.taches.map((c: string, i: number) => (
                    <span key={i} className="absolute rounded-full" style={{ width: 34, height: 34, background: c, filter: 'blur(6px)', left: `${[-8, 60, 30, 70][i]}%`, top: `${[-20, -10, 40, 50][i]}%` }} />
                  ))}
                  <span className="absolute right-1.5 bottom-1.5 w-3 h-3 rounded-full" style={{ background: p.accent, border: '2px solid #fff' }} />
                </span>
                {p.nom}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
