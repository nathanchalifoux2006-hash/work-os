import { useMagasin } from '../lib/store'

/** Fond clair avec 4 grandes taches pastel floues qui dérivent lentement. */
export function Fond() {
  const anime = useMagasin((e) => e.reglages.fondAnime !== false && !e.reglages.animationsReduites)
  const styleAnim = anime ? {} : { animation: 'none' }
  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden" style={{ background: 'var(--fond)' }}>
      <div className="tache" style={{ width: 560, height: 560, left: -140, top: -180, background: 'var(--bleu)', opacity: 0.75, ...styleAnim }} />
      <div className="tache" style={{ width: 520, height: 520, right: -120, top: 120, background: 'var(--rose)', opacity: 0.7, animationDuration: '32s', ...styleAnim }} />
      <div className="tache" style={{ width: 600, height: 600, left: '30%', bottom: -260, background: 'var(--peche)', opacity: 0.7, animationDuration: '38s', ...styleAnim }} />
      <div className="tache" style={{ width: 420, height: 420, left: '42%', top: '18%', background: 'var(--menthe)', opacity: 0.55, animationDuration: '30s', ...styleAnim }} />
    </div>
  )
}
