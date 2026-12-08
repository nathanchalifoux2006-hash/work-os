// Heure de fin de journée : bilan bienveillant et rappel d'aller dormir.

import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Modale } from './Modale'
import { RecapSession } from './RecapSession'
import { Icone } from './Icone'
import { api, ecouter, formatDuree } from '../lib/api'
import { jouer } from '../lib/sons'
import { useMagasin } from '../lib/store'

export function FinDeJournee() {
  const [bilan, setBilan] = useState<any | null>(null)
  const [recap, setRecap] = useState(false)
  const session = useMagasin((e) => e.etat?.session)

  useEffect(
    () =>
      ecouter('fin-journee', async () => {
        jouer('cloche')
        setBilan(await api('stats:bilan').catch(() => ({})))
      }),
    []
  )

  return (
    <>
      <AnimatePresence>
        {bilan && (
          <Modale titre="Belle journée !" fermer={() => setBilan(null)} largeur={480}>
            <div className="flex items-center gap-3 text-[15px]">
              <Icone nom="lune" taille={22} couleur="#8B5CF6" />
              <span>Il se fait tard. Voici ce que tu as accompli aujourd’hui :</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['Création', formatDuree(bilan.secondesCreation ?? 0)],
                ['Score Focus', `${bilan.score ?? 0} %`],
                ['XP gagnée', `+${bilan.xp ?? 0}`],
                ['Pomodoros', String(bilan.pomodoros ?? 0)],
                ['Défi du jour', bilan.defi?.reussi ? 'Réussi ✓' : 'Demain, peut-être'],
                ['Série', `${bilan.serie ?? 0} jour${(bilan.serie ?? 0) > 1 ? 's' : ''}`]
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl p-3" style={{ background: 'var(--piste)' }}>
                  <div className="text-[12px]" style={{ color: 'var(--texte2)' }}>
                    {k}
                  </div>
                  <div className="text-[18px] font-bold">{v}</div>
                </div>
              ))}
            </div>
            <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
              Ton cerveau range ce que tu as appris pendant le sommeil. Un bon dodo, et demain tu repars encore plus fort.
            </p>
            <div className="flex gap-2 justify-end">
              <button className="btn-verre souleve h-11 px-5 text-[14px]" onClick={() => setBilan(null)}>
                Encore un peu
              </button>
              <button
                className="btn-noir souleve h-11 px-5 text-[14px]"
                onClick={() => {
                  setBilan(null)
                  if (session) setRecap(true)
                }}
              >
                Terminer ma journée
              </button>
            </div>
          </Modale>
        )}
      </AnimatePresence>
      <AnimatePresence>{recap && <RecapSession fermer={() => setRecap(false)} />}</AnimatePresence>
    </>
  )
}
