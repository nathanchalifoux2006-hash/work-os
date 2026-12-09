// App « Internet » de WorkOS (#/internet) : une vraie fenêtre à part, qu'on peut ancrer d'un côté de l'écran
// pendant que ton logiciel est de l'autre. Même navigateur que dans WorkOS (sites analysés, YouTube tutos seulement).

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api, ecouter } from './lib/api'
import { reglerSons, jouer } from './lib/sons'
import { maj, useMagasin } from './lib/store'
import { appliquerTheme } from './Flottant'
import { Navigateur } from './pages/Navigateur'
import { Fond } from './composants/Fond'
import { Etagere } from './composants/Etagere'
import { DemandeMotDePasse } from './composants/MotDePasse'
import { Icone } from './composants/Icone'

export function FenetreInternet() {
  const reglages = useMagasin((e) => e.reglages)
  const theme = useMagasin((e) => e.theme)
  const toast = useMagasin((e) => e.toast)

  useEffect(() => {
    document.title = 'Internet'
    api('init').then((i) => i && maj({ etat: i.etat, reglages: i.reglages, theme: i.theme, modeDev: i.modeDev }))
    const off = [
      ecouter('etat', (e) => maj({ etat: e })),
      ecouter('reglages', (r) => maj({ reglages: r })),
      ecouter('ouvrir-url', (u: string) => maj({ urlNavigateur: u }))
    ]
    return () => off.forEach((f) => f())
  }, [])
  useEffect(() => appliquerTheme(), [reglages, theme])
  useEffect(() => reglerSons(reglages.sons?.volumeInterface ?? 0.35, !!reglages.sons?.muet), [reglages.sons])

  return (
    <div className="relative h-screen w-screen overflow-hidden flex flex-col" style={{ background: 'var(--fond)', color: 'var(--texte)' }}>
      <Fond />
      {/* Barre de titre : on peut la glisser ; à droite, les boutons de Windows (réduire, agrandir avec la grille d'ancrage, fermer) */}
      <div className="relative z-10 flex items-center gap-2 pl-3 flex-none" style={{ height: 44, paddingRight: 150, WebkitAppRegion: 'drag' } as any}>
        <span className="w-6 h-6 rounded-[7px] flex items-center justify-center" style={{ background: 'linear-gradient(150deg,#4FD1FF,#2F6BFF 55%,#1D4ED8)' }}>
          <Icone nom="globe" taille={14} couleur="#fff" epaisseur={2.2} />
        </span>
        <span className="text-[13.5px] font-semibold">Internet</span>
        <span className="flex-1" />
        <div className="flex items-center gap-1" style={{ WebkitAppRegion: 'no-drag' } as any}>
          <button className="btn-verre h-8 px-3 text-[12.5px] flex items-center gap-2" title="Ton logiciel à gauche, Internet à droite" onClick={() => (jouer('whoosh'), api('internet:cote-a-cote'))}>
            <Icone nom="colonnes" taille={14} /> Côte à côte
          </button>
          <button className="btn-noir h-8 px-3 text-[12.5px] flex items-center gap-2" title="Retour au logiciel où tu travaillais (Ctrl+Alt+Espace)" onClick={() => (jouer('pop'), api('internet:retour'))}>
            <Icone nom="retour" taille={13} couleur="currentColor" /> Retour au travail
          </button>
        </div>
      </div>
      <div className="relative z-10 flex-1 min-h-0 px-3 pb-3">
        <Navigateur visible fenetre />
      </div>
      <DemandeMotDePasse />
      <Etagere />
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="verre fixed z-[120] left-1/2 bottom-6 px-5 py-2 text-[14px] font-medium flex items-center gap-2"
            style={{ borderRadius: 999, x: '-50%' }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            role="status"
          >
            <span className="w-2 h-2 rounded-full" style={{ background: toast.type === 'erreur' ? '#E8364F' : toast.type === 'succes' ? '#10B981' : 'var(--accent)' }} />
            {toast.texte}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
