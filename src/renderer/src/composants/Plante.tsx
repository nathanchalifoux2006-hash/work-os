// Plante du pomodoro (inspirée de Forest) : elle pousse pendant le focus et fane si tu pars te distraire plus d'une minute.

export function Plante({ progression, fanee, taille = 64 }: { progression: number; fanee: boolean; taille?: number }) {
  const p = Math.max(0, Math.min(1, progression))
  const tige = 6 + p * 26 // hauteur de la tige
  const feuilles = p > 0.25 ? (p > 0.55 ? 4 : 2) : 0
  const fleur = p >= 0.98 && !fanee
  const vert = fanee ? '#A67C52' : '#22A861'
  const vertClair = fanee ? '#C19A6B' : '#4CD08A'
  const incl = fanee ? 18 : 0
  return (
    <svg width={taille} height={taille} viewBox="0 0 64 64" aria-label={fanee ? 'Plante fanée' : `Plante à ${Math.round(p * 100)} %`} role="img">
      <path d="M18 46h28l-3 13a3 3 0 0 1-3 2H24a3 3 0 0 1-3-2z" fill="#D97757" />
      <rect x="16" y="43" width="32" height="5" rx="2.5" fill="#E8906F" />
      <g style={{ transformOrigin: '32px 44px', transform: `rotate(${incl}deg)`, transition: 'transform 1s' }}>
        <path d={`M32 44 C32 ${44 - tige * 0.5} 31 ${44 - tige * 0.8} 32 ${44 - tige}`} stroke={vert} strokeWidth="3" fill="none" strokeLinecap="round" style={{ transition: 'all .8s' }} />
        {feuilles >= 2 && (
          <>
            <path d={`M32 ${44 - tige * 0.45} c-7 -2 -10 -7 -10 -10 c5 0 9 4 10 10z`} fill={vertClair} />
            <path d={`M32 ${44 - tige * 0.55} c7 -2 10 -7 10 -10 c-5 0 -9 4 -10 10z`} fill={vert} />
          </>
        )}
        {feuilles >= 4 && (
          <>
            <path d={`M32 ${44 - tige * 0.78} c-6 -1 -8 -5 -8 -8 c4 0 7 3 8 8z`} fill={vert} />
            <path d={`M32 ${44 - tige * 0.85} c6 -1 8 -5 8 -8 c-4 0 -7 3 -8 8z`} fill={vertClair} />
          </>
        )}
        {fleur && (
          <g transform={`translate(32 ${44 - tige})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="0" cy="-5" rx="3.2" ry="5" fill="#FF8FB8" transform={`rotate(${a})`} />
            ))}
            <circle r="3" fill="#FFD23F" />
          </g>
        )}
        {p < 0.05 && <circle cx="32" cy="42" r="2.5" fill={vert} />}
      </g>
    </svg>
  )
}
