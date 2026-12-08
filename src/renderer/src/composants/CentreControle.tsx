// Centre de contrôle : son, réseau, batterie, mode nuit, thème, réglages et alimentation.

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { Curseur } from './Verre'
import { Icone } from './Icone'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, useMagasin } from '../lib/store'
import type { useEtatSysteme } from './BarreHaut'

type Sys = ReturnType<typeof useEtatSysteme>

export function CentreControle({ sys, fermer, quitter, ouvrirReglages, basculerNuit }: { sys: Sys; fermer: () => void; quitter: () => void; ouvrirReglages: () => void; basculerNuit: () => void }) {
  const nuit = useMagasin((e) => e.etat?.nuitActive)
  const palettes = useMagasin((e) => e.theme?.palettes)
  const palette = useMagasin((e) => e.reglages.palette ?? 'verre')
  const sonsMuets = useMagasin((e) => !!e.reglages.sons?.muet)
  const [confirmer, setConfirmer] = useState<string | null>(null)
  // Rendu hors de la barre (portail) : un verre dans un verre ne se floute pas dans Chromium.
  const [pos] = useState(() => {
    const r = document.querySelector('[aria-label="Centre de contrôle"]')?.getBoundingClientRect()
    return r ? { top: r.bottom + 12, right: Math.max(12, window.innerWidth - r.right) } : { top: 90, right: 24 }
  })
  const son = sys.s?.son
  const reseau = sys.s?.reseau

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && fermer()
    const clic = (e: MouseEvent) => !(e.target as HTMLElement).closest('[data-centre]') && !(e.target as HTMLElement).closest('[aria-label="Centre de contrôle"]') && fermer()
    window.addEventListener('keydown', k)
    window.addEventListener('mousedown', clic)
    return () => {
      window.removeEventListener('keydown', k)
      window.removeEventListener('mousedown', clic)
    }
  }, [])

  async function alimentation(a: string) {
    if (a !== 'verrouiller' && confirmer !== a) return setConfirmer(a)
    jouer('whoosh')
    await api('systeme:alimentation', a)
  }

  const tuile = (actif: boolean): React.CSSProperties => ({ background: actif ? 'var(--accent)' : 'var(--piste)', color: actif ? '#fff' : 'var(--texte)' })
  const liste = Object.entries(palettes ?? {}).filter(([k]) => !k.startsWith('_')) as [string, any][]

  return createPortal(
    <motion.div
      data-centre
      className="verre fixed z-[80] p-4 flex flex-col gap-4"
      style={{ top: pos.top, right: pos.right, transformOrigin: 'top right', width: 360, borderRadius: 26, background: 'linear-gradient(165deg, color-mix(in srgb, var(--fond) 62%, transparent), color-mix(in srgb, var(--fond) 78%, transparent))', backdropFilter: 'blur(40px) saturate(190%)' }}
      initial={{ opacity: 0, y: -10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
    >
      <div className="grid grid-cols-2 gap-2">
        <button className="rounded-2xl border-0 p-3 flex items-center gap-2 text-left" style={tuile(!!reseau?.internet)} onClick={() => api('systeme:reseau-parametres')} title="Paramètres réseau de Windows">
          <Icone nom={reseau?.type === 'wifi' ? 'wifi' : 'reseau'} taille={18} couleur="currentColor" />
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold truncate">{reseau?.type === 'wifi' ? reseau.nom || 'Wi-Fi' : reseau?.type === 'ethernet' ? 'Ethernet' : 'Hors ligne'}</span>
            <span className="block text-[11px] opacity-80">{reseau?.internet ? (reseau.signal ? `Connecté · ${reseau.signal} %` : 'Connecté à Internet') : 'Pas d’Internet'}</span>
          </span>
        </button>
        <button className="rounded-2xl border-0 p-3 flex items-center gap-2 text-left" style={tuile(!!nuit)} onClick={() => (jouer('pop'), basculerNuit())}>
          <Icone nom="lune" taille={18} couleur="currentColor" />
          <span>
            <span className="block text-[13px] font-semibold">Mode nuit</span>
            <span className="block text-[11px] opacity-80">{nuit ? 'Activé' : 'Désactivé'}</span>
          </span>
        </button>
        <button
          className="rounded-2xl border-0 p-3 flex items-center gap-2 text-left"
          style={tuile(!sonsMuets)}
          onClick={async () => {
            const r = await api('reglages:modifier', { sons: { muet: !sonsMuets } })
            if (r) maj({ reglages: r })
          }}
        >
          <Icone nom={sonsMuets ? 'muet' : 'etincelle'} taille={18} couleur="currentColor" />
          <span>
            <span className="block text-[13px] font-semibold">Sons WorkOS</span>
            <span className="block text-[11px] opacity-80">{sonsMuets ? 'Coupés' : 'Activés'}</span>
          </span>
        </button>
        {sys.batterie ? (
          <div className="rounded-2xl p-3 flex items-center gap-2" style={tuile(false)}>
            <Icone nom="batterie" taille={18} />
            <span>
              <span className="block text-[13px] font-semibold">{Math.round(sys.batterie.niveau * 100)} %</span>
              <span className="block text-[11px]" style={{ color: 'var(--texte2)' }}>{sys.batterie.charge ? 'En charge' : 'Sur batterie'}</span>
            </span>
          </div>
        ) : (
          <button className="rounded-2xl border-0 p-3 flex items-center gap-2 text-left" style={tuile(false)} onClick={() => (fermer(), ouvrirReglages())}>
            <Icone nom="reglages" taille={18} />
            <span>
              <span className="block text-[13px] font-semibold">Réglages</span>
              <span className="block text-[11px]" style={{ color: 'var(--texte2)' }}>Mot de passe</span>
            </span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          className="w-9 h-9 rounded-xl border-0 flex items-center justify-center p-0 flex-none"
          style={{ background: 'var(--piste)' }}
          aria-label={son?.muet ? 'Réactiver le son' : 'Couper le son'}
          onClick={async () => {
            await api('systeme:muet', !son?.muet)
            sys.setS((x: any) => x && { ...x, son: { ...x.son, muet: !son?.muet } })
          }}
        >
          <Icone nom={son?.muet ? 'muet' : 'volume'} taille={16} />
        </button>
        {son && (
          <Curseur
            key={String(Math.round(son.volume * 100))}
            valeur={Math.round(son.volume * 100)}
            couleur="var(--accent)"
            label="Volume"
            className="flex-1"
            onChange={(v) => {
              api('systeme:volume', v / 100)
              sys.setS((x: any) => x && { ...x, son: { volume: v / 100, muet: false } })
            }}
          />
        )}
        <span className="text-[12px] w-9 text-right" style={{ color: 'var(--texte2)', fontVariantNumeric: 'tabular-nums' }}>
          {son ? Math.round(son.volume * 100) : '–'}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-semibold" style={{ color: 'var(--texte2)' }}>
          Thème
        </span>
        <div className="flex gap-2 flex-wrap">
          {liste.map(([id, p]) => (
            <button
              key={id}
              title={p.nom}
              aria-label={`Thème ${p.nom}`}
              className="w-8 h-8 rounded-full border-0 p-0"
              style={{ background: `conic-gradient(${p.taches.join(',')}, ${p.taches[0]})`, boxShadow: id === palette ? `0 0 0 2px var(--fond), 0 0 0 4px ${p.accent}` : `inset 0 0 0 1px rgba(0,0,0,.08)` }}
              onClick={async () => {
                jouer('whoosh')
                const r = await api('reglages:modifier', { palette: id })
                if (r) maj({ reglages: r })
              }}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {(
          [
            ['verrouiller', 'cadenas', 'Verrouiller'],
            ['veille', 'lune', 'Veille'],
            ['redemarrer', 'rafraichir', 'Redémarrer'],
            ['eteindre', 'alimentation', 'Éteindre']
          ] as const
        ).map(([a, ic, nom]) => (
          <button
            key={a}
            className="rounded-2xl border-0 py-2 flex flex-col items-center gap-1 text-[11px] font-medium"
            style={{ background: confirmer === a ? '#E8364F' : 'var(--piste)', color: confirmer === a ? '#fff' : 'var(--texte)' }}
            onClick={() => alimentation(a)}
          >
            <Icone nom={ic} taille={17} couleur="currentColor" />
            {confirmer === a ? 'Confirmer ?' : nom}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        {sys.batterie && (
          <button className="btn-verre h-10 flex-1 text-[13px] flex items-center justify-center gap-2" onClick={() => (fermer(), ouvrirReglages())}>
            <Icone nom="reglages" taille={15} /> Réglages
          </button>
        )}
        <button className="btn-noir h-10 flex-1 text-[13px] flex items-center justify-center gap-2" onClick={() => (fermer(), quitter())}>
          <Icone nom="sortie" taille={15} couleur="currentColor" /> Quitter WorkOS
        </button>
      </div>
    </motion.div>,
    document.body
  )
}
