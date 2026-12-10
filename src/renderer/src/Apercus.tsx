// Fenêtre d'aperçu au survol d'une icône de la barre (#/apercu) : miniatures en direct des fenêtres de l'appli.
// Carte dessinée par WorkOS (coins arrondis, couleurs du thème), dans le style de la barre du bas.

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { api, ecouter } from './lib/api'
import { jouer } from './lib/sons'
import { Icone } from './composants/Icone'

interface Apercu {
  hwnd: number
  titre: string
  forcable?: boolean
  image?: string
}

export function Apercus() {
  const [liste, setListe] = useState<Apercu[]>([])
  const [sombre, setSombre] = useState(true)
  const [cle, setCle] = useState(0)
  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
    return ecouter('apercu:donnees', (d: { fenetres: Apercu[]; sombre: boolean }) => (setListe(d.fenetres), setSombre(d.sombre), setCle((c) => c + 1)))
  }, [])
  const texte = sombre ? '#EEF1F7' : '#0F1424'
  return (
    <div className="h-screen w-screen p-2 select-none" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <motion.div
        key={cle}
        className="h-full flex items-stretch gap-2 p-2"
        style={{
          borderRadius: 20,
          color: texte,
          background: sombre ? 'linear-gradient(180deg, rgba(44,50,68,.97), rgba(26,30,42,.97))' : 'linear-gradient(180deg, rgba(255,255,255,.97), rgba(240,243,250,.96))',
          border: `1px solid ${sombre ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.9)'}`,
          boxShadow: sombre ? 'inset 0 1px 0 rgba(255,255,255,.12), 0 10px 30px -12px rgba(0,0,0,.6)' : 'inset 0 1px 0 #fff, 0 10px 30px -12px rgba(30,45,90,.35)'
        }}
        initial={{ opacity: 0, y: 10, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 520, damping: 34 } }}
        onMouseEnter={() => api('apercu:survol', true)}
        onMouseLeave={() => api('apercu:survol', false)}
      >
        {liste.map((a) => (
          <div
            key={a.hwnd}
            className="relative flex flex-col gap-[6px] p-2 cursor-pointer group"
            style={{ width: 232, borderRadius: 14, transition: 'background .15s' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = sombre ? 'rgba(255,255,255,.08)' : 'rgba(15,20,36,.05)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            onClick={() => (jouer('pop'), api('apercu:aller', a.hwnd))}
          >
            <span className="text-[12px] font-semibold truncate pr-7 pl-1">{a.titre}</span>
            <span className="flex-1 overflow-hidden flex items-center justify-center" style={{ borderRadius: 10, background: sombre ? 'rgba(0,0,0,.25)' : 'rgba(15,20,36,.06)' }}>
              {a.image ? <img src={a.image} alt="" className="max-w-full max-h-full object-contain" style={{ borderRadius: 8 }} draggable={false} /> : <Icone nom="fichier" taille={26} couleur={texte} />}
            </span>
            <button
              className="absolute top-[6px] right-[6px] w-6 h-6 rounded-full border-0 items-center justify-center p-0 hidden group-hover:flex"
              style={{ background: '#E8364F' }}
              aria-label={`Fermer ${a.titre}`}
              onClick={(e) => (e.stopPropagation(), jouer('whoosh'), api('apercu:fermer', a.hwnd))}
            >
              <Icone nom="fermer" taille={10} couleur="#fff" epaisseur={3} />
            </button>
            {/* logiciel bloqué qui ignore le ✕ : arrêter son processus (comme « Fin de tâche ») */}
            {a.forcable && (
              <button
                className="absolute bottom-[14px] left-1/2 -translate-x-1/2 h-7 px-3 rounded-full border-0 items-center gap-[6px] hidden group-hover:flex text-[11.5px] font-semibold text-white whitespace-nowrap"
                style={{ background: 'rgba(232,54,79,.95)', boxShadow: '0 4px 14px -4px rgba(232,54,79,.7)' }}
                aria-label={`Forcer la fermeture de ${a.titre}`}
                onClick={(e) => (e.stopPropagation(), jouer('whoosh'), api('apercu:forcer', a.hwnd))}
              >
                <Icone nom="fermer" taille={9} couleur="#fff" epaisseur={3} />
                Forcer la fermeture
              </button>
            )}
          </div>
        ))}
      </motion.div>
    </div>
  )
}
