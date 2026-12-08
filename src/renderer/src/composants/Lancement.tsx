// Écran de lancement : s'affiche dès le clic sur « Lancer », jusqu'à ce que la fenêtre du logiciel soit devant.
// WorkOS reste visible derrière : on ne voit jamais le bureau Windows.

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { IconeLogiciel } from './Tuile'
import { ecouter } from '../lib/api'
import { lire } from '../lib/store'
import { couleurDe } from '../accueil/Categories'

let ouvrir: (id: string) => void = () => {}
/** À appeler au clic sur « Lancer » (avant même la réponse du processus principal). */
export function annoncerLancement(id: string) {
  ouvrir(id)
}

export function EcranLancement() {
  const [id, setId] = useState<string | null>(null)
  const [lent, setLent] = useState(false)

  useEffect(() => {
    ouvrir = (x) => {
      setLent(false)
      setId(x)
    }
    const off = ecouter('lancement', (d: { id: string; etat: string }) => {
      if (d.etat === 'pret') setId(null)
      if (d.etat === 'lent') setLent(true)
    })
    return off
  }, [])

  useEffect(() => {
    if (!id) return
    const t = setTimeout(() => setLent(true), 20_000)
    return () => clearTimeout(t)
  }, [id])

  const scan = lire().scan
  const l = scan?.logiciels.find((x) => x.id === id)
  return (
    <AnimatePresence>
      {id && l && (
        <motion.div
          key={id}
          className="fixed inset-0 z-[95] flex items-center justify-center"
          style={{ backdropFilter: 'blur(26px) saturate(170%)', background: 'rgba(238,241,247,.35)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35 } }}
        >
          <div className="flex flex-col items-center gap-5">
            <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} className="relative">
              <span className="absolute -inset-6 rounded-[40px]" style={{ background: 'radial-gradient(circle, rgba(76,130,255,.35), transparent 70%)', filter: 'blur(10px)' }} />
              <span className="relative block">
                <IconeLogiciel l={l} couleur={couleurDe(l, scan?.categories ?? [])} taille={120} />
              </span>
            </motion.div>
            <div className="text-[24px] font-bold tracking-tight">Ouverture de {l.nom}…</div>
            <div className="w-56 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--piste)' }}>
              <motion.div className="h-full w-1/3 rounded-full" style={{ background: 'linear-gradient(90deg,#5B9BFF,#1D4ED8)' }} animate={{ x: ['-100%', '300%'] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }} />
            </div>
            <div className="text-[14px]" style={{ color: 'var(--texte2)' }}>
              {lent ? 'C’est plus long que prévu (gros logiciel, première ouverture…).' : 'Il passera devant WorkOS dès qu’il sera prêt.'}
            </div>
            <button className="btn-verre souleve h-10 px-5 text-[13px]" onClick={() => setId(null)}>
              {lent ? 'Fermer cet écran' : 'Continuer dans WorkOS'}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
