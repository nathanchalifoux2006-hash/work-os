// Petits widgets de la barre du bas, au choix (Réglages → Widgets de la barre, ou clic droit sur la barre).
// Pomodoro, Musique (clic : panneau Musique flottant par-dessus ton logiciel), Horloge, Série, Ressources, Volume.

import { Vinyle } from './composants/Vinyle'
import { useEffect, useState } from 'react'
import { api, formatMinuteur } from './lib/api'
import { jouer } from './lib/sons'
import { useMagasin } from './lib/store'
import { Icone } from './composants/Icone'

export const WIDGETS_BARRE = [
  { id: 'pomodoro', nom: 'Pomodoro', largeur: 110 },
  { id: 'musique', nom: 'Musique', largeur: 330 },
  { id: 'horloge', nom: 'Horloge', largeur: 96 },
  { id: 'serie', nom: 'Série', largeur: 100 },
  { id: 'ressources', nom: 'Processeur et mémoire', largeur: 128 },
  { id: 'volume', nom: 'Volume', largeur: 84 }
] as const
export const WIDGETS_BARRE_DEFAUT = ['pomodoro', 'musique', 'horloge']

interface Couleurs {
  texte: string
  texte2: string
  pastille: string
  sombre: boolean
}

function Pomodoro({ c }: { c: Couleurs }) {
  const p = useMagasin((e) => e.etat?.pomodoro)
  if (!p) return null
  const couleur = p.phase === 'travail' ? '#4F7CFF' : '#10B981'
  return (
    <button className="border-0 rounded-full flex items-center gap-2 h-10 px-3 flex-none" style={{ background: c.pastille, color: c.texte }} aria-label={p.enCours ? 'Mettre le pomodoro en pause' : 'Démarrer le pomodoro'} onClick={() => (jouer('pop'), api(p.enCours ? 'pomo:pause' : 'pomo:demarrer'))}>
      <Icone nom={p.enCours ? 'pause' : 'lecture'} taille={12} couleur={couleur} epaisseur={2.6} />
      <span className="text-[15px] font-bold" style={{ fontVariantNumeric: 'tabular-nums', color: couleur }}>
        {formatMinuteur(p.restant)}
      </span>
    </button>
  )
}

function Musique({ c }: { c: Couleurs }) {
  const m = useMagasin((e) => e.etat?.morceau)
  const musiqueSecondes = useMagasin((e) => e.etat?.musiqueSecondes ?? 0)
  return (
    <div className="flex items-center gap-1 flex-none rounded-full pl-1 pr-1 h-12" style={{ background: c.pastille }}>
      <button className="border-0 bg-transparent flex items-center gap-2 pl-1 pr-2 h-full text-left" aria-label="Ouvrir le panneau Musique" onClick={() => (jouer('pop'), api('dock:musique'))}>
        <Vinyle secondes={musiqueSecondes} lecture={!!m?.lecture} />
        <span className="flex flex-col min-w-0" style={{ width: 150 }}>
          <span className="text-[12px] font-semibold truncate">{m?.titre || 'Musique'}</span>
          <span className="text-[10.5px] truncate" style={{ color: c.texte2 }}>
            {m?.artiste || (m?.titre ? '' : 'Ouvrir Spotify, Apple Music…')}
          </span>
        </span>
      </button>
      {(
        [
          ['precedent', 'prev', 'Précédent'],
          [m?.lecture ? 'pause' : 'lecture', 'play', 'Lecture / pause'],
          ['suivant', 'next', 'Suivant']
        ] as const
      ).map(([ic, a, label]) => (
        <button key={a} className="border-0 rounded-full w-9 h-9 flex items-center justify-center p-0 flex-none" style={{ background: a === 'play' ? c.texte : 'transparent' }} aria-label={label} onClick={() => (jouer('pop'), api('media', a))}>
          <Icone nom={ic} taille={13} couleur={a === 'play' ? (c.sombre ? '#0F1424' : '#fff') : c.texte} epaisseur={2.4} />
        </button>
      ))}
    </div>
  )
}

