import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api, initiales, rgba } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, ouvrirNavigateur, toast, useMagasin } from '../lib/store'
import { Icone } from './Icone'
import { annoncerLancement } from './Lancement'
import type { LogicielDetecte } from '../../../shared/types'

export function IconeLogiciel({ l, couleur, taille = 60, grise }: { l: LogicielDetecte; couleur: string; taille?: number; grise?: boolean }) {
  const actif = l.installe && !grise
  const r = Math.round(taille * 0.3)
  const base: React.CSSProperties = {
    width: taille,
    height: taille,
    borderRadius: r,
    border: '1px solid rgba(255,255,255,.9)',
    boxShadow: `inset 0 1px 0 rgba(255,255,255,.55), 0 10px 22px -10px ${actif ? rgba(couleur, 0.7) : 'rgba(30,45,90,.2)'}`,
    transition: 'filter .3s, opacity .3s'
  }
  // 1. icône extraite de l'exe (installé) 2. logo local 3. initiales sur couleur
  if (actif && l.icone)
    return (
      <span className="flex items-center justify-center flex-none" style={{ ...base, background: 'linear-gradient(150deg, rgba(255,255,255,.95), rgba(240,243,250,.85))' }}>
        <img src={l.icone} alt="" style={{ width: taille * 0.62, height: taille * 0.62, objectFit: 'contain' }} draggable={false} />
      </span>
    )
  // logo en couleur : tel quel si installé, en gris sinon
  if (l.logoCouleur)
    return (
      <span className="flex items-center justify-center flex-none" style={{ ...base, background: 'linear-gradient(150deg, rgba(255,255,255,.95), rgba(240,243,250,.85))', opacity: actif ? 1 : 0.75 }}>
        <img src={l.logoCouleur} alt="" draggable={false} style={{ width: taille * 0.66, height: taille * 0.66, objectFit: 'contain', filter: actif ? undefined : 'grayscale(1) opacity(.55)' }} />
      </span>
    )
  if (l.logoFichier)
    return (
      <span
        className="flex items-center justify-center flex-none"
        style={{ ...base, background: actif ? `linear-gradient(150deg, ${rgba(couleur, 0.75)}, ${couleur})` : 'linear-gradient(150deg, rgba(255,255,255,.9), rgba(225,230,240,.8))', opacity: actif ? 1 : 0.8 }}
      >
        <img
          src={l.logoFichier}
          alt=""
          draggable={false}
          style={{ width: taille * 0.5, height: taille * 0.5, filter: actif ? 'brightness(0) invert(1)' : 'grayscale(1) opacity(.45)' }}
        />
      </span>
    )
  return (
    <span
      className="flex items-center justify-center flex-none font-bold"
      style={{
        ...base,
        fontSize: taille * 0.28,
        background: actif ? `linear-gradient(150deg, ${rgba(couleur, 0.75)}, ${couleur})` : 'linear-gradient(150deg, rgba(255,255,255,.9), rgba(225,230,240,.8))',
        color: actif ? '#fff' : '#8A93A6',
        opacity: actif ? 1 : 0.8
      }}
    >
      {initiales(l.nom)}
    </span>
  )
}

export async function lancer(l: LogicielDetecte, version?: string) {
  if (l.typeCible !== 'web' && l.id !== 'parametres') annoncerLancement(l.aliasDe ?? l.id)
  const r = await api('lancer', l.id, version).catch((e: Error) => ({ ok: false, raison: e.message }))
  if (r?.ok && r.interne) maj({ onglet: r.interne })
  else if (r?.ok && r.web) ouvrirNavigateur(r.web)
  else if (r && !r.ok) toast(r.raison ?? 'Impossible de lancer', 'erreur')
  return r?.ok
}

