// Barre WorkOS (bas de l'écran) : vraie fenêtre en verre acrylique de Windows 11.
// Gauche : retour à WorkOS. Milieu : logiciels ouverts en ce moment. Droite : minuteur et musique.
// Elle reste sous le bord de l'écran et monte quand la souris touche le bas.

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api, ecouter, formatMinuteur, initiales, rgba } from './lib/api'
import { jouer, reglerSons } from './lib/sons'
import { maj, useMagasin, VIDE } from './lib/store'
import { Icone, LogoWorkOS } from './composants/Icone'

interface AppOuverte {
  chemin?: string
  hwnd: number
  nom: string
  titre: string
  icone?: string
  logo?: string
  couleur: string
  actif: boolean
}

/** Couleur stable tirée d'un nom (pastilles des conversations épinglées). */
function couleurDe(nom: string) {
  let h = 0
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) % 360
  return `hsl(${h} 70% 55%)`
}

export function Dock() {
  const [apps, setApps] = useState<AppOuverte[]>([])
  const [survol, setSurvol] = useState<number | null>(null)
  const p = useMagasin((e) => e.etat?.pomodoro)
  const morceau = useMagasin((e) => e.etat?.morceau)
  const objectif = useMagasin((e) => e.etat?.session?.objectif?.texte)
  const conversations: { id: string; nom: string; service: string; url: string }[] = useMagasin((e) => e.reglages.conversations ?? VIDE)
  const sombre = useMagasin((e) => !!e.theme?.palettes?.[e.reglages.palette ?? 'verre']?.sombre)

  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
    api('init').then((i) => i && maj({ etat: i.etat, reglages: i.reglages, theme: i.theme }))
    const off = [ecouter('dock-apps', setApps), ecouter('etat', (e) => maj({ etat: e })), ecouter('reglages', (r) => (maj({ reglages: r }), reglerSons(r.sons?.volumeInterface ?? 0.35, !!r.sons?.muet)))]
    return () => off.forEach((f) => f())
  }, [])

  // Une icône par appli (comme la barre de Windows) : les fenêtres d'une même appli sont regroupées
  const groupes = (() => {
    const m = new Map<string, AppOuverte[]>()
    for (const x of apps) {
      const cle = (x.chemin || x.nom).toLowerCase()
      m.set(cle, [...(m.get(cle) ?? []), x])
    }
    return [...m.values()].map((fenetres) => ({ a: fenetres.find((f) => f.actif) ?? fenetres[0], fenetres }))
  })()

  const texte = sombre ? '#EEF1F7' : '#0F1424'
  const texte2 = sombre ? 'rgba(238,241,247,.65)' : 'rgba(15,20,36,.55)'
  const pastille = sombre ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.55)'
  const couleurPomo = p?.phase === 'travail' ? '#4F7CFF' : '#10B981'

  return (
    <div
      className="h-screen w-screen flex items-center gap-2 px-2 select-none"
      style={{ background: sombre ? 'rgba(14,18,32,.35)' : 'rgba(255,255,255,.32)', color: texte, fontFamily: 'Inter, system-ui, sans-serif' }}
    >
      <button className="border-0 bg-transparent p-1 rounded-2xl flex-none" aria-label="Menu Démarrer" onClick={() => api('flottant:basculer', 'demarrer')}>
        <LogoWorkOS taille={44} />
      </button>
      {objectif && (
        <button
          className="border-0 rounded-full flex items-center gap-2 h-10 pl-3 pr-4 flex-none text-left"
          style={{ background: pastille, color: texte, maxWidth: 200 }}
          aria-label={`Objectif : ${objectif}`}
          onClick={() => (jouer('pop'), api('dock:accueil'))}
        >
          <Icone nom="cible" taille={14} couleur={couleurPomo} epaisseur={2.2} />
          <span className="text-[12.5px] font-semibold truncate">{objectif}</span>
        </button>
      )}
      {/* Raccourcis : assistant IA flottant (reste au-dessus de tes logiciels), messages, réglages */}
      <div className="flex items-center gap-1 flex-none">
        {(
          [
            ['dock:ia', 'etincelle', 'Assistant IA (reste au-dessus de tes logiciels)'],
            ['dock:messages', 'message', 'Messages'],
            ['dock:reglages', 'reglages', 'Centre de contrôle et réglages']
          ] as const
        ).map(([canal, ic, label]) => (
          <motion.button
            key={canal}
            className="border-0 rounded-full w-10 h-10 flex items-center justify-center p-0"
            style={{ background: pastille }}
            whileHover={{ y: -2, scale: 1.06 }}
            whileTap={{ scale: 0.9 }}
            aria-label={label}
            onClick={() => (jouer('pop'), api(canal))}
          >
            <Icone nom={ic} taille={17} couleur={canal === 'dock:ia' ? '#8B5CF6' : texte} epaisseur={2} />
          </motion.button>
        ))}
        {conversations.slice(0, 4).map((cv) => (
          <motion.button
            key={cv.id}
            className="border-0 rounded-full w-9 h-9 flex items-center justify-center p-0 text-[12px] font-bold text-white"
            style={{ background: `linear-gradient(150deg, ${couleurDe(cv.nom)}, ${couleurDe(cv.nom + '!')})` }}
            whileHover={{ y: -2, scale: 1.08 }}
            whileTap={{ scale: 0.9 }}
            aria-label={`Ouvrir la conversation avec ${cv.nom}`}
            onClick={() => (jouer('pop'), api('dock:conversation', cv))}
          >
            {initiales(cv.nom)}
          </motion.button>
        ))}
      </div>
      <span className="w-px h-8 mx-1 flex-none" style={{ background: texte2, opacity: 0.35 }} />

      {/* overflow-x clip seulement : le X de fermeture dépasse en haut de l'icône et ne doit pas être coupé */}
      <div className="flex items-center gap-2 flex-1 min-w-0 py-2" style={{ overflowX: 'clip', overflowY: 'visible' }}>
        {apps.length === 0 && (
          <span className="text-[12px] px-2" style={{ color: texte2 }}>
            Aucun logiciel ouvert
          </span>
        )}
        <AnimatePresence>
          {groupes.map(({ a, fenetres }) => (
            <motion.div
              key={(a.chemin || a.nom).toLowerCase()}
              layout
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className="relative flex flex-col items-center flex-none"
              onMouseEnter={() => (setSurvol(a.hwnd), jouer('tick'))}
              onMouseLeave={() => setSurvol(null)}
            >
              <motion.button
                className="border-0 p-0 rounded-[13px] flex items-center justify-center overflow-hidden"
                style={{ width: 44, height: 44, background: a.icone ? pastille : `linear-gradient(150deg, ${rgba(a.couleur, 0.75)}, ${a.couleur})` }}
                whileHover={{ y: -3, scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                aria-label={a.nom}
                onClick={() => {
                  jouer('pop')
                  // plusieurs fenêtres de la même appli : chaque clic passe à la suivante
                  const i = fenetres.findIndex((f) => f.actif)
                  api('dock:aller', fenetres[(i + 1) % fenetres.length].hwnd)
                }}
              >
                {a.icone ? (
                  <img src={a.icone} alt="" className="w-8 h-8 object-contain" draggable={false} />
                ) : a.logo ? (
                  <img src={a.logo} alt="" className="w-6 h-6" style={{ filter: 'brightness(0) invert(1)' }} draggable={false} />
                ) : (
                  <span className="text-white font-bold text-[13px]">{initiales(a.nom)}</span>
                )}
              </motion.button>
              <span className="absolute -bottom-[5px] flex gap-[3px]">
                {fenetres.slice(0, 3).map((f) => (
                  <span key={f.hwnd} className="w-1 h-1 rounded-full" style={{ background: f.actif ? texte : texte2, opacity: f.actif ? 1 : 0.5 }} />
                ))}
              </span>
              <AnimatePresence>
                {survol === a.hwnd && (
                  <motion.button
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-1 -right-1 w-[18px] h-[18px] rounded-full border-0 p-0 flex items-center justify-center"
                    style={{ background: '#0F1424' }}
                    aria-label={`Fermer ${a.nom}`}
                    onClick={() => (jouer('whoosh'), api('dock:fermer', a.hwnd))}
                  >
                    <Icone nom="fermer" taille={9} couleur="#fff" epaisseur={3} />
                  </motion.button>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <span className="w-px h-8 mx-1 flex-none" style={{ background: texte2, opacity: 0.35 }} />
      {p && (
        <button
          className="border-0 rounded-full flex items-center gap-2 h-10 px-3 flex-none"
          style={{ background: pastille, color: texte }}
          aria-label={p.enCours ? 'Mettre le pomodoro en pause' : 'Démarrer le pomodoro'}
          onClick={() => (jouer('pop'), api(p.enCours ? 'pomo:pause' : 'pomo:demarrer'))}
        >
          <Icone nom={p.enCours ? 'pause' : 'lecture'} taille={12} couleur={couleurPomo} epaisseur={2.6} />
          <span className="text-[15px] font-bold" style={{ fontVariantNumeric: 'tabular-nums', color: couleurPomo }}>
            {formatMinuteur(p.restant)}
          </span>
        </button>
      )}
      <div className="flex items-center gap-1 flex-none pr-1">
        {morceau?.titre && (
          <span className="text-[11px] max-w-[120px] truncate mr-1" style={{ color: texte2 }}>
            {morceau.titre}
          </span>
        )}
        {(
          [
            ['precedent', 'prev', 'Précédent'],
            [morceau?.lecture ? 'pause' : 'lecture', 'play', 'Lecture / pause'],
            ['suivant', 'next', 'Suivant']
          ] as const
        ).map(([ic, a, label]) => (
          <button key={a} className="border-0 rounded-full w-9 h-9 flex items-center justify-center p-0" style={{ background: a === 'play' ? texte : 'transparent' }} aria-label={label} onClick={() => (jouer('pop'), api('media', a))}>
            <Icone nom={ic} taille={13} couleur={a === 'play' ? (sombre ? '#0F1424' : '#fff') : texte} epaisseur={2.4} />
          </button>
        ))}
      </div>
    </div>
  )
}
