import { Verre } from '../composants/Verre'
import { Plante } from '../composants/Plante'
import { api, formatMinuteur } from '../lib/api'
import { jouer } from '../lib/sons'
import { useMagasin } from '../lib/store'

const NOMS = { travail: 'Focus', pause: 'Pause', longuePause: 'Longue pause' }
const COULEURS = { travail: '#2F6BFF', pause: '#10B981', longuePause: '#8B5CF6' }

/** Grand minuteur circulaire animé (le temps est géré par le processus principal). */
export function Pomodoro() {
  const p = useMagasin((e) => e.etat?.pomodoro)
  if (!p) return null
  const R = 72
  const C = 2 * Math.PI * R
  const v = p.total ? p.restant / p.total : 0
  const couleur = COULEURS[p.phase]

  return (
    <Verre as="section" rayon={28} className="p-5 flex flex-col items-center gap-[14px]">
      <div className="self-stretch flex justify-between items-center">
        <h2 className="m-0 text-[17px] font-bold">Pomodoro</h2>
        <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
          Session {p.numero} sur {p.sur}
        </span>
      </div>
      <div className="relative" style={{ width: 168, height: 168 }}>
        <svg aria-hidden="true" width="168" height="168" viewBox="0 0 168 168">
          <circle cx="84" cy="84" r={R} fill="none" stroke="var(--piste)" strokeWidth="12" />
          <circle
            cx="84"
            cy="84"
            r={R}
            fill="none"
            stroke={couleur}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${C * v} ${C}`}
            transform="rotate(-90 84 84)"
            style={{ transition: 'stroke-dasharray 1s linear, stroke .6s' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[38px] font-bold" style={{ letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }} aria-live="polite">
            {formatMinuteur(p.restant)}
          </span>
          <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
            {NOMS[p.phase]}
          </span>
        </div>
      </div>
      <div className="flex gap-[10px]">
        <button
          className="btn-noir souleve h-11 px-6 text-[14px]"
          onMouseEnter={() => jouer('tick')}
          onClick={() => {
            jouer('pop')
            api(p.enCours ? 'pomo:pause' : 'pomo:demarrer')
          }}
        >
          {p.enCours ? 'Pause' : p.restant < p.total ? 'Reprendre' : 'Démarrer'}
        </button>
        <button
          className="btn-verre souleve h-11 px-6 text-[14px]"
          onMouseEnter={() => jouer('tick')}
          onClick={() => {
            jouer('pop')
            api('pomo:passer')
          }}
        >
          Passer
        </button>
      </div>
      {p.phase === 'travail' && (p.enCours || p.restant < p.total) && (
        <div className="flex items-center gap-2 -mt-1">
          <Plante progression={1 - p.restant / p.total} fanee={(p.distraction ?? 0) > 60} taille={48} />
          <span className="text-[12px] leading-tight" style={{ color: (p.distraction ?? 0) > 60 ? '#A67C52' : 'var(--texte2)' }}>
            {(p.distraction ?? 0) > 60 ? 'Ta plante a fané : reste dans tes logiciels pour la prochaine.' : 'Ta plante pousse pendant que tu crées.'}
          </span>
        </div>
      )}
      <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
        {p.terminesAujourdhui} pomodoro{p.terminesAujourdhui > 1 ? 's' : ''} terminé{p.terminesAujourdhui > 1 ? 's' : ''} aujourd’hui
      </span>
    </Verre>
  )
}
