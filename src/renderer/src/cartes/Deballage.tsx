// Fenêtre de déballage (plein écran, transparente, au-dessus de tout). Elle n'existe que le temps du déballage :
// à la fin, la scène 3D libère tout puis la fenêtre est détruite par WorkOS.

import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { reglerSons } from '../lib/sons'
import { lancerScene, webglDispo } from './scene3d'
import { Carte } from './Carte'
import type { ResultatBooster } from '../../../shared/cartes'

type Tirage = ResultatBooster & { reste: number; differentes: number; total: number }

export function Deballage() {
  const racine = useRef<HTMLDivElement>(null)
  const [simple, setSimple] = useState<Tirage | null>(null)
  const [vues, setVues] = useState(1)

  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
    let liberer: (() => void) | null = null
    let fini = false
    const fermer = () => {
      if (fini) return
      fini = true
      racine.current?.classList.add('ferme')
      setTimeout(() => {
        liberer?.()
        liberer = null
        api('cartes:fermer')
      }, 560)
    }
    const lancer = async (premier: boolean) => {
      const tirage: Tirage | null = await api('cartes:tirer').catch(() => null)
      if (!tirage) return fermer()
      if (!webglDispo()) return setSimple(tirage)
      const depart = premier ? await api('cartes:depart').catch(() => null) : null
      if (!racine.current) return
      try {
        liberer = await lancerScene(racine.current, {
          ...tirage,
          depart,
          onFermer: fermer,
          onSuivant: () => {
            liberer?.()
            liberer = null
            racine.current?.classList.remove('dore')
            lancer(false)
          }
        })
      } catch {
        setSimple(tirage)
      }
    }
    api('init').then((i) => {
      if (i) reglerSons(i.reglages?.sons?.volumeInterface ?? 0.35, !!i.reglages?.sons?.muet)
      lancer(true)
    })
    return () => liberer?.()
  }, [])

  // Repli sans carte graphique : les cartes une à une, la plus rare en dernier
  if (simple)
    return (
      <div className="deb-racine on" style={{ background: 'rgba(4,5,14,.92)' }} onClick={() => setVues((v) => Math.min(5, v + 1))}>
        <div className="deb-recap" style={{ top: '50%', bottom: 'auto', transform: 'translateY(-50%)' }}>
          <div className="deb-bt" style={{ gap: 14 }}>
            {simple.cartes.slice(0, vues).map((c) => (
              <Carte key={c.n} n={c.n} taille={Math.min(220, (innerWidth - 120) / 5)} vivante />
            ))}
          </div>
          <p>{vues < 5 ? 'Clique pour la carte suivante' : `${simple.differentes} / ${simple.total} cartes`}</p>
          {vues >= 5 && (
            <div className="deb-bt">
              <button type="button" className="plein" onClick={() => api('cartes:fermer')}>
                Continuer
              </button>
            </div>
          )}
        </div>
      </div>
    )
  return <div ref={racine} className="deb-racine" />
}
