// Stats → Temps d'écran : création, distraction et le reste (même quand WorkOS est en arrière-plan),
// ce qui te distrait le plus, et ce que ça représente sur une vie si tu gardes ce rythme.

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { api, formatDuree } from '../lib/api'
import { maj } from '../lib/store'

interface Ecran {
  total: number
  creation: number
  distraction: number
  autre: number
  jours: number
  distractionParJour: number
  creationParJour: number
  sources: { nom: string; secondes: number }[]
  age: number | null
  anneesRestantes: number
  vie: { anneesPleines: number; anneesEveillees: number; jours: number }
  vieCreation: { anneesPleines: number; anneesEveillees: number; jours: number }
  arrierePlan: boolean
}

const ans = (x: number) => {
  if (x < 1) return `${Math.round(x * 12)} mois`
  const v = x.toLocaleString('fr-CA', { maximumFractionDigits: 1 })
  return `${v} an${x >= 2 ? 's' : ''}`
}

export function TempsEcran({ periode }: { periode: 'jour' | 'semaine' | 'mois' }) {
  const [e, setE] = useState<Ecran | null>(null)
  const [age, setAge] = useState('')
  const charger = () => api('stats:ecran', periode).then((x: Ecran) => x && (setE(x), setAge(x.age ? String(x.age) : ''))).catch(() => {})
  useEffect(() => {
    charger()
  }, [periode])

  if (!e) return null
  const pct = (v: number) => (e.total ? (v / e.total) * 100 : 0)
  async function sauverAge() {
    const n = Number(age)
    if (!n || n < 5 || n > 110) return
    const r = await api('reglages:modifier', { age: n })
    maj({ reglages: r })
    charger()
  }

  return (
    <Verre rayon={28} className="p-6 flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="m-0 text-[17px] font-bold">Temps d’écran</h2>
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            Tes applis et les sites visités{e.arrierePlan ? ', même quand WorkOS est fermé (il compte en arrière-plan)' : ''}. Moyenne sur {e.jours} jour{e.jours > 1 ? 's' : ''}.
          </span>
        </div>
        <span className="text-[13px] font-semibold">{formatDuree(Math.round(e.total / e.jours))} / jour</span>
      </div>

      <div className="flex flex-col gap-2">
        <div className="h-4 rounded-full overflow-hidden flex" style={{ background: 'var(--piste)' }}>
          <motion.div style={{ background: '#2F6BFF' }} initial={{ width: 0 }} animate={{ width: pct(e.creation) + '%' }} transition={{ duration: 0.8 }} />
          <motion.div style={{ background: '#E8364F' }} initial={{ width: 0 }} animate={{ width: pct(e.distraction) + '%' }} transition={{ duration: 0.8, delay: 0.1 }} />
          <motion.div style={{ background: 'rgba(91,100,120,.35)' }} initial={{ width: 0 }} animate={{ width: pct(e.autre) + '%' }} transition={{ duration: 0.8, delay: 0.2 }} />
        </div>
        <div className="flex gap-5 flex-wrap text-[13px]">
          {(
            [
              ['#2F6BFF', 'Création', e.creationParJour],
              ['#E8364F', 'Distraction', e.distractionParJour],
              ['rgba(91,100,120,.5)', 'Le reste', Math.round(e.autre / e.jours)]
            ] as const
          ).map(([c, nom, v]) => (
            <span key={nom} className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ background: c }} />
              {nom} <b>{formatDuree(v)}</b>
              <span style={{ color: 'var(--texte2)' }}>/ jour</span>
            </span>
          ))}
        </div>
        {e.sources.length > 0 && (
          <div className="flex gap-2 flex-wrap items-center text-[12.5px]">
            <span style={{ color: 'var(--texte2)' }}>Ce qui te distrait le plus :</span>
            {e.sources.map((x) => (
              <span key={x.nom} className="rounded-full px-3 py-1" style={{ background: 'rgba(232,54,79,.1)', color: '#C2334D' }}>
                {x.nom} · {formatDuree(Math.round(x.secondes / e.jours))}/j
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-[22px] p-5 flex gap-5 items-center flex-wrap" style={{ background: e.distraction ? 'linear-gradient(135deg, rgba(232,54,79,.10), rgba(242,112,31,.08))' : 'rgba(16,185,129,.10)' }}>
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-none" style={{ background: e.distraction ? 'rgba(232,54,79,.14)' : 'rgba(16,185,129,.16)' }}>
          <Icone nom="horloge" taille={26} couleur={e.distraction ? '#E8364F' : '#10B981'} />
        </div>
        <div className="flex-1 min-w-[260px] flex flex-col gap-1">
          <span className="text-[12px] font-semibold uppercase tracking-wide" style={{ color: 'var(--texte2)' }}>
            Sur une vie
          </span>
          {e.distraction ? (
            <>
              <span className="text-[20px] font-bold leading-tight">
                À ce rythme, tes distractions représentent <span style={{ color: '#E8364F' }}>{ans(e.vie.anneesPleines)}</span> de ta vie.
              </span>
              <span className="text-[13.5px]" style={{ color: 'var(--texte2)' }}>
                Soit <b style={{ color: 'var(--texte)' }}>{ans(e.vie.anneesEveillees)} éveillé{e.vie.anneesEveillees >= 2 ? 's' : ''}</b> passé{e.vie.anneesEveillees >= 2 ? 's' : ''} loin de tes buts, sur les {e.anneesRestantes} ans qui te restent. Ta création, elle, en représente {ans(e.vieCreation.anneesPleines)}.
              </span>
            </>
          ) : (
            <span className="text-[17px] font-semibold">Aucune distraction mesurée sur cette période. Continue comme ça !</span>
          )}
        </div>
        <label className="flex items-center gap-2 text-[12.5px] flex-none" style={{ color: 'var(--texte2)' }}>
          Ton âge
          <input className="champ w-16 py-1 text-center text-[13px]" inputMode="numeric" value={age} placeholder="?" onChange={(ev) => setAge(ev.target.value.replace(/\D/g, ''))} onBlur={sauverAge} onKeyDown={(ev) => ev.key === 'Enter' && sauverAge()} aria-label="Ton âge, pour calculer le temps qui te reste" />
        </label>
      </div>
    </Verre>
  )
}
