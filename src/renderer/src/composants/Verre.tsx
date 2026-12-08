import { forwardRef, useEffect, useRef, useState } from 'react'
import { reflet } from '../lib/api'
import { brancherLiquide } from '../lib/liquide'

type Props = React.HTMLAttributes<HTMLDivElement> & { rayon?: number; as?: 'div' | 'section' | 'article' | 'aside' | 'header'; liquide?: boolean }

/** Panneau de verre liquide (déforme ce qui est derrière) avec reflet qui suit la souris. */
export const Verre = forwardRef<HTMLDivElement, Props>(function Verre({ rayon = 28, as = 'div', className = '', style, onMouseMove, liquide = true, ...rest }, ref) {
  const Tag = as as any
  const local = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!liquide || !local.current) return
    return brancherLiquide(local.current, rayon)
  }, [liquide, rayon])
  return (
    <Tag
      ref={(el: HTMLDivElement | null) => {
        local.current = el
        if (typeof ref === 'function') ref(el)
        else if (ref) ref.current = el
      }}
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

/** Curseur (0 à 100) dont la partie remplie prend la couleur donnée. */
export function Curseur({ valeur, couleur, onChange, label, className = '' }: { valeur: number; couleur: string; onChange: (v: number) => void; label: string; className?: string }) {
  const [v, setV] = useState(valeur)
  return (
    <input
      type="range"
      min={0}
      max={100}
      value={v}
      aria-label={label}
      className={className}
      style={{ ['--c' as any]: couleur, ['--v' as any]: `${v}%` }}
      onChange={(e) => {
        const x = Number(e.target.value)
        setV(x)
        onChange(x)
      }}
    />
  )
}

export function Anneau({ valeur, couleur, taille = 40, epaisseur = 4, fond = 'var(--piste)', children }: { valeur: number; couleur: string; taille?: number; epaisseur?: number; fond?: string; children?: React.ReactNode }) {
  const r = (taille - epaisseur) / 2 - 1
  const c = 2 * Math.PI * r
  // L'anneau se remplit depuis zéro à l'affichage (au lieu d'apparaître déjà plein)
  const [pret, setPret] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setPret(true))
    return () => cancelAnimationFrame(id)
  }, [])
  const v = pret ? Math.max(0, Math.min(1, valeur)) : 0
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
          style={{ transition: 'stroke-dasharray 1.1s cubic-bezier(.25,1.1,.4,1), opacity .2s' }}
        />
      </svg>
      {children && <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>}
    </div>
  )
}
