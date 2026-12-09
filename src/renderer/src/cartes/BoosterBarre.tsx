// Fenêtre minuscule posée sur la barre du bas : le haut du booster dépasse de sa poche, la poussière d'étoile brille.
// Au survol il monte un peu ; au clic, il s'envole vers le centre de l'écran (fenêtre de déballage).

import { useEffect, useMemo, useState } from 'react'
import { api, ecouter } from '../lib/api'
import { jouer, reglerSons } from '../lib/sons'
import { booster } from './booster'
import { R } from './art/outils'

export function BoosterBarre() {
  const [stock, setStock] = useState(0)
  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
    api('init').then((i) => i && reglerSons(i.reglages?.sons?.volumeInterface ?? 0.35, !!i.reglages?.sons?.muet))
    api('cartes:etat').then((e) => e && setStock(e.stock))
    return ecouter('cartes', (e) => setStock(e.stock))
  }, [])
  const svg = useMemo(() => booster('bb', false), [])
  const poussiere = useMemo(() => {
    const r = R(7)
    return Array.from({ length: 10 }, (_, i) => ({ left: 4 + r() * 40, top: 4 + r() * 46, delai: -r() * 1.8, k: i }))
  }, [])
  return (
    <div className="bb-racine">
      <div
        className="bb-zone"
        title={stock > 1 ? `${stock} boosters t’attendent : clique pour ouvrir` : 'Booster prêt : clique pour l’ouvrir'}
        onMouseEnter={() => (api('booster:traverser', false), jouer('tick'))}
        onMouseLeave={() => api('booster:traverser', true)}
        onClick={() => (jouer('pop'), api('cartes:ouvrir', null))}
      >
        <div className="bb-lueur" />
        <div className="bb-poussiere">
          {poussiere.map((p) => (
            <i key={p.k} style={{ left: p.left, top: p.top, animationDelay: `${p.delai.toFixed(2)}s` }} />
          ))}
        </div>
        <div className="bb-mini" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="bb-levre" />
        {stock > 1 && <span className="bb-nb">{stock}</span>}
      </div>
    </div>
  )
}
