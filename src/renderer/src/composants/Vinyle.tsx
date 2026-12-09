// Vinyle du widget Musique : il tourne quand la musique joue, et s'améliore avec ton temps d'écoute total
// (noir → étiquette colorée → translucide → or → holographique → en feu, avec des flammes animées).

import { niveauVinyle } from '../../../shared/vinyle'

const DISQUE: Record<number, { a: string; b: string; sillon: string; etiquette: [string, string] }> = {
  0: { a: '#2A2D38', b: '#0E1016', sillon: 'rgba(255,255,255,.10)', etiquette: ['#9AA3B8', '#5B6478'] },
  1: { a: '#2A2D38', b: '#0E1016', sillon: 'rgba(255,255,255,.12)', etiquette: ['#FF5C8A', '#8B5CF6'] },
  2: { a: 'rgba(110,160,255,.85)', b: 'rgba(139,92,246,.75)', sillon: 'rgba(255,255,255,.28)', etiquette: ['#FFFFFF', '#DCE6FF'] },
  3: { a: '#FFE08A', b: '#B8860B', sillon: 'rgba(120,80,0,.35)', etiquette: ['#2A1C00', '#5A3E00'] },
  4: { a: '#7DF9FF', b: '#FF6BD6', sillon: 'rgba(255,255,255,.35)', etiquette: ['#FFFFFF', '#E8E0FF'] },
  5: { a: '#FF7A1A', b: '#5A0B00', sillon: 'rgba(255,200,120,.30)', etiquette: ['#FFD166', '#FF3D00'] }
}

export function Vinyle({ secondes, lecture, taille = 36 }: { secondes: number; lecture: boolean; taille?: number }) {
  const { actuel, suivant, progression } = niveauVinyle(secondes)
  const n = actuel.niveau
  const d = DISQUE[n]
  const id = 'vin' + n
  const heures = Math.floor(secondes / 3600)
  const titre = `${actuel.nom} · ${heures} h de musique` + (suivant ? ` · ${suivant.nom} à ${suivant.heures} h (${Math.round(progression * 100)} %)` : ' · niveau maximum')
  return (
    <span className="relative flex-none" style={{ width: taille, height: taille }} title={titre} aria-label={titre}>
      {/* flammes (niveau en feu), derrière le disque */}
      {n === 5 && (
        <svg className="absolute pointer-events-none" style={{ left: -taille * 0.3, top: -taille * 0.3, width: taille * 1.6, height: taille * 1.6, overflow: 'visible' }} viewBox="0 0 160 160" aria-hidden>
          <defs>
            <radialGradient id="flamme" cx="0.5" cy="0.9" r="0.9">
              <stop offset="0" stopColor="#FFF6C2" />
              <stop offset="0.35" stopColor="#FFC233" />
              <stop offset="0.75" stopColor="#FF5A00" />
              <stop offset="1" stopColor="#D61F00" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* flammes qui montent : sur le haut et les côtés du disque, plus hautes au sommet */}
          {[-100, -75, -50, -28, -10, 10, 28, 50, 75, 100].map((angle, i) => {
            const haut = Math.cos((angle * Math.PI) / 180)
            const long = 14 + Math.max(0, haut) * 30
            return (
              <g key={i} transform={`rotate(${angle} 80 80)`}>
                <path
                  className="flamme-vinyle"
                  style={{ animationDelay: `${(i % 4) * 0.17}s`, transformOrigin: '80px 34px' }}
                  d={`M80 ${34 - long} C 92 ${34 - long * 0.45}, 90 40, 80 40 C 70 40, 68 ${34 - long * 0.45}, 80 ${34 - long} Z`}
                  fill="url(#flamme)"
                />
              </g>
            )
          })}
        </svg>
      )}
      <span
        className={'absolute inset-0 rounded-full ' + (n === 4 ? 'vinyle-holo ' : '') + (n === 5 ? 'vinyle-feu' : '')}
        style={{ animation: 'vinyleTourne 1.8s linear infinite', animationPlayState: lecture ? 'running' : 'paused', boxShadow: n >= 3 ? `0 0 ${n === 5 ? 10 : 6}px ${n === 5 ? 'rgba(255,90,0,.75)' : n === 4 ? 'rgba(180,140,255,.6)' : 'rgba(255,200,60,.5)'}` : '0 2px 6px rgba(0,0,0,.35)' }}
      >
        <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden>
          <defs>
            <linearGradient id={id + 'd'} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={d.a} />
              {n === 4 && <stop offset="0.35" stopColor="#B4FF9A" />}
              {n === 4 && <stop offset="0.65" stopColor="#FFE680" />}
              <stop offset="1" stopColor={d.b} />
            </linearGradient>
            <radialGradient id={id + 'e'} cx="0.4" cy="0.35" r="0.8">
              <stop offset="0" stopColor={d.etiquette[0]} />
              <stop offset="1" stopColor={d.etiquette[1]} />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="49" fill={`url(#${id}d)`} />
          {[44, 39, 34, 29, 24].map((r) => (
            <circle key={r} cx="50" cy="50" r={r} fill="none" stroke={d.sillon} strokeWidth="1.1" />
          ))}
          <circle cx="50" cy="50" r="17" fill={`url(#${id}e)`} />
          {/* repère sur l'étiquette : on voit le disque tourner */}
          <rect x="47" y="35" width="6" height="7" rx="2" fill="rgba(255,255,255,.75)" />
          <circle cx="50" cy="50" r="3" fill="#0E1016" />
        </svg>
      </span>
      {/* reflet fixe (ne tourne pas) */}
      <span className="absolute inset-0 rounded-full pointer-events-none" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,.35) 0%, rgba(255,255,255,0) 38%, rgba(255,255,255,0) 62%, rgba(255,255,255,.12) 100%)' }} />
    </span>
  )
}
