import { forwardRef } from 'react'
import { reflet } from '../lib/api'

type Props = React.HTMLAttributes<HTMLDivElement> & { rayon?: number; as?: 'div' | 'section' | 'article' | 'aside' | 'header' }

/** Panneau de verre liquide avec reflet qui suit la souris. */
export const Verre = forwardRef<HTMLDivElement, Props>(function Verre({ rayon = 28, as = 'div', className = '', style, onMouseMove, ...rest }, ref) {
  const Tag = as as any
  return (
    <Tag
      ref={ref}
      className={`verre ${className}`}
      style={{ borderRadius: rayon, ...style }}
      onMouseMove={(e: React.MouseEvent<HTMLDivElement>) => {
        reflet(e)
        onMouseMove?.(e)
      }}
      {...rest}
    />
  )
})

export function Anneau({ valeur, couleur, taille = 40, epaisseur = 4, fond = 'var(--piste)', children }: { valeur: number; couleur: string; taille?: number; epaisseur?: number; fond?: string; children?: React.ReactNode }) {
  const r = (taille - epaisseur) / 2 - 1
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, valeur))
  return (
    <div style={{ position: 'relative', width: taille, height: taille }} className="flex-none">
      <svg aria-hidden="true" width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`}>
        <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke={fond} strokeWidth={epaisseur} />
        <circle
          cx={taille / 2}
          cy={taille / 2}
          r={r}
          fill="none"
          opacity={v > 0.001 ? 1 : 0}
          stroke={couleur}
          strokeWidth={epaisseur}
          strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`}
          transform={`rotate(-90 ${taille / 2} ${taille / 2})`}
          style={{ transition: 'stroke-dasharray .8s cubic-bezier(.3,1.2,.45,1)' }}
        />
      </svg>
      {children && <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>}
    </div>
  )
}
