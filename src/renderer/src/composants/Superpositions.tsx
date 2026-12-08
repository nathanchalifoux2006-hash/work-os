// Éléments par-dessus l'app : écran de pause Pomodoro, rappel 20-20-20, respiration, bulle IA.

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Verre } from './Verre'
import { Icone } from './Icone'
import { Respiration } from './Respiration'
import { api, ecouter, formatMinuteur } from '../lib/api'
import { jouer } from '../lib/sons'
import { useMagasin, VIDE_OBJ } from '../lib/store'
import { AssistantIA } from '../ia/AssistantIA'
import { FinDeJournee } from './FinDeJournee'
import { Celebrations } from './Celebrations'

const CONSEILS = [
  { icone: 'goutte', texte: 'Bois un grand verre d’eau.' },
  { icone: 'respiration', texte: 'Lève-toi et étire tes bras vers le plafond.' },
  { icone: 'oeil', texte: 'Regarde par la fenêtre, le plus loin possible.' },
  { icone: 'vent', texte: 'Roule doucement tes épaules vers l’arrière, 5 fois.' },
  { icone: 'cible', texte: 'Redresse ton dos : pieds à plat, écran à hauteur des yeux.' }
]

function EcranPause() {
  const p = useMagasin((e) => e.etat?.pomodoro)
  const plein = useMagasin((e) => e.reglages.pomodoro?.ecranPausePleinEcran !== false)
  const respirationPauses = useMagasin((e) => e.reglages.respiration?.pendantPauses !== false)
  const rappels = useMagasin((e) => e.reglages.rappelsPauses ?? VIDE_OBJ)
  const [ferme, setFerme] = useState(false)
  const [respire, setRespire] = useState(false)
  const enPause = !!p && p.phase !== 'travail' && p.enCours
  useEffect(() => {
    if (enPause) setFerme(false)
  }, [enPause, p?.numero])
  if (!plein || !enPause || ferme || !p) return null
  const conseils = CONSEILS.filter((c, i) => (i === 0 ? rappels.eau !== false : i === 1 || i === 3 ? rappels.etirement !== false : i === 4 ? rappels.posture !== false : true))
  const conseil = conseils[(p.numero + p.terminesAujourdhui) % Math.max(1, conseils.length)] ?? CONSEILS[2]

  return (
    <motion.div className="fixed inset-0 z-[90] flex items-center justify-center" style={{ backdropFilter: 'blur(30px) saturate(160%)', background: 'rgba(238,241,247,.4)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <Verre rayon={36} className="p-10 flex flex-col items-center gap-6 text-center" style={{ width: 520 }}>
        <span className="text-[14px] font-semibold" style={{ color: '#10B981' }}>
          {p.phase === 'longuePause' ? 'Longue pause' : 'Pause'} · bien joué pour ce pomodoro !
        </span>
        <span className="text-[64px] font-bold" style={{ letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums' }}>
          {formatMinuteur(p.restant)}
        </span>
        <div className="flex items-center gap-3 text-[18px] font-medium">
          <Icone nom={conseil.icone} taille={22} couleur="#2F6BFF" />
          {conseil.texte}
        </div>
        <div className="flex gap-3">
          {respirationPauses && (
            <button className="btn-verre souleve h-12 px-6 text-[14px]" onClick={() => setRespire(true)}>
              Respirer 1 minute
            </button>
          )}
          <button
            className="btn-noir souleve h-12 px-8 text-[14px]"
            onClick={() => {
              jouer('pop')
              setFerme(true)
            }}
          >
            Passer
          </button>
        </div>
        <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
          « Passer » cache cet écran ; le minuteur de pause continue.
        </span>
      </Verre>
      <AnimatePresence>{respire && <Respiration fermer={() => setRespire(false)} />}</AnimatePresence>
    </motion.div>
  )
}

function RappelYeux() {
  const [reste, setReste] = useState(0)
  useEffect(
    () =>
      ecouter('rappel', (r) => {
        if (r?.type !== 'yeux') return
        jouer('cloche')
        setReste(r.duree ?? 20)
      }),
    []
  )
  useEffect(() => {
    if (reste <= 0) return
    const t = setTimeout(() => setReste((x) => x - 1), 1000)
    return () => clearTimeout(t)
  }, [reste])
  return (
    <AnimatePresence>
      {reste > 0 && (
        <motion.div className="fixed top-24 right-8 z-[85]" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}>
          <Verre rayon={22} className="px-5 py-4 flex items-center gap-4" style={{ width: 340 }}>
            <Icone nom="oeil" taille={24} couleur="#0E9AAE" />
            <div className="flex-1 text-[14px]">
              <div className="font-semibold">Pause pour les yeux</div>
              <div style={{ color: 'var(--texte2)' }}>Regarde au loin (6 m) pendant {reste} s</div>
            </div>
            <button className="border-0 bg-transparent p-1" aria-label="Fermer" onClick={() => setReste(0)}>
              <Icone nom="fermer" taille={14} />
            </button>
          </Verre>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Superpositions() {
  return (
    <>
      <AnimatePresence>
        <EcranPause />
      </AnimatePresence>
      <RappelYeux />
      <AssistantIA />
      <FinDeJournee />
      <Celebrations />
    </>
  )
}

export { api }