function Horloge({ c }: { c: Couleurs }) {
  const [d, setD] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setD(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="flex flex-col items-end justify-center flex-none px-2 leading-tight">
      <span className="text-[13.5px] font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {d.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })}
      </span>
      <span className="text-[11px]" style={{ color: c.texte2 }}>
        {d.toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' })}
      </span>
    </div>
  )
}

function Serie({ c }: { c: Couleurs }) {
  const [r, setR] = useState<{ serie: number; secondesCreation: number; seuilSerie?: number } | null>(null)
  useEffect(() => {
    const charger = () => api('stats:resume').then((x) => x && setR(x)).catch(() => {})
    charger()
    const t = setInterval(charger, 60_000)
    return () => clearInterval(t)
  }, [])
  const reste = r ? Math.ceil(((r.seuilSerie ?? 3600) - r.secondesCreation) / 60) : 0
  return (
    <div className="flex items-center gap-2 h-10 px-3 rounded-full flex-none" style={{ background: c.pastille }}>
      <span className="text-[16px]">🔥</span>
      <span className="flex flex-col leading-tight">
        <span className="text-[13px] font-bold">{r?.serie ?? 0} j</span>
        <span className="text-[10px]" style={{ color: c.texte2 }}>
          {reste > 0 ? `encore ${reste} min` : 'validé'}
        </span>
      </span>
    </div>
  )
}

function Ressources({ c }: { c: Couleurs }) {
  const [r, setR] = useState<{ cpu: number; ram: number } | null>(null)
  useEffect(() => {
    const charger = () => api('systeme:ressources').then((x) => x && setR(x)).catch(() => {})
    charger()
    const t = setInterval(charger, 3000)
    return () => clearInterval(t)
  }, [])
  const barre = (v: number, couleur: string) => (
    <span className="w-10 h-[5px] rounded-full overflow-hidden" style={{ background: c.pastille }}>
      <span className="block h-full rounded-full" style={{ width: `${v}%`, background: couleur, transition: 'width .6s' }} />
    </span>
  )
  return (
    <button className="border-0 bg-transparent flex flex-col justify-center gap-[5px] flex-none px-2 text-[10.5px] text-left" style={{ color: c.texte2 }} aria-label="Ouvrir le moniteur du PC" onClick={() => (jouer('pop'), api('dock:moniteur'))}>
      <span className="flex items-center gap-2">
        <span className="w-8">CPU</span>
        {barre(r?.cpu ?? 0, (r?.cpu ?? 0) > 85 ? '#E8364F' : '#4F7CFF')}
        <span className="w-7 text-right" style={{ color: c.texte }}>
          {r?.cpu ?? 0}%
        </span>
      </span>
      <span className="flex items-center gap-2">
        <span className="w-8">RAM</span>
        {barre(r?.ram ?? 0, (r?.ram ?? 0) > 85 ? '#E8364F' : '#10B981')}
        <span className="w-7 text-right" style={{ color: c.texte }}>
          {r?.ram ?? 0}%
        </span>
      </span>
    </button>
  )
}

function Volume({ c }: { c: Couleurs }) {
  const [s, setS] = useState<{ volume: number; muet: boolean } | null>(null)
  const charger = () => api('systeme:etat').then((x) => x?.son && setS(x.son)).catch(() => {})
  useEffect(() => {
    charger()
    const t = setInterval(charger, 5000)
    return () => clearInterval(t)
  }, [])
  const v = Math.round((s?.volume ?? 0) * 100)
  return (
    <button
      className="border-0 rounded-full flex items-center gap-2 h-10 px-3 flex-none"
      style={{ background: c.pastille, color: c.texte }}
      aria-label={`Volume ${v} %, molette pour régler, clic pour couper`}
      onClick={() => api('systeme:muet', !s?.muet).then(charger)}
      onWheel={(e) => {
        const n = Math.max(0, Math.min(1, (s?.volume ?? 0) + (e.deltaY < 0 ? 0.05 : -0.05)))
        setS((x) => (x ? { ...x, volume: n } : x))
        api('systeme:volume', n)
      }}
    >
      <Icone nom={s?.muet || v === 0 ? 'muet' : 'volume'} taille={15} />
      <span className="text-[12.5px] font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {s?.muet ? '—' : `${v}%`}
      </span>
    </button>
  )
}

export function WidgetsBarre({ ids, c }: { ids: string[]; c: Couleurs }) {
  return (
    <>
      {ids.map((id) =>
        id === 'pomodoro' ? <Pomodoro key={id} c={c} /> : id === 'musique' ? <Musique key={id} c={c} /> : id === 'horloge' ? <Horloge key={id} c={c} /> : id === 'serie' ? <Serie key={id} c={c} /> : id === 'ressources' ? <Ressources key={id} c={c} /> : id === 'volume' ? <Volume key={id} c={c} /> : null
      )}
    </>
  )
}
