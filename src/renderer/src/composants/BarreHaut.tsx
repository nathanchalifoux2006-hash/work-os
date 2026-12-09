// Barre du haut de WorkOS (refaite) : logo, onglets, applis intégrées, et une capsule d'état (réseau, son,
// batterie, heure) qui ouvre le Centre de contrôle. Plus de rangée de boutons ronds.

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Verre } from './Verre'
import { Icone, LogoWorkOS } from './Icone'
import { CentreControle } from './CentreControle'
import { api, ecouter } from '../lib/api'
import { jouer } from '../lib/sons'
import { lire, maj, ouvrirNavigateur, ouvrirPanneau, useMagasin, type Onglet } from '../lib/store'

const ONGLETS: { id: Onglet; nom: string }[] = [
  { id: 'accueil', nom: 'Accueil' },
  { id: 'projets', nom: 'Projets' },
  { id: 'fichiers', nom: 'Fichiers' },
  { id: 'stats', nom: 'Stats' },
  { id: 'tutos', nom: 'Tutos' }
]
const L = 96

export interface EtatSysteme {
  reseau: { type: string; nom: string; signal?: number; internet: boolean }
  son: { volume: number; muet: boolean }
}

export function useEtatSysteme() {
  const [s, setS] = useState<EtatSysteme | null>(null)
  const [batterie, setBatterie] = useState<{ niveau: number; charge: boolean } | null>(null)
  useEffect(() => {
    const charger = () => api('systeme:etat').then(setS).catch(() => {})
    charger()
    const t = setInterval(charger, 4000)
    ;(navigator as any).getBattery?.().then((b: any) => {
      const lire = () =>
        // ordinateur fixe (pas de batterie) : rien à afficher
        setBatterie(b.charging && b.level === 1 && (b.chargingTime === 0 || b.chargingTime === Infinity) && b.dischargingTime === Infinity ? null : { niveau: b.level, charge: b.charging })
      lire()
      b.addEventListener('levelchange', lire)
      b.addEventListener('chargingchange', lire)
    })
    return () => clearInterval(t)
  }, [])
  return { s, setS, batterie }
}

/** « Activité en direct » : pendant un Pomodoro, la capsule d'état montre le temps restant et un petit anneau. */
function ActiviteDirecte() {
  const p = useMagasin((e) => e.etat?.pomodoro)
  const actif = !!p?.enCours
  return (
    <AnimatePresence initial={false}>
      {actif && p && (
        <motion.span
          key="pomo"
          className="flex items-center gap-[6px] overflow-hidden"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 'auto', opacity: 1, transition: { type: 'spring', stiffness: 420, damping: 34 } }}
          exit={{ width: 0, opacity: 0, transition: { duration: 0.18 } }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="flex-none">
            <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2.4" />
            <circle
              cx="8"
              cy="8"
              r="6"
              fill="none"
              stroke={p.phase === 'travail' ? '#F2701F' : '#10B981'}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray={`${37.7 * (1 - p.restant / Math.max(1, p.total))} 37.7`}
              transform="rotate(-90 8 8)"
              style={{ transition: 'stroke-dasharray 1s linear' }}
            />
          </svg>
          <span className="chiffres text-[13px] font-semibold whitespace-nowrap">
            {Math.floor(p.restant / 60)}:{String(p.restant % 60).padStart(2, '0')}
          </span>
          <span className="w-px h-4 flex-none" style={{ background: 'currentColor', opacity: 0.2 }} />
        </motion.span>
      )}
    </AnimatePresence>
  )
}

function Horloge() {
  const [d, setD] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setD(new Date()), 5000)
    return () => clearInterval(t)
  }, [])
  return (
    <span className="text-[14px] font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
      {d.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })}
    </span>
  )
}

