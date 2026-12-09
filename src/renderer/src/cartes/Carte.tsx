// Une carte Élan affichée en HTML (collection, récapitulatif) : cadre selon la rareté, dessin SVG, citation.
// Elle s'incline et brille sous la souris. Ses animations ne tournent que si elle est « vivante » ou survolée.

import { memo, useRef } from 'react'
import { carte, estEclat, NB_CARTES, pleineIllustration, RARETES, SERIES } from '../../../shared/cartes'
import { dessin } from './art'
import { ETINCELLE, melange, SYMBOLES } from './booster'

const pad = (n: number) => String(n).padStart(3, '0')

export const Carte = memo(function Carte({ n, taille = 220, vivante = false, inclinable = true, className = '', onClick }: { n: number; taille?: number; vivante?: boolean; inclinable?: boolean; className?: string; onClick?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const c = carte(n)
  if (!c) return null
  const s = SERIES[c.serie]
  const full = pleineIllustration(c)
  const eclat = estEclat(c)
  const bouger = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el || !inclinable) return
    const b = el.getBoundingClientRect()
    const x = (e.clientX - b.left) / b.width
    const y = (e.clientY - b.top) / b.height
    el.classList.add('ce-vit')
    el.style.setProperty('--rx', ((0.5 - y) * 16).toFixed(1) + 'deg')
    el.style.setProperty('--ry', ((x - 0.5) * 20).toFixed(1) + 'deg')
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%')
    el.style.setProperty('--my', (y * 100).toFixed(1) + '%')
    el.style.setProperty('--px', ((x - 0.5) * 2).toFixed(2))
    el.style.setProperty('--py', ((y - 0.5) * 2).toFixed(2))
  }
  const lacher = () => {
    const el = ref.current
    if (!el) return
    el.classList.remove('ce-vit')
    for (const v of ['--rx', '--ry', '--mx', '--my', '--px', '--py']) el.style.removeProperty(v)
  }
  return (
    <div
      ref={ref}
      className={`ce-carte ce-r-${c.r}${full ? ' ce-full' : ''}${eclat ? ' ce-eclat' : ''}${vivante ? ' ce-vivante' : ''} ${className}`}
      style={{ fontSize: taille / 20, ['--serie' as string]: s.couleur, ['--papier' as string]: melange(s.couleur, '#FFFDF8', 0.1), cursor: onClick ? 'pointer' : undefined }}
      onPointerMove={bouger}
      onPointerLeave={lacher}
      onClick={onClick}
    >
      <div className="ce-in">
        <div className="ce-tete">
          <span className="ce-nom">{c.nom}</span>
          <span className="ce-sym" dangerouslySetInnerHTML={{ __html: SYMBOLES[c.r] + (eclat ? ETINCELLE : '') }} />
        </div>
        <div className="ce-art">
          <svg viewBox={`0 0 200 ${full ? 280 : 135}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dessin(n) }} />
          {c.r === 'R' && !eclat && <div className="ce-holo" />}
        </div>
        <div className="ce-bas">
          <div className="ce-bande">
            <i />
            {s.nom} · {s.theme}
            <span>
              {pad(n)}/{NB_CARTES}
            </span>
          </div>
          <p className="ce-cit">« {c.citation} »</p>
          <p className="ce-aut">{c.auteur}</p>
          <div className="ce-pied">
            <span>Élan · Origines</span>
            <span>
              {RARETES[c.r].nom}
              {eclat ? ' · Éclat' : ''}
            </span>
          </div>
        </div>
      </div>
      {(c.r !== 'R' || eclat) && <div className="ce-holo" />}
      {(c.r === 'E' || eclat) && <div className="ce-paillettes" />}
      <div className="ce-reflet" />
    </div>
  )
})
