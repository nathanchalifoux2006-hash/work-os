import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Verre } from './Verre'
import { Icone } from './Icone'

export function Modale({ titre, fermer, children, largeur = 440, sansFermer }: { titre?: string; fermer?: () => void; children: React.ReactNode; largeur?: number; sansFermer?: boolean }) {
  useEffect(() => {
    if (!fermer || sansFermer) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && fermer()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [fermer, sansFermer])

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex items-center justify-center"
      style={{ background: 'rgba(15,20,36,.18)', backdropFilter: 'blur(6px)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && !sansFermer && fermer?.()}
    >
      <motion.div initial={{ scale: 0.92, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 26 }}>
        {/* Le voile floute déjà la page : pas de verre liquide imbriqué. Le défilement est dans un bloc intérieur :
            sur le panneau lui-même, la bordure (::after, 1 px dehors) faisait apparaître deux barres de défilement. */}
        <Verre rayon={28} liquide={false} style={{ width: largeur, maxWidth: '92vw', background: 'linear-gradient(165deg, color-mix(in srgb, var(--fond) 78%, transparent), color-mix(in srgb, var(--fond) 88%, transparent))', backdropFilter: 'none' }} role="dialog" aria-modal="true" aria-label={titre}>
          <div className="p-6 flex flex-col gap-4 overflow-y-auto" style={{ maxHeight: '88vh', borderRadius: 28 }}>
          {(titre || (fermer && !sansFermer)) && (
            <div className="flex items-center justify-between gap-4">
              {titre && <h2 className="m-0 text-[19px] font-bold tracking-tight">{titre}</h2>}
              {fermer && !sansFermer && (
                <button onClick={fermer} aria-label="Fermer" className="w-9 h-9 rounded-full flex items-center justify-center border-0" style={{ background: 'var(--piste)' }}>
                  <Icone nom="fermer" taille={16} />
                </button>
              )}
            </div>
          )}
          {children}
          </div>
        </Verre>
      </motion.div>
    </motion.div>
  )
}