export function BarreHaut({ quitter, ouvrirReglages, basculerNuit }: { quitter: () => void; ouvrirReglages: () => void; basculerNuit: () => void }) {
  const onglet = useMagasin((e) => e.onglet)
  const sombre = useMagasin((e) => e.sombre)
  const modeDev = useMagasin((e) => e.modeDev)
  const panneau = useMagasin((e) => e.panneau)
  const [centre, setCentre] = useState(false)
  // bouton Réglages de la barre du bas
  useEffect(() => ecouter('ouvrir-centre', () => setCentre(true)), [])
  const sys = useEtatSysteme()
  const i = ONGLETS.findIndex((o) => o.id === onglet)
  const son = sys.s?.son
  const reseau = sys.s?.reseau

  return (
    <Verre as="header" rayon={24} className="flex items-center gap-3" style={{ padding: '8px 8px 8px 12px' }}>
      <button className="flex items-center gap-[10px] border-0 bg-transparent p-0" onClick={() => (jouer('onglet'), maj({ onglet: 'accueil', panneau: null }), api('trophee:logo').catch(() => {}))} aria-label="Accueil">
        <LogoWorkOS taille={36} />
        <span className="text-[17px] font-bold tracking-tight">WorkOS</span>
        {modeDev && (
          <span className="text-[10px] font-bold rounded-full px-2 py-[2px]" style={{ background: 'rgba(79,124,255,.14)', color: 'var(--accent)' }} title="MODE_DEV : le verrouillage est désactivé">
            DEV
          </span>
        )}
      </button>

      <nav aria-label="Navigation" className="relative mx-auto flex rounded-2xl p-1" style={{ background: 'var(--piste)' }}>
        <span
          aria-hidden="true"
          className="absolute top-1 left-1 rounded-xl"
          style={{
            width: L,
            height: 36,
            background: sombre ? 'rgba(255,255,255,.16)' : '#fff',
            boxShadow: '0 4px 14px -4px rgba(30,45,90,.25), inset 0 1px 0 rgba(255,255,255,.9)',
            transform: `translateX(${Math.max(0, i) * L}px)`,
            opacity: i < 0 ? 0 : 1,
            transition: 'transform .5s cubic-bezier(.3,1.4,.45,1), opacity .3s'
          }}
        />
        {ONGLETS.map((o) => (
          <button
            key={o.id}
            aria-pressed={o.id === onglet}
            onMouseEnter={() => jouer('tick')}
            onClick={() => (jouer('onglet'), maj({ onglet: o.id, panneau: null }))}
            className="relative border-0 bg-transparent rounded-xl text-[14px]"
            style={{ width: L, height: 36, fontWeight: o.id === onglet ? 650 : 500, color: o.id === onglet ? 'var(--texte)' : 'var(--texte2)' }}
          >
            {o.nom}
          </button>
        ))}
      </nav>

      <div className="flex items-center gap-1 rounded-2xl p-1" style={{ background: 'var(--piste)' }}>
        {(
          [
            ['musique', 'note', 'Musique'],
            ['messages', 'message', 'Messages'],
            ['navigateur', 'globe', 'Navigateur']
          ] as const
        ).map(([id, ic, nom]) => {
          const actif = id === 'navigateur' ? onglet === 'navigateur' : panneau === id
          return (
            <button
              key={id}
              className="w-9 h-9 rounded-xl border-0 flex items-center justify-center p-0 transition-colors"
              style={{ background: actif ? 'var(--bouton)' : 'transparent', color: actif ? 'var(--bouton-texte)' : 'var(--texte)' }}
              aria-label={nom}
              title={nom}
              onMouseEnter={() => jouer('tick')}
              onClick={() => {
                jouer('whoosh')
                if (id === 'navigateur') ouvrirNavigateur('')
                else ouvrirPanneau(id)
              }}
            >
              <Icone nom={ic} taille={17} epaisseur={1.9} />
            </button>
          )
        })}
      </div>

      <div className="relative">
        <button
          className="h-11 rounded-2xl border-0 flex items-center gap-3 pl-3 pr-4"
          style={{ background: centre ? 'var(--bouton)' : 'var(--piste)', color: centre ? 'var(--bouton-texte)' : 'var(--texte)' }}
          aria-label="Centre de contrôle"
          aria-expanded={centre}
          title="Centre de contrôle : son, réseau, thème, alimentation"
          onClick={() => (jouer('pop'), setCentre((c) => !c))}
        >
          <ActiviteDirecte />
          <Icone nom={reseau?.type === 'wifi' ? 'wifi' : 'reseau'} taille={16} couleur={reseau && !reseau.internet ? '#E8364F' : 'currentColor'} />
          <Icone nom={son?.muet || son?.volume === 0 ? 'muet' : 'volume'} taille={16} />
          {sys.batterie && (
            <span className="flex items-center gap-1 text-[12px] font-semibold">
              <Icone nom="batterie" taille={16} couleur={sys.batterie.niveau < 0.15 && !sys.batterie.charge ? '#E8364F' : 'currentColor'} />
              {Math.round(sys.batterie.niveau * 100)} %
            </span>
          )}
          <Horloge />
        </button>
        <AnimatePresence>{centre && <CentreControle sys={sys} fermer={() => setCentre(false)} quitter={quitter} ouvrirReglages={ouvrirReglages} basculerNuit={basculerNuit} />}</AnimatePresence>
      </div>
    </Verre>
  )
}
