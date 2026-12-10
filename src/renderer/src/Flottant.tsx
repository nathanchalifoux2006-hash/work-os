// Fenêtres flottantes de la barre du bas (#/flottant?vue=…) : Centre de contrôle, Messages, menu Démarrer.
// Elles s'affichent par-dessus ton logiciel, sans passer par l'accueil de WorkOS.

import { useEffect, useState } from 'react'
import { motion, useAnimationControls } from 'framer-motion'
import { api, basculerModeNuit, ecouter } from './lib/api'
import { reglerSons, jouer } from './lib/sons'
import { lire, maj, useMagasin } from './lib/store'
import { CentreControle } from './composants/CentreControle'
import { useEtatSysteme } from './composants/BarreHaut'
import { Panneau } from './composants/PanneauLateral'
import { Demarrer } from './composants/Demarrer'
import { InfoBulles } from './composants/InfoBulles'

/** Mêmes couleurs que l'accueil (palette choisie). */
export function appliquerTheme() {
  const theme = lire().theme
  const r = lire().reglages
  const palette = theme?.palettes?.[r.palette ?? 'verre'] ?? theme?.palettes?.verre
  const s = !!palette?.sombre
  document.documentElement.classList.toggle('sombre', s)
  const st = document.documentElement.style
  if (palette?.taches) ['--bleu', '--rose', '--peche', '--menthe'].forEach((v, i) => st.setProperty(v, palette.taches[i]))
  if (palette?.fond) st.setProperty('--fond', palette.fond)
  if (palette?.accent) st.setProperty('--accent', palette.accent)
}

export function Flottant({ vue }: { vue: 'centre' | 'messages' | 'demarrer' | 'musique' }) {
  const sys = useEtatSysteme()
  const reglages = useMagasin((e) => e.reglages)
  const theme = useMagasin((e) => e.theme)
  const [cle, setCle] = useState(0)
  const anim = useAnimationControls()

  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
    api('init').then((i) => i && maj({ etat: i.etat, reglages: i.reglages, theme: i.theme, modeDev: i.modeDev }))
    const off = [
      ecouter('etat', (e) => maj({ etat: e })),
      ecouter('reglages', (r) => maj({ reglages: r })),
      // à chaque ouverture : le contenu est déjà là (pas reconstruit), il glisse juste un peu vers le haut.
      // Avant, l'ancien contenu s'effaçait puis le nouveau apparaissait : un rectangle vide clignotait.
      ecouter('flottant:ouvert', () => {
        jouer('pop')
        setCle((c) => c + 1)
        anim.set({ y: 12, scale: 0.985 })
        anim.start({ y: 0, scale: 1, transition: { type: 'spring', stiffness: 520, damping: 36 } })
      })
    ]
    // fenêtre cachée : le contenu se met déjà en position de départ, la prochaine ouverture ne saute pas
    const cachee = () => document.visibilityState === 'hidden' && anim.set({ y: 12, scale: 0.985 })
    document.addEventListener('visibilitychange', cachee)
    return () => (off.forEach((f) => f()), document.removeEventListener('visibilitychange', cachee))
  }, [])
  useEffect(() => appliquerTheme(), [reglages, theme])
  // Centre de contrôle : la fenêtre prend la hauteur de son contenu
  useEffect(() => {
    if (vue !== 'centre') return
    const el = document.querySelector('[data-centre]') as HTMLElement | null
    if (!el) return
    const ro = new ResizeObserver(() => api('flottant:taille', vue, Math.min(900, el.scrollHeight)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [cle, vue])
  useEffect(() => reglerSons(reglages.sons?.volumeInterface ?? 0.35, !!reglages.sons?.muet), [reglages.sons])

  const fermer = () => api('flottant:fermer', vue)
  return (
    <div className={vue === "centre" ? "h-screen w-screen overflow-y-auto" : "h-screen w-screen overflow-hidden"} style={{ color: "var(--texte)", background: vue === "centre" ? "color-mix(in srgb, var(--fond) 38%, transparent)" : undefined }}>
      {/* Messages : jamais rechargé à l'ouverture (les conversations restent chargées) */}
      {vue === 'messages' && <Panneau type="messages" ouvert integre />}
      {/* Musique : jamais rechargée non plus, elle continue de jouer quand la fenêtre est cachée */}
      {vue === 'musique' && <Panneau type="musique" ouvert integre />}
      {vue !== 'messages' && vue !== 'musique' && (
        <motion.div className="h-full" animate={anim} style={{ transformOrigin: '50% 100%' }}>
          {vue === 'centre' && (
            <CentreControle
              integre
              sys={sys}
              fermer={fermer}
              quitter={() => api('flottant:vers-workos', 'quitter')}
              ouvrirReglages={() => api('flottant:vers-workos', 'reglages')}
              basculerNuit={() => basculerModeNuit(lire().reglages).then((r) => r && maj({ reglages: r }))}
            />
          )}
          {vue === 'demarrer' && <Demarrer fermer={fermer} />}
        </motion.div>
      )}
      <InfoBulles />
    </div>
  )
}
