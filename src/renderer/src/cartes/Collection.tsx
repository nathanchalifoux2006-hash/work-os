// Onglet Stats → Collection Élan : progression, séries, éclats d'étoile, garantie, et le classeur des 142 cartes.
// Économie : les cartes hors de l'écran ne sont pas dessinées (content-visibility) et leurs animations sont en pause.

import { useEffect, useState } from 'react'
import { Anneau, Verre } from '../composants/Verre'
import { api, ecouter, formatDuree } from '../lib/api'
import { jouer } from '../lib/sons'
import { CARTES, COUT_FABRIQUER, fabricable, RARETES, SERIES, SERIE_ECLAT, carte } from '../../../shared/cartes'
import { Carte } from './Carte'

interface Resume {
  stock: number
  eclats: number
  collection: Record<number, number>
  ouverts: number
  brillantsOuverts: number
  sansLegendaire: number
  garantie: number
  differentes: number
  total: number
  prochainDans: number
}
type Filtre = 'toutes' | 'manquantes' | 'doubles' | number

const pad = (n: number) => String(n).padStart(3, '0')
const L = 112

export function Collection() {
  const [e, setE] = useState<Resume | null>(null)
  const [filtre, setFiltre] = useState<Filtre>('toutes')
  const [zoom, setZoom] = useState<number | null>(null)
  useEffect(() => {
    api('cartes:etat').then((r) => r && setE(r)).catch(() => {})
    return ecouter('cartes', setE)
  }, [])
  useEffect(() => {
    if (zoom === null) return
    const k = (ev: KeyboardEvent) => ev.key === 'Escape' && setZoom(null)
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [zoom])
  if (!e) return null
  const nb = (n: number) => e.collection[n] ?? 0
  const liste = CARTES.filter((c) => (filtre === 'toutes' ? true : filtre === 'manquantes' ? !nb(c.n) : filtre === 'doubles' ? nb(c.n) > 1 : c.serie === filtre))
  const chip = (id: Filtre, nom: string) => (
    <button key={String(id)} className="border-0 rounded-full h-8 px-3 text-[12.5px]" style={{ background: filtre === id ? 'var(--bouton)' : 'var(--piste)', color: filtre === id ? 'var(--bouton-texte)' : 'var(--texte2)', fontWeight: filtre === id ? 600 : 500 }} onClick={() => (jouer('onglet'), setFiltre(id))}>
      {nom}
    </button>
  )
  return (
    <Verre rayon={28} className="p-6 flex flex-col gap-5">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h2 className="m-0 text-[17px] font-bold">Collection Élan</h2>
          <div className="text-[13px] mt-1" style={{ color: 'var(--texte2)' }}>
            30 minutes de création = 1 booster de 5 cartes. Prochain booster dans {formatDuree(e.prochainDans)} de création.
          </div>
        </div>
        {e.stock > 0 && (
          <button className="border-0 rounded-full h-10 px-5 text-[13.5px] font-semibold text-white" style={{ background: 'linear-gradient(135deg,#5B9BFF,#2F6BFF)', boxShadow: '0 6px 18px rgba(47,107,255,.35)' }} onClick={() => (jouer('pop'), api('cartes:ouvrir', null))}>
            Ouvrir un booster{e.stock > 1 ? ` (${e.stock})` : ''}
          </button>
        )}
      </div>

      <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        <div className="flex items-center gap-4">
          <Anneau valeur={e.differentes / e.total} couleur="#F0B429" taille={86} epaisseur={9}>
            <span className="text-[14px] font-bold">{Math.round((e.differentes / e.total) * 100)} %</span>
          </Anneau>
          <div className="flex flex-col gap-1 text-[13px]">
            <span className="text-[22px] font-bold" style={{ color: 'var(--texte)' }}>
              {e.differentes} / {e.total}
            </span>
            <span style={{ color: 'var(--texte2)' }}>✦ {e.eclats} éclats d’étoile</span>
            <span style={{ color: 'var(--texte2)' }}>
              Garantie Légendaire : {e.sansLegendaire} / {e.garantie}
            </span>
            <span style={{ color: 'var(--texte2)' }}>
              {e.ouverts} booster{e.ouverts > 1 ? 's' : ''} ouvert{e.ouverts > 1 ? 's' : ''}
              {e.brillantsOuverts ? ` · ${e.brillantsOuverts} brillant${e.brillantsOuverts > 1 ? 's' : ''}` : ''}
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          {SERIES.map((s, i) => {
            const cs = CARTES.filter((c) => c.serie === i)
            const ok = cs.filter((c) => nb(c.n)).length
            return (
              <div key={s.nom} className="grid items-center gap-2 text-[12px]" style={{ gridTemplateColumns: '120px 1fr 44px' }}>
                <span className="truncate">{s.nom}</span>
                <span className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--piste)' }}>
                  <span className="block h-full rounded-full" style={{ width: `${(ok / cs.length) * 100}%`, background: s.couleur }} />
                </span>
                <span className="text-right tabular-nums" style={{ color: 'var(--texte2)' }}>
                  {ok}/{cs.length}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {chip('toutes', 'Toutes')}
        {SERIES.map((s, i) => chip(i, i === SERIE_ECLAT ? 'Éclat ✦' : s.nom))}
        {chip('manquantes', 'Manquantes')}
        {chip('doubles', 'Doubles')}
      </div>

      <div className="ce-grille grid gap-3.5 justify-items-center" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${L + 6}px, 1fr))` }}>
        {liste.map((c) => {
          const k = nb(c.n)
          if (k)
            return (
              <div key={c.n} className="relative">
                <Carte n={c.n} taille={L} onClick={() => (jouer('pop'), setZoom(c.n))} />
                {k > 1 && (
                  <span className="absolute -top-2 -right-2 rounded-full px-2 h-5 text-[11px] font-bold leading-5 text-white" style={{ background: '#2F6BFF' }}>
                    ×{k}
                  </span>
                )}
              </div>
            )
          const cout = COUT_FABRIQUER[c.r]
          const peut = fabricable(c) && cout !== undefined && e.eclats >= cout
          return (
            <div key={c.n} className="ce-trou" style={{ width: L, height: L * 1.4 }}>
              <span className="text-[15px]">{pad(c.n)}</span>
              <span className="text-[11px] font-medium">{RARETES[c.r].nom}</span>
              <span className="w-2 h-2 rounded-full" style={{ background: SERIES[c.serie].couleur }} />
              {peut && (
                <button className="border-0 rounded-full h-7 px-2.5 mt-1 text-[11px] font-semibold text-white" style={{ background: '#7B4DFF', opacity: 1 }} onClick={() => api('cartes:fabriquer', c.n).then((ok) => ok && (jouer('succes'), setZoom(c.n)))}>
                  Fabriquer · {cout} ✦
                </button>
              )}
            </div>
          )
        })}
      </div>

      {zoom !== null && carte(zoom) && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4" style={{ background: 'rgba(6,8,20,.72)' }} onClick={() => setZoom(null)}>
          <div onClick={(ev) => ev.stopPropagation()}>
            <Carte n={zoom} taille={Math.min(340, innerHeight * 0.62 / 1.4)} vivante />
          </div>
          <div className="text-white text-[13px] opacity-80 text-center" style={{ maxWidth: 420 }}>
            {carte(zoom).dessin}
            {nb(zoom) > 1 ? ` · ×${nb(zoom)}` : ''}
          </div>
        </div>
      )}
    </Verre>
  )
}
