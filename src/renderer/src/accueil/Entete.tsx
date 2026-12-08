// Message d'accueil selon l'heure, objectif du jour et trois pastilles (score Focus, création, série).

import { useEffect, useState } from 'react'
import { Anneau, Verre } from '../composants/Verre'
import { Compteur } from '../composants/Compteur'
import { api, formatDuree, salutation } from '../lib/api'
import { useMagasin } from '../lib/store'
import { jouer } from '../lib/sons'
import { AnimatePresence } from 'framer-motion'
import { RecapSession } from '../composants/RecapSession'

export interface Resume {
  score: number
  couleurScore: 'vert' | 'jaune' | 'rouge'
  secondesCreation: number
  serie: number
  record: number
  objectifMinutes: number
  seuilSerie?: number
  gels?: number
}

const COULEURS = { vert: '#10B981', jaune: '#E5A50A', rouge: '#E8364F' }

export function useResume() {
  const [r, setR] = useState<Resume | null>(null)
  useEffect(() => {
    const charger = () => api('stats:resume').then((x) => x && setR(x)).catch(() => {})
    charger()
    const t = setInterval(charger, 30_000)
    return () => clearInterval(t)
  }, [])
  return r
}

export function Entete({ changerObjectif }: { changerObjectif: () => void }) {
  const prenom = useMagasin((e) => e.reglages.prenom ?? 'Nathan')
  const objectif = useMagasin((e) => e.etat?.session?.objectif)
  const session = useMagasin((e) => e.etat?.session)
  const [recap, setRecap] = useState(false)
  const r = useResume()
  const [, f] = useState(0)
  useEffect(() => {
    const t = setInterval(() => f((x) => x + 1), 60_000)
    return () => clearInterval(t)
  }, [])

  // La série ne compte un jour qu'après le temps de création minimum : on dit clairement ce qu'il reste à faire
  function serieDetail(r: any) {
    if (!r) return undefined
    const reste = Math.ceil(((r.seuilSerie || 3600) - r.secondesCreation) / 60)
    const gels = r.gels ? ` · ❄${r.gels}` : ''
    return (reste > 0 ? `Série · encore ${reste} min` : 'Série · validée aujourd’hui') + gels
  }

  const pastilles = [
    { val: <><Compteur valeur={r?.score ?? 0} /> %</>, label: 'Focus', couleur: COULEURS[r?.couleurScore ?? 'rouge'], v: (r?.score ?? 0) / 100 },
    { val: <Compteur valeur={r?.secondesCreation ?? 0} format={(n) => formatDuree(Math.round(n))} />, label: 'Création', couleur: '#2F6BFF', v: (r?.secondesCreation ?? 0) / ((r?.objectifMinutes || 240) * 60) },
    { val: <><Compteur valeur={r?.serie ?? 0} /> jour{(r?.serie ?? 0) > 1 ? 's' : ''}</>, label: 'Série', couleur: '#F2701F', v: r ? Math.min(1, r.secondesCreation / (r.seuilSerie || 3600)) : 0, detail: serieDetail(r) }
  ]

  return (
    <div className="flex items-end justify-between gap-5 flex-wrap">
      <div>
        <h1 className="m-0 text-[48px] font-bold leading-[1.1]" style={{ letterSpacing: '-0.035em' }}>
          {salutation(prenom)}
        </h1>
        <p className="mt-[6px] mb-0 text-[17px]" style={{ color: 'var(--texte2)' }}>
          {objectif?.texte ? (
            <>
              Objectif du jour :{' '}
              <button className="border-0 bg-transparent p-0 font-semibold text-[17px]" style={{ color: 'var(--texte)' }} onClick={changerObjectif} title="Changer l’objectif">
                {objectif.texte}
              </button>
            </>
          ) : (
            <button className="border-0 bg-transparent p-0 text-[17px]" style={{ color: 'var(--accent)' }} onClick={changerObjectif}>
              Fixer un objectif pour cette session
            </button>
          )}
          {session && (
            <button className="ml-3 border-0 rounded-full px-3 py-1 text-[12px] font-semibold align-middle" style={{ background: 'var(--piste)', color: 'var(--texte2)' }} onClick={() => (jouer('pop'), setRecap(true))}>
              Terminer la session
            </button>
          )}
        </p>
        <AnimatePresence>{recap && <RecapSession fermer={() => setRecap(false)} />}</AnimatePresence>
      </div>
      <div className="flex gap-[10px] flex-wrap">
        {pastilles.map((s) => (
          <Verre key={s.label} rayon={999} className="flex items-center gap-[10px]" style={{ padding: '8px 16px 8px 8px' }}>
            <Anneau valeur={s.v} couleur={s.couleur} />
            <div className="flex flex-col">
              <span className="text-[17px] font-bold tracking-tight">{s.val}</span>
              <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
                {(s as any).detail ?? s.label}
              </span>
            </div>
          </Verre>
        ))}
      </div>
    </div>
  )
}
