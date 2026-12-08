// Barre WorkOS : logiciels ouverts en ce moment. Cachée sous le bord de l'écran, elle glisse quand la souris touche le bas.

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api, ecouter, initiales, rgba } from './lib/api'
import { jouer } from './lib/sons'
import { Icone, LogoWorkOS } from './composants/Icone'

interface AppOuverte {
  hwnd: number
  nom: string
  titre: string
  icone?: string
  logo?: string
  couleur: string
  actif: boolean
}

export function Dock() {
  const [apps, setApps] = useState<AppOuverte[]>([])
  const [visible, setVisible] = useState(false)
  const [survol, setSurvol] = useState<number | null>(null)

  useEffect(() => {
    const off = [ecouter('dock-apps', setApps), ecouter('dock-visible', setVisible)]
    return () => off.forEach((f) => f())
  }, [])

  return (
    <div className="h-screen flex items-end justify-center pb-2 overflow-hidden">
      <motion.div
        className="flex items-center gap-2 px-3"
        style={{
          height: 76,
          borderRadius: 26,
          background: 'linear-gradient(165deg, rgba(255,255,255,.82), rgba(255,255,255,.55))',
          border: '1px solid rgba(255,255,255,.9)',
          boxShadow: 'inset 0 1px 0 #fff, 0 16px 40px -12px rgba(30,45,90,.45)',
          backdropFilter: 'blur(18px) saturate(190%)'
        }}
        initial={false}
        animate={{ y: visible ? 0 : 110, opacity: visible ? 1 : 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      >
        <button className="border-0 bg-transparent p-1 rounded-2xl flex-none" title="Accueil WorkOS (Ctrl+Maj+Espace)" aria-label="Accueil WorkOS" onClick={() => (jouer('pop'), api('dock:accueil'))}>
          <LogoWorkOS taille={50} />
        </button>
        <span className="w-px h-10 mx-1" style={{ background: 'rgba(15,20,36,.12)' }} />
        <AnimatePresence>
          {apps.map((a) => (
            <motion.div
              key={a.hwnd}
              layout
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              className="relative flex flex-col items-center"
              onMouseEnter={() => (setSurvol(a.hwnd), jouer('tick'))}
              onMouseLeave={() => setSurvol(null)}
            >
              <motion.button
                className="border-0 p-0 rounded-[16px] flex items-center justify-center overflow-hidden"
                style={{ width: 54, height: 54, background: a.icone ? 'rgba(255,255,255,.95)' : `linear-gradient(150deg, ${rgba(a.couleur, 0.75)}, ${a.couleur})`, boxShadow: `0 8px 18px -8px ${rgba(a.couleur, 0.7)}` }}
                whileHover={{ y: -6, scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                title={`${a.nom} — ${a.titre}`}
                aria-label={a.nom}
                onClick={() => (jouer('pop'), api('dock:aller', a.hwnd))}
              >
                {a.icone ? (
                  <img src={a.icone} alt="" className="w-9 h-9" draggable={false} />
                ) : a.logo ? (
                  <img src={a.logo} alt="" className="w-7 h-7" style={{ filter: 'brightness(0) invert(1)' }} draggable={false} />
                ) : (
                  <span className="text-white font-bold text-[15px]">{initiales(a.nom)}</span>
                )}
              </motion.button>
              <span className="mt-1 w-1.5 h-1.5 rounded-full" style={{ background: a.actif ? '#0F1424' : 'rgba(15,20,36,.25)' }} />
              <AnimatePresence>
                {survol === a.hwnd && (
                  <motion.button
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-1 -right-1 w-5 h-5 rounded-full border-0 p-0 flex items-center justify-center"
                    style={{ background: '#0F1424' }}
                    aria-label={`Fermer ${a.nom}`}
                    title={`Fermer ${a.nom}`}
                    onClick={() => (jouer('whoosh'), api('dock:fermer', a.hwnd))}
                  >
                    <Icone nom="fermer" taille={10} couleur="#fff" epaisseur={3} />
                  </motion.button>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
