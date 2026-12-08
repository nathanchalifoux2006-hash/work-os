// Fin de session : récap (temps, logiciels, pomodoros, score) et « Objectif atteint ? Oui / En partie / Non ».

import { useEffect, useState } from 'react'
import { Modale } from './Modale'
import { Anneau } from './Verre'
import { api, formatDuree } from '../lib/api'
import { jouer } from '../lib/sons'
import { useMagasin } from '../lib/store'
import type { RecapSession as TRecap } from '../../../shared/types'

export function RecapSession({ fermer, apres }: { fermer: () => void; apres?: () => void }) {
  const objectif = useMagasin((e) => e.etat?.session?.objectif?.texte)
  const [r, setR] = useState<TRecap | null>(null)

  useEffect(() => {
    api('session:recap').then(setR).catch(() => {})
  }, [])

  async function repondre(resultat: 'oui' | 'partiel' | 'non') {
    jouer(resultat === 'oui' ? 'succes' : 'pop')
    await api('session:terminer', resultat)
    fermer()
    apres?.()
  }

  const couleur = !r ? '#2F6BFF' : r.score >= 67 ? '#10B981' : r.score >= 34 ? '#E5A50A' : '#E8364F'
  return (
    <Modale titre="Récap de ta session" fermer={fermer} largeur={520}>
      {!r ? (
        <span style={{ color: 'var(--texte2)' }}>Calcul…</span>
      ) : (
        <>
          <div className="flex items-center gap-5">
            <Anneau valeur={r.score / 100} couleur={couleur} taille={92} epaisseur={8}>
              <span className="text-[22px] font-bold">{r.score} %</span>
              <span className="text-[10px]" style={{ color: 'var(--texte2)' }}>
                Focus
              </span>
            </Anneau>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-[14px]">
              <span style={{ color: 'var(--texte2)' }}>Durée</span>
              <b>{formatDuree(r.duree)}</b>
              <span style={{ color: 'var(--texte2)' }}>Pomodoros</span>
              <b>{r.pomodoros}</b>
              <span style={{ color: 'var(--texte2)' }}>XP gagnée</span>
              <b style={{ color: '#11845A' }}>+{r.xp}</b>
              <span style={{ color: 'var(--texte2)' }}>Défi du jour</span>
              <b>{r.defiReussi ? 'Réussi ✓' : 'En cours'}</b>
            </div>
          </div>
          {r.logiciels.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="text-[13px] font-semibold" style={{ color: 'var(--texte2)' }}>
                Logiciels utilisés
              </span>
              {r.logiciels.map((l) => (
                <div key={l.nom} className="flex justify-between text-[14px]">
                  <span>{l.nom}</span>
                  <span style={{ color: 'var(--texte2)' }}>{formatDuree(l.secondes)}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      <div className="flex flex-col gap-2 pt-2" style={{ borderTop: '1px solid var(--piste)' }}>
        <span className="text-[15px] font-semibold">Objectif atteint ?{objectif ? <span style={{ color: 'var(--texte2)', fontWeight: 400 }}> « {objectif} »</span> : null}</span>
        <div className="flex gap-2">
          <button className="btn-noir souleve h-11 flex-1 text-[14px]" style={{ background: '#10B981', color: '#fff' }} onClick={() => repondre('oui')}>
            Oui !
          </button>
          <button className="btn-verre souleve h-11 flex-1 text-[14px]" onClick={() => repondre('partiel')}>
            En partie
          </button>
          <button className="btn-verre souleve h-11 flex-1 text-[14px]" onClick={() => repondre('non')}>
            Pas cette fois
          </button>
        </div>
        <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
          Peu importe la réponse : tu as créé aujourd’hui, et c’est ça qui compte.
        </span>
      </div>
    </Modale>
  )
}
