// Barre WorkOS (bas de l'écran) : vraie fenêtre en verre acrylique de Windows 11.
// Gauche : retour à WorkOS. Milieu : logiciels ouverts en ce moment. Droite : minuteur et musique.
// Elle reste sous le bord de l'écran et monte quand la souris touche le bas.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue } from 'framer-motion'
import { api, ecouter, formatMinuteur, initiales, rgba } from './lib/api'
import { jouer, reglerSons } from './lib/sons'
import { maj, useMagasin, VIDE, VIDE_OBJ } from './lib/store'
import { Icone, LogoWorkOS } from './composants/Icone'
import { WidgetsBarre, WIDGETS_BARRE_DEFAUT } from './WidgetsBarre'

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
  const [survol, setSurvol] = useState<string | null>(null)
  // applis épinglées dans la barre (comme la barre des tâches de Windows), dans l'ordre choisi
  const [epingles, setEpingles] = useState<{ cle: string; chemin?: string; nom: string; icone?: string }[]>([])
  useEffect(() => {
    const off = ecouter('dock-epingles', setEpingles)
    api('dock:epingles').catch(() => {})
    return off
  }, [])
  const minuterieApercu = useRef(0)
  const minuterieGlisse = useRef<number | undefined>(undefined)
  const p = useMagasin((e) => e.etat?.pomodoro)
  const morceau = useMagasin((e) => e.etat?.morceau)
  const objectif = useMagasin((e) => e.etat?.session?.objectif?.texte)
  const widgets: string[] = useMagasin((e) => e.reglages.barreWidgets ?? WIDGETS_BARRE_DEFAUT)
  // éléments de la barre que tu peux retirer (Réglages → Éléments de la barre)
  const el: Record<string, boolean> = useMagasin((e) => e.reglages.barreElements ?? VIDE_OBJ)
  const montre = (id: string) => el[id] !== false
  const conversations: { id: string; nom: string; service: string; url: string }[] = useMagasin((e) => e.reglages.conversations ?? VIDE)
  const sombre = useMagasin((e) => !!e.theme?.palettes?.[e.reglages.palette ?? 'verre']?.sombre)
  // booster de cartes Élan en attente : la barre lui garde une poche (le booster lui-même est une petite fenêtre posée dessus)
  const [boosters, setBoosters] = useState(0)
  const slot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    api('cartes:etat').then((e) => e && setBoosters(e.stock))
    return ecouter('cartes', (e) => setBoosters(e.stock))
  }, [])

  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
    api('init').then((i) => i && maj({ etat: i.etat, reglages: i.reglages, theme: i.theme }))
    const off = [ecouter('dock-apps', setApps), ecouter('etat', (e) => maj({ etat: e })), ecouter('reglages', (r) => (maj({ reglages: r }), reglerSons(r.sons?.volumeInterface ?? 0.35, !!r.sons?.muet)))]
    return () => off.forEach((f) => f())
  }, [])

  // Une icône par appli (comme la barre de Windows) : les fenêtres d'une même appli sont regroupées.
  // Chaque appli garde sa place : une nouvelle arrive au bout, et une appli que tu n'as pas utilisée depuis
  // 10 minutes passe une seule fois tout au bout (elle y reste ensuite, même si tu la réutilises).
  const ordre = useRef<string[]>(JSON.parse(localStorage.getItem('ordreBarre') || '[]'))
  const utilisee = useRef(new Map<string, number>())
  const auBout = useRef(new Set<string>(JSON.parse(localStorage.getItem('barreAuBout') || '[]')))
  const [horloge, setHorloge] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setHorloge((x) => x + 1), 30_000)
    return () => clearInterval(t)
  }, [])
  const groupes = useMemo(() => {
    const m = new Map<string, AppOuverte[]>()
    for (const x of apps) {
      const cle = (x.chemin || x.nom).toLowerCase()
      m.set(cle, [...(m.get(cle) ?? []), x])
    }
    const maintenant = Date.now()
    for (const [cle, fenetres] of m) {
      if (fenetres.some((f) => f.actif) || !utilisee.current.has(cle)) utilisee.current.set(cle, maintenant)
      if (fenetres.some((f) => f.actif)) auBout.current.delete(cle)
    }
    const o = ordre.current.filter((c) => m.has(c))
    for (const c of m.keys()) if (!o.includes(c)) o.push(c)
    for (const c of [...o]) {
      if (maintenant - (utilisee.current.get(c) ?? maintenant) > 10 * 60_000 && !auBout.current.has(c)) {
        o.splice(o.indexOf(c), 1)
        o.push(c)
        auBout.current.add(c)
      }
    }
    // on garde aussi la place des applis fermées un moment (elles reviennent au même endroit)
    const memoire = [...o, ...ordre.current.filter((c) => !m.has(c))].slice(0, 60)
    ordre.current = memoire
    localStorage.setItem('ordreBarre', JSON.stringify(memoire))
    localStorage.setItem('barreAuBout', JSON.stringify([...auBout.current]))
    const cles = new Set(epingles.map((e) => e.cle))
    const epinglees = epingles.map((e) => {
      const fenetres = m.get(e.cle) ?? []
      const a: AppOuverte = fenetres.find((f) => f.actif) ?? fenetres[0] ?? { hwnd: 0, nom: e.nom, titre: '', chemin: e.chemin, icone: e.icone, couleur: '#5B6478', actif: false }
      return { cle: e.cle, a: { ...a, icone: a.icone ?? e.icone }, fenetres, epinglee: true }
    })
    return [
      ...epinglees,
      ...o
        .filter((c) => !cles.has(c))
        .map((c) => {
          const fenetres = m.get(c)!
          return { cle: c, a: fenetres.find((f) => f.actif) ?? fenetres[0], fenetres, epinglee: false }
        })
    ]
  }, [apps, horloge, epingles])

  // Réordonner les icônes (comme Windows) : l'icône suit la souris, les autres s'écartent en douceur,
  // et au lâcher elle glisse dans sa place. Glisser maison (pas celui de Windows : pas d'icône fantôme ni de
  // curseur interdit). Les épinglées se réordonnent entre elles, les autres aussi.
  const [glisse, setGlisse] = useState<{ cle: string; vers: number } | null>(null)
  const xGlisse = useMotionValue(0)
  const rail = useRef<HTMLDivElement>(null)
  const mesure = useRef({ centres: [] as number[], de: 0, dx: 0 })
  const vientDeGlisser = useRef(false)
  const affiches = useMemo(() => {
    if (!glisse) return groupes
    const g = groupes.find((x) => x.cle === glisse.cle)
    if (!g) return groupes
    const l = groupes.filter((x) => x.cle !== glisse.cle)
    l.splice(glisse.vers, 0, g)
    return l
  }, [groupes, glisse])
  // l'icône glissée reste sous la souris même quand sa place change (avant l'affichage, sans à-coup)
  useLayoutEffect(() => {
    if (!glisse) return
    const m = mesure.current
    xGlisse.set(m.centres[m.de] + m.dx - m.centres[glisse.vers])
  }, [glisse])

  function appliquerOrdre(source: string, vers: number) {
    const ep = epingles.map((e) => e.cle)
    if (ep.includes(source)) {
      const l = ep.filter((c) => c !== source)
      l.splice(vers, 0, source)
      if (l.join() === ep.join()) return
      setEpingles((x) => l.map((c) => x.find((e) => e.cle === c)!))
      api('dock:ordre-epingles', l)
    } else {
      const ouvertes = groupes.filter((g) => !g.epinglee && g.cle !== source).map((g) => g.cle)
      const avant = ouvertes[vers - ep.length]
      const l = ordre.current.filter((c) => c !== source)
      const i = avant ? l.indexOf(avant) : ouvertes.length ? l.indexOf(ouvertes[ouvertes.length - 1]) + 1 : 0
      l.splice(Math.max(0, i), 0, source)
      if (l.join() === ordre.current.join()) return
      ordre.current = l
      localStorage.setItem('ordreBarre', JSON.stringify(l))
      setHorloge((x) => x + 1)
    }
    jouer('pop')
  }

  function commencerGlisse(e: React.PointerEvent<HTMLDivElement>, cle: string) {
    if (e.button !== 0 || glisse) return
    const el = e.currentTarget
    const x0 = e.clientX
    const centres = [...(rail.current?.querySelectorAll<HTMLElement>('[data-cle]') ?? [])].map((n) => {
      const r = n.getBoundingClientRect()
      return r.left + r.width / 2
    })
    const de = groupes.findIndex((g) => g.cle === cle)
    if (de < 0 || centres.length !== groupes.length) return
    const nbEp = groupes.filter((g) => g.epinglee).length
    const [min, max] = groupes[de].epinglee ? [0, nbEp - 1] : [nbEp, groupes.length - 1]
    let actif = false
    let vers = de
    const bouger = (ev: PointerEvent) => {
      const dx = ev.clientX - x0
      if (!actif) {
        if (Math.abs(dx) < 6) return
        actif = true
        try {
          el.setPointerCapture(ev.pointerId)
        } catch {}
        setSurvol(null)
        clearTimeout(minuterieApercu.current)
        api('dock:apercu-fin')
      }
      mesure.current = { centres, de, dx }
      const c = centres[de] + dx
      let j = vers
      let meilleur = Infinity
      for (let i = min; i <= max; i++) {
        const d = Math.abs(centres[i] - c)
        if (d < meilleur) (meilleur = d), (j = i)
      }
      if (j !== vers) jouer('tick')
      vers = j
      // même place : on bouge juste l'icône ; nouvelle place : l'effet ci-dessus la recale après l'affichage
      setGlisse((g) => (g && g.vers === j ? g : { cle, vers: j }))
      xGlisse.set(c - centres[vers])
    }
    const finir = () => {
      window.removeEventListener('pointermove', bouger)
      window.removeEventListener('pointerup', finir)
      window.removeEventListener('pointercancel', finir)
      if (!actif) return
      // le clic qui suit le lâcher ne doit pas ouvrir ni réduire l'appli
      vientDeGlisser.current = true
      setTimeout(() => (vientDeGlisser.current = false), 50)
      appliquerOrdre(cle, vers)
      animate(xGlisse, 0, { type: 'spring', stiffness: 520, damping: 38 }).then(() => setGlisse(null))
    }
    window.addEventListener('pointermove', bouger)
    window.addEventListener('pointerup', finir)
    window.addEventListener('pointercancel', finir)
  }

  // la petite fenêtre du booster se place au-dessus de la poche : on dit à WorkOS où elle se trouve
  const slotEnvoye = useRef(-2)
  useLayoutEffect(() => {
    const envoyer = () => {
      const r = slot.current?.getBoundingClientRect()
      const x = r ? Math.round(r.left + r.width / 2) : -1
      if (x !== slotEnvoye.current) (slotEnvoye.current = x), api('cartes:slot', x)
    }
    envoyer()
    const ro = new ResizeObserver(envoyer)
    ro.observe(document.body)
    const t = setTimeout(envoyer, 400)
    return () => (ro.disconnect(), clearTimeout(t))
  })

  const texte = sombre ? '#EEF1F7' : '#0F1424'
  const texte2 = sombre ? 'rgba(238,241,247,.65)' : 'rgba(15,20,36,.55)'
  const pastille = sombre ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.55)'
  const couleurPomo = p?.phase === 'travail' ? '#4F7CFF' : '#10B981'

  return (
    <div
      className="h-screen w-screen flex items-center gap-2 px-2 select-none"
      style={{ background: sombre ? 'rgba(14,18,32,.35)' : 'rgba(255,255,255,.32)', color: texte, fontFamily: 'Inter, system-ui, sans-serif' }}
    >
      {/* Logo : retour à WorkOS. À côté : menu Démarrer (aussi avec la touche Windows) */}
      <button className="border-0 bg-transparent p-1 rounded-2xl flex-none" aria-label="Revenir à WorkOS" onClick={() => (jouer('pop'), api('dock:accueil'))}>
        <LogoWorkOS taille={44} />
      </button>
      {montre('demarrer') && <motion.button className="border-0 rounded-full w-10 h-10 flex items-center justify-center p-0 flex-none" style={{ background: pastille }} whileHover={{ y: -2, scale: 1.06 }} whileTap={{ scale: 0.9 }} aria-label="Menu Démarrer (toutes les applis)" onClick={() => api('flottant:basculer', 'demarrer')}>
        <Icone nom="grille" taille={16} couleur={texte} epaisseur={2} />
      </motion.button>}
      {objectif && montre('objectif') && (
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
            ['dock:internet', 'globe', 'Internet ↔ travail (Ctrl+Alt+Espace)'],
            ['dock:ia', 'etincelle', 'Assistant IA (reste au-dessus de tes logiciels)'],
            ['dock:messages', 'message', 'Messages'],
            ['dock:reglages', 'reglages', 'Centre de contrôle et réglages']
          ] as const
        )
          .filter(([canal]) => montre(canal.replace('dock:', '')))
          .map(([canal, ic, label]) => (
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
        {montre('conversations') && conversations.slice(0, 4).map((cv) => (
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
      <div ref={rail} className="flex items-center gap-2 flex-1 min-w-0 py-2" style={{ overflowX: 'clip', overflowY: 'visible' }}>
        {groupes.length === 0 && (
          <span className="text-[12px] px-2" style={{ color: texte2 }}>
            Aucun logiciel ouvert
          </span>
        )}
        <AnimatePresence>
          {affiches.map(({ cle, a, fenetres, epinglee }) => (
            <motion.div
              key={cle}
              data-cle={cle}
              onPointerDown={(e) => commencerGlisse(e, cle)}
              onContextMenu={(e) => {
                // clic droit : le menu de la barre des tâches de Windows (ouvrir, épingler, fermer)
                e.preventDefault()
                e.stopPropagation()
                api('dock:menu-app', { cle, chemin: a.chemin, nom: a.nom, hwnds: fenetres.map((f) => f.hwnd) })
              }}
              layout={glisse?.cle === cle ? false : 'position'}
              transition={{ layout: { type: 'spring', stiffness: 520, damping: 38 } }}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: glisse?.cle === cle ? 1.1 : 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className="relative flex flex-col items-center flex-none"
              style={glisse?.cle === cle ? { x: xGlisse, zIndex: 20, touchAction: 'none' } : { touchAction: 'none' }}
              onMouseEnter={(e) => {
                if (glisse) return
                setSurvol(cle)
                jouer('tick')
                if (!fenetres.length) return
                // aperçu des fenêtres après un court arrêt de la souris (comme Windows)
                const r = e.currentTarget.getBoundingClientRect()
                clearTimeout(minuterieApercu.current)
                minuterieApercu.current = window.setTimeout(() => api('dock:apercu', fenetres.map((f) => f.hwnd), r.left + r.width / 2), 420)
              }}
              onMouseLeave={() => {
                setSurvol(null)
                clearTimeout(minuterieApercu.current)
                api('dock:apercu-fin')
              }}
            
              // Glisser un fichier (image depuis Chrome…) sur l'icône : après un court arrêt, l'appli passe devant
              // pour que tu y déposes le fichier (comme la barre des tâches de Windows)
              onDragEnter={(e) => {
                if (e.currentTarget.contains(e.relatedTarget as Node)) return
                jouer('tick')
                clearTimeout(minuterieGlisse.current)
                const cible = fenetres.find((f) => f.actif) ?? fenetres[fenetres.length - 1]
                if (cible) minuterieGlisse.current = window.setTimeout(() => (jouer('pop'), api('dock:aller', cible.hwnd)), 550)
              }}
              onDragLeave={(e) => {
                if (e.currentTarget.contains(e.relatedTarget as Node)) return
                setSurvol(null)
                clearTimeout(minuterieGlisse.current)
              }}
              onDrop={() => clearTimeout(minuterieGlisse.current)}
            >
              <motion.button
                className="border-0 p-0 rounded-[13px] flex items-center justify-center overflow-hidden"
                style={{ width: 44, height: 44, background: a.icone ? pastille : `linear-gradient(150deg, ${rgba(a.couleur, 0.75)}, ${a.couleur})` }}
                whileHover={{ y: -3, scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                aria-label={a.nom}
                onClick={(e) => {
                  if (vientDeGlisser.current) return
                  jouer('pop')
                  // fermée (épinglée) ou Maj + clic : elle se lance, comme dans Windows
                  if (!fenetres.length || e.shiftKey) return void api('dock:lancer-epingle', cle, a.chemin)
                  // une fenêtre déjà devant : le clic la réduit ; plusieurs : chaque clic passe à la suivante
                  const i = fenetres.findIndex((f) => f.actif)
                  if (fenetres.length === 1) api('dock:basculer', fenetres[0].hwnd)
                  else api('dock:aller', fenetres[(i + 1) % fenetres.length].hwnd)
                }}
                // clic du milieu : nouvelle fenêtre
                onAuxClick={(e) => e.button === 1 && (jouer('pop'), api('dock:lancer-epingle', cle, a.chemin))}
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
                {survol === cle && !glisse && fenetres.length > 0 && !epinglee && (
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

      {boosters > 0 && <div ref={slot} className="flex-none" style={{ width: 46, height: 44, borderRadius: 13, background: pastille, boxShadow: sombre ? 'inset 0 2px 6px rgba(0,0,0,.35)' : 'inset 0 2px 6px rgba(20,40,120,.14)' }} aria-hidden="true" />}
      <span className="w-px h-8 mx-1 flex-none" style={{ background: texte2, opacity: 0.35 }} />
      {/* Widgets de la barre, au choix : clic droit sur la barre ou Réglages → Widgets de la barre */}
      <div className="flex items-center gap-2 flex-none pr-1" onContextMenu={(e) => (e.preventDefault(), api('dock:choisir-widgets'))}>
        <WidgetsBarre ids={widgets} c={{ texte, texte2, pastille, sombre }} />
      </div>
    </div>
  )
}
