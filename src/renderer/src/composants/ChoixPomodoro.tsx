// Ce qui se lance avec un Pomodoro : ta musique, une ambiance, un son de départ, ou rien.
// Demandé au premier Pomodoro, modifiable dans les Réglages.

import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Modale } from './Modale'
import { Icone } from './Icone'
import { api, ecouter } from '../lib/api'
import { jouer } from '../lib/sons'
import { lire, maj, useMagasin } from '../lib/store'
import { PISTES, reglerVolume } from '../lib/ambiance'

type Mode = 'musique' | 'ambiance' | 'son' | 'rien'

export function ChoixPomodoro() {
  const ouvert = useMagasin((e) => !!e.choixPomodoro)
  const actuel = useMagasin((e) => e.reglages.pomodoroDemarrage) as { mode: Mode; ambiance?: string } | undefined
  const [mode, setMode] = useState<Mode>(actuel?.mode ?? 'musique')
  const [ambiance, setAmbiance] = useState(actuel?.ambiance ?? 'pluie')

  useEffect(() => {
    const off = [
      ecouter('pomodoro:question', () => maj({ choixPomodoro: 'demarrer' })),
      // effets lancés par le processus principal au début d'un Pomodoro
      ecouter('pomodoro:ambiance', (id: string) => reglerVolume(id as any, 0.5)),
      ecouter('pomodoro:son', () => jouer('succes'))
    ]
    return () => off.forEach((f) => f())
  }, [])

  async function valider() {
    const apres = lire().choixPomodoro
    jouer('coche')
    const r = await api('reglages:modifier', { pomodoroDemarrage: { mode, ambiance } })
    maj({ reglages: r, choixPomodoro: null })
    if (apres === 'demarrer') api('pomo:demarrer')
  }

  const options: [Mode, string, string, string][] = [
    ['musique', 'note', 'Ma musique', 'Reprend Spotify, Apple Music… (ou ouvre le panneau Musique)'],
    ['ambiance', 'etincelle', 'Une ambiance', 'Pluie, café, forêt, lofi… doucement en fond'],
    ['son', 'horloge', 'Un son de départ', 'Juste un petit signal pour commencer'],
    ['rien', 'fermer', 'Rien', 'Silence, je me concentre']
  ]

  return (
    <AnimatePresence>
      {ouvert && (
        <Modale titre="Au début d’un Pomodoro…" fermer={() => maj({ choixPomodoro: null })} largeur={540}>
          <div className="grid grid-cols-2 gap-2">
            {options.map(([id, ic, nom, aide]) => (
              <button key={id} className="border-0 rounded-2xl p-3 flex flex-col items-start gap-1 text-left" style={{ background: mode === id ? 'color-mix(in srgb, var(--accent) 14%, transparent)' : 'var(--piste)', outline: mode === id ? '2px solid var(--accent)' : 'none' }} onClick={() => (jouer('tick'), setMode(id))}>
                <span className="flex items-center gap-2 text-[14px] font-semibold">
                  <Icone nom={ic} taille={15} couleur="var(--accent)" /> {nom}
                </span>
                <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
                  {aide}
                </span>
              </button>
            ))}
          </div>
          {mode === 'ambiance' && (
            <div className="flex flex-wrap gap-1">
              {PISTES.map((p) => (
                <button key={p.id} className="border-0 rounded-full h-8 px-3 text-[12.5px]" style={{ background: ambiance === p.id ? p.couleur : 'var(--piste)', color: ambiance === p.id ? '#fff' : 'var(--texte)' }} onClick={() => (jouer('tick'), setAmbiance(p.id))}>
                  {p.nom}
                </button>
              ))}
            </div>
          )}
          <button className="btn-noir h-11 text-[14px]" onClick={valider}>
            Valider
          </button>
          <p className="m-0 text-[12px] text-center" style={{ color: 'var(--texte2)' }}>
            Tu pourras changer dans Réglages → Pomodoro.
          </p>
        </Modale>
      )}
    </AnimatePresence>
  )
}
