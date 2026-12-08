import { useEffect, useState } from 'react'
import { Verre } from './Verre'
import { Icone, LogoWorkOS } from './Icone'
import { jouer } from '../lib/sons'
import { maj, useMagasin, type Onglet } from '../lib/store'
import { SelecteurTheme } from './SelecteurTheme'

const ONGLETS: { id: Onglet; nom: string }[] = [
  { id: 'accueil', nom: 'Accueil' },
  { id: 'projets', nom: 'Projets' },
  { id: 'stats', nom: 'Stats' },
  { id: 'tutos', nom: 'Tutos' }
]
const L = 104

function Horloge() {
  const [d, setD] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setD(new Date()), 5000)
    return () => clearInterval(t)
  }, [])
  return (
    <span className="text-[15px] font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
      {d.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })}
    </span>
  )
}

export function BarreHaut({ quitter, ouvrirReglages, basculerNuit }: { quitter: () => void; ouvrirReglages: () => void; basculerNuit: () => void }) {
  const onglet = useMagasin((e) => e.onglet)
  const nuit = useMagasin((e) => e.etat?.nuitActive)
  const sombre = useMagasin((e) => e.sombre)
  const modeDev = useMagasin((e) => e.modeDev)
  const panneau = useMagasin((e) => e.panneau)
  const i = ONGLETS.findIndex((o) => o.id === onglet)

  return (
    <Verre as="header" rayon={999} className="flex items-center gap-4 flex-wrap" style={{ padding: '8px 10px 8px 16px' }}>
      <div className="flex items-center gap-[10px]">
        <LogoWorkOS />
        <span className="text-[17px] font-semibold tracking-tight">WorkOS</span>
        {modeDev && (
          <span className="text-[11px] font-semibold rounded-full px-2 py-[3px]" style={{ background: 'rgba(47,107,255,.12)', color: 'var(--accent)' }} title="MODE_DEV : le verrouillage est désactivé">
            DEV
          </span>
        )}
      </div>

      <nav aria-label="Navigation" className="relative mx-auto flex rounded-full p-1" style={{ background: 'var(--piste)' }}>
        <span
          aria-hidden="true"
          className="absolute top-1 left-1 rounded-full"
          style={{
            width: L,
            height: 36,
            background: sombre ? 'rgba(255,255,255,.14)' : '#fff',
            boxShadow: '0 4px 14px -4px rgba(30,45,90,.25), inset 0 1px 0 #fff',
            transform: `translateX(${Math.max(0, i) * L}px)`,
            opacity: i < 0 ? 0 : 1,
            transition: 'transform .55s cubic-bezier(.3,1.45,.45,1), opacity .3s'
          }}
        />
        {ONGLETS.map((o) => (
          <button
            key={o.id}
            aria-pressed={o.id === onglet}
            onMouseEnter={() => jouer('tick')}
            onClick={() => {
              jouer('onglet')
              maj({ onglet: o.id })
            }}
            className="relative border-0 bg-transparent rounded-full text-[14px]"
            style={{ width: L, height: 36, fontWeight: o.id === onglet ? 600 : 500, color: o.id === onglet ? 'var(--texte)' : 'var(--texte2)' }}
          >
            {o.nom}
          </button>
        ))}
      </nav>

      <div className="flex items-center gap-[10px]">
        <button
          onClick={basculerNuit}
          className="w-11 h-11 flex items-center justify-center rounded-full border-0"
          style={{ color: nuit ? '#A15C12' : 'var(--texte2)', background: nuit ? 'rgba(255,190,120,.3)' : 'var(--piste)' }}
          aria-pressed={!!nuit}
          aria-label="Mode nuit"
          title="Mode nuit : tons chauds et luminosité réduite"
        >
          <Icone nom="lune" taille={17} couleur="currentColor" epaisseur={2} />
        </button>
        <Horloge />
        <SelecteurTheme />
        {(['musique', 'messages'] as const).map((p) => (
          <button
            key={p}
            className="souleve w-11 h-11 rounded-full flex items-center justify-center p-0"
            style={{ border: '1px solid var(--verre-bord)', background: panneau === p ? 'var(--bouton)' : 'var(--verre-haut)', color: panneau === p ? 'var(--bouton-texte)' : undefined }}
            aria-label={p === 'musique' ? 'Musique' : 'Messages'}
            title={p === 'musique' ? 'Musique (Spotify, Apple Music, YouTube Music…)' : 'Messages (Instagram sans Reels, Snapchat, WhatsApp…)'}
            onClick={() => (jouer('whoosh'), maj({ panneau: panneau === p ? null : p }))}
          >
            <Icone nom={p === 'musique' ? 'note' : 'message'} taille={18} epaisseur={1.8} />
          </button>
        ))}
        <button
          className="souleve w-11 h-11 rounded-full flex items-center justify-center p-0"
          style={{ border: '1px solid var(--verre-bord)', background: onglet === 'navigateur' ? 'var(--bouton)' : 'var(--verre-haut)', color: onglet === 'navigateur' ? 'var(--bouton-texte)' : undefined }}
          aria-label="Navigateur (sites autorisés)"
          title="Navigateur (sites autorisés)"
          onClick={() => (jouer('onglet'), maj({ onglet: 'navigateur' }))}
        >
          <Icone nom="globe" taille={18} epaisseur={1.8} />
        </button>
        <button
          className="souleve w-11 h-11 rounded-full flex items-center justify-center p-0"
          style={{ border: '1px solid var(--verre-bord)', background: 'var(--verre-haut)' }}
          aria-label="Réglages (mot de passe requis)"
          title="Réglages"
          onClick={ouvrirReglages}
        >
          <Icone nom="reglages" taille={18} epaisseur={1.8} />
        </button>
        <button
          className="souleve w-11 h-11 rounded-full flex items-center justify-center p-0"
          style={{ border: '1px solid var(--verre-bord)', background: 'var(--verre-haut)' }}
          aria-label="Quitter WorkOS (mot de passe requis)"
          title="Quitter WorkOS"
          onClick={quitter}
        >
          <Icone nom="cadenas" taille={18} epaisseur={1.8} />
        </button>
      </div>
    </Verre>
  )
}
