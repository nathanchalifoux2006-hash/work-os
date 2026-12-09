// Widgets de stats pour l'Accueil : ton temps d'écran, tes stats du jour, tes trophées, ta collection Élan.
// Ajoutés depuis « Personnaliser » → « Ajouter un widget », comme les autres.

import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Anneau, Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { api, formatDuree } from '../lib/api'
import type { Stats } from '../../../shared/types'
import { ContenuCoffre, TuileCoffre } from '../pages/Stats'
import { TempsEcran } from './TempsEcran'

function useStatsJour() {
  const [s, setS] = useState<Stats | null>(null)
  useEffect(() => {
    const charger = () => api('stats:completes', 'jour').then(setS).catch(() => {})
    charger()
    const t = setInterval(charger, 60_000)
    return () => clearInterval(t)
  }, [])
  return s
}

export function StatsDuJour() {
  const s = useStatsJour()
  const score = s?.aujourdhui.score ?? 0
  const couleur = score >= 67 ? '#10B981' : score >= 34 ? '#E5A50A' : '#E8364F'
  return (
    <Verre rayon={28} className="p-5 flex flex-col gap-3 h-full">
      <h2 className="m-0 text-[16px] font-bold flex items-center gap-2">
        <Icone nom="stats" taille={15} couleur="#2F6BFF" /> Aujourd’hui
      </h2>
      <div className="flex items-center gap-4">
        <Anneau valeur={score / 100} couleur={couleur} taille={64} epaisseur={7}>
          <span className="text-[15px] font-bold">{score}</span>
        </Anneau>
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-[24px] font-bold leading-none">{s ? formatDuree(s.aujourdhui.secondesCreation) : '…'}</span>
          <span className="text-[12.5px]" style={{ color: 'var(--texte2)' }}>
            de création · {s?.aujourdhui.pomodoros ?? 0} pomodoro{(s?.aujourdhui.pomodoros ?? 0) > 1 ? 's' : ''}
          </span>
          <span className="text-[12.5px] flex items-center gap-1" style={{ color: 'var(--texte2)' }}>
            <Icone nom="flamme" taille={12} couleur="#F2701F" /> Série de {s?.serie ?? 0} jour{(s?.serie ?? 0) > 1 ? 's' : ''}
          </span>
        </div>
      </div>
    </Verre>
  )
}

export function TempsEcranWidget() {
  return <TempsEcran periode="jour" />
}

export function TropheesWidget() {
  const s = useStatsJour()
  const [ouvert, setOuvert] = useState(false)
  const obtenus = s?.badges.filter((b) => b.obtenu).length ?? 0
  return (
    <div className="h-full flex flex-col">
      <TuileCoffre nom="Trophées" icone="trophee" degrade={['#FFD54A', '#F2701F']} detail={s ? `${obtenus} sur ${s.badges.length}` : '…'} ouvrir={() => setOuvert(true)} />
      <AnimatePresence>{ouvert && s && <ContenuCoffre id="trophees" badges={s.badges} s={s} fermer={() => setOuvert(false)} />}</AnimatePresence>
    </div>
  )
}

export function CollectionWidget() {
  const [c, setC] = useState<{ differentes: number; total: number; stock: number } | null>(null)
  const [ouvert, setOuvert] = useState(false)
  useEffect(() => {
    api('cartes:etat').then(setC).catch(() => {})
  }, [ouvert])
  return (
    <div className="h-full flex flex-col">
      <TuileCoffre nom="Cartes Élan" icone="calques" degrade={['#C084FC', '#6D28D9']} detail={c ? `${c.differentes} sur ${c.total}${c.stock ? ` · ${c.stock} booster${c.stock > 1 ? 's' : ''}` : ''}` : '…'} ouvrir={() => setOuvert(true)} />
      <AnimatePresence>{ouvert && <ContenuCoffre id="collection" fermer={() => setOuvert(false)} />}</AnimatePresence>
    </div>
  )
}