export function Tuile({ l, couleur, delai = 0, taille = 60, apparition = true }: { l: LogicielDetecte; couleur: string; delai?: number; taille?: number; apparition?: boolean }) {
  const ref = useRef<HTMLButtonElement>(null)
  const [incl, setIncl] = useState({ x: 0, y: 0 })
  const [lancement, setLancement] = useState(false)
  const [secoue, setSecoue] = useState(false)
  const [menu, setMenu] = useState(false)
  const reduit = useMagasin((e) => e.reglages.animationsReduites)

  async function clic() {
    if (!l.installe && l.typeCible !== 'web') {
      jouer('erreur')
      setSecoue(true)
      setTimeout(() => {
        setSecoue(false)
        maj({ aInstaller: l.id })
      }, 380)
      return
    }
    if (l.versions && l.versions.length > 1) {
      jouer('pop')
      setMenu(true)
      return
    }
    jouer('pop')
    setLancement(true)
    setTimeout(() => setLancement(false), 700)
    await lancer(l)
  }

  function bouger(e: React.MouseEvent) {
    if (reduit || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    setIncl({ x: ((e.clientY - r.top) / r.height - 0.5) * -14, y: ((e.clientX - r.left) / r.width - 0.5) * 14 })
  }

  const installe = l.installe || l.typeCible === 'web'
  return (
    <div className="relative">
      <motion.button
        ref={ref}
        data-nav
        aria-label={`${l.nom}${installe ? '' : ', pas installé'}`}
        title={l.nomLong ?? l.nom}
        className={`border-0 bg-transparent flex flex-col items-center gap-2 py-[6px] px-0 w-full ${apparition ? 'apparait' : ''} ${secoue ? 'secoue' : ''}`}
        style={{ animationDelay: `${delai}ms`, perspective: 400 }}
        onMouseEnter={() => installe && jouer('tick')}
        onMouseMove={bouger}
        onMouseLeave={() => setIncl({ x: 0, y: 0 })}
        onClick={clic}
        whileTap={{ scale: 0.9 }}
        transition={{ type: 'spring', stiffness: 500, damping: 14 }}
      >
        <motion.span
          className="relative"
          animate={{ rotateX: incl.x, rotateY: incl.y, y: incl.x || incl.y ? -4 : 0, scale: incl.x || incl.y ? (installe ? 1.06 : 1.02) : 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 18 }}
          style={{ transformStyle: 'preserve-3d', display: 'block', filter: !installe && (incl.x || incl.y) ? 'saturate(.6)' : undefined }}
        >
          {installe && (incl.x !== 0 || incl.y !== 0) && <span aria-hidden className="absolute -inset-2 rounded-[24px]" style={{ background: rgba(couleur.startsWith('#') ? couleur : '#2F6BFF', 0.22), filter: 'blur(12px)' }} />}
          <span className="relative block">
            <IconeLogiciel l={l} couleur={couleur} taille={taille} />
          </span>
          <AnimatePresence>
            {lancement && (
              <motion.span className="absolute inset-0" initial={{ scale: 1, opacity: 0.9 }} animate={{ scale: 2.2, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: 'easeOut' }}>
                <IconeLogiciel l={l} couleur={couleur} taille={taille} />
              </motion.span>
            )}
          </AnimatePresence>
          {l.favori && (
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: '#fff', boxShadow: '0 2px 6px rgba(0,0,0,.15)' }}>
              <Icone nom="epingle" taille={11} couleur="#F2701F" epaisseur={2.2} />
            </span>
          )}
        </motion.span>
        <span className="text-[12px] leading-tight text-center" style={{ color: installe ? 'var(--texte)' : '#6B7488', maxWidth: taille + 30 }}>
          {l.nom}
        </span>
      </motion.button>

      <AnimatePresence>
        {menu && l.versions && (
          <motion.div
            className="verre absolute z-30 left-1/2 top-[70px] p-2 flex flex-col gap-1 min-w-[170px]"
            style={{ borderRadius: 18, x: '-50%', background: 'linear-gradient(165deg, var(--verre-haut), var(--verre-haut))' }}
            initial={{ opacity: 0, y: -6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.95 }}
            onMouseLeave={() => setMenu(false)}
          >
            <span className="text-[12px] px-2 pt-1" style={{ color: 'var(--texte2)' }}>
              Quelle version ?
            </span>
            {l.versions.map((v) => (
              <button
                key={v.exe}
                className="border-0 text-left text-[14px] font-medium rounded-xl px-3 py-2"
                style={{ background: 'transparent' }}
                onMouseEnter={(e) => ((e.currentTarget.style.background = 'var(--piste)'), jouer('tick'))}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                onClick={() => {
                  setMenu(false)
                  jouer('pop')
                  lancer(l, v.version)
                }}
              >
                Unreal Engine {v.version}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
