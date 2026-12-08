import { useMagasin } from '../lib/store'

/** Fond : 4 grandes taches pastel qui dérivent + fines lignes ondulées que le verre liquide déforme. */
export function Fond() {
  const anime = useMagasin((e) => e.reglages.fondAnime !== false && !e.reglages.animationsReduites)
  const styleAnim = anime ? {} : { animation: 'none' }
  const lignes = Array.from({ length: 14 }, (_, i) => i)
  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden" style={{ background: 'var(--fond)' }}>
      <div className="tache" style={{ width: 560, height: 560, left: -140, top: -180, background: 'var(--bleu)', opacity: 0.8, ...styleAnim }} />
      <div className="tache" style={{ width: 520, height: 520, right: -120, top: 120, background: 'var(--rose)', opacity: 0.75, animationDuration: '32s', ...styleAnim }} />
      <div className="tache" style={{ width: 600, height: 600, left: '30%', bottom: -260, background: 'var(--peche)', opacity: 0.75, animationDuration: '38s', ...styleAnim }} />
      <div className="tache" style={{ width: 420, height: 420, left: '42%', top: '18%', background: 'var(--menthe)', opacity: 0.6, animationDuration: '30s', ...styleAnim }} />
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" style={{ opacity: 'var(--lignes, 1)' as any }}>
        <defs>
          <linearGradient id="trait" x1="0" x2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.0" />
            <stop offset="0.5" stopColor="var(--accent)" stopOpacity="0.42" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <g className={anime ? 'vagues' : ''}>
          {lignes.map((i) => (
            <path
              key={i}
              d={`M -200 ${120 + i * 62} C 200 ${40 + i * 62}, 500 ${220 + i * 62}, 800 ${120 + i * 62} S 1400 ${30 + i * 62}, 1800 ${140 + i * 62}`}
              fill="none"
              stroke="url(#trait)"
              strokeWidth={i % 3 === 0 ? 2.2 : 1.2}
            />
          ))}
        </g>
      </svg>
    </div>
  )
}
