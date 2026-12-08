// Animations de récompense : badge débloqué, niveau supérieur, défi réussi, XP gagnée.

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Verre } from './Verre'
import { Icone } from './Icone'
import { Confettis } from './Confettis'
import { ecouter } from '../lib/api'
import { jouer } from '../lib/sons'

type Fete = { id: number; type: 'badge' | 'niveau' | 'defi'; titre: string; texte: string; icone: string; rarete?: string }
let n = 0

export function Celebrations() {
  const [file, setFile] = useState<Fete[]>([])
  const [confettis, setConfettis] = useState(false)
  const [xp, setXp] = useState<{ id: number; montant: number } | null>(null)

  useEffect(() => {
    const ajouter = (f: Omit<Fete, 'id'>) => setFile((x) => [...x, { ...f, id: ++n }])
    const off = [
      ecouter('badge', (b) =>
        ajouter({
          type: 'badge',
          titre: b.secret ? 'Trophée secret découvert !' : `Trophée ${({ commun: 'commun', rare: 'rare', epique: 'épique', legendaire: 'LÉGENDAIRE' } as any)[b.rarete] ?? ''} débloqué !`,
          texte: `${b.nom} · ${b.description}`,
          icone: b.icone,
          rarete: b.rarete
        })
      ),
      ecouter('niveau', (v) => ajouter({ type: 'niveau', titre: `Niveau ${v.niveau} !`, texte: `Tu es maintenant ${v.titre}.`, icone: 'trophee' })),
      ecouter('defi-reussi', (d) => ajouter({ type: 'defi', titre: 'Défi du jour réussi !', texte: `${d.texte} · +${d.xp} XP`, icone: 'etincelle' })),
      ecouter('xp', (x) => x.montant >= 10 && setXp({ id: ++n, montant: x.montant }))
    ]
    return () => off.forEach((f) => f())
  }, [])

  const actuelle = file[0]
  useEffect(() => {
    if (!actuelle) return
    jouer(actuelle.type === 'niveau' || actuelle.rarete === 'legendaire' || actuelle.rarete === 'epique' ? 'niveau' : 'succes')
    if (actuelle.type !== 'badge' || actuelle.rarete === 'legendaire' || actuelle.rarete === 'epique') setConfettis(true)
    const t = setTimeout(() => setFile((x) => x.slice(1)), 4200)
    return () => clearTimeout(t)
  }, [actuelle?.id])

  useEffect(() => {
    if (!xp) return
    const t = setTimeout(() => setXp(null), 1800)
    return () => clearTimeout(t)
  }, [xp?.id])

  return (
    <>
      <AnimatePresence>
        {actuelle && (
          <motion.div key={actuelle.id} className="fixed z-[115] left-1/2 top-24" initial={{ opacity: 0, y: -30, scale: 0.8, x: '-50%' }} animate={{ opacity: 1, y: 0, scale: 1, x: '-50%' }} exit={{ opacity: 0, y: -20, x: '-50%' }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
            <Verre rayon={26} className={`px-6 py-4 flex items-center gap-4 ${actuelle.rarete ? 'trophee trophee-' + actuelle.rarete : ''}`} style={{ minWidth: 380 }}>
              <motion.div
                className={`w-14 h-14 rounded-full flex items-center justify-center flex-none relative ${actuelle.rarete === 'legendaire' ? 'medaille-legendaire' : ''}`}
                style={{ background: actuelle.rarete === 'rare' ? 'linear-gradient(150deg,#6FA3FF,#2F6BFF)' : actuelle.rarete === 'epique' ? 'linear-gradient(150deg,#C49BFF,#7C3AED)' : actuelle.rarete === 'commun' ? 'linear-gradient(150deg,#C9CED8,#8A93A6)' : 'linear-gradient(150deg,#FFC83D,#F2701F)' }} animate={{ rotate: [0, -12, 12, -6, 0], scale: [1, 1.15, 1] }} transition={{ duration: 0.8 }}>
                <Icone nom={actuelle.icone} taille={26} couleur="#fff" />
              </motion.div>
              <div className="relative">
                <div className="text-[17px] font-bold">{actuelle.titre}</div>
                <div className="text-[14px]" style={{ color: 'var(--texte2)' }}>
                  {actuelle.texte}
                </div>
              </div>
            </Verre>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {xp && (
          <motion.div key={xp.id} className="fixed z-[114] right-28 bottom-10 text-[18px] font-bold" style={{ color: '#11845A' }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: -30 }} exit={{ opacity: 0, y: -50 }} transition={{ duration: 0.8 }}>
            +{xp.montant} XP
          </motion.div>
        )}
      </AnimatePresence>
      {confettis && <Confettis fin={() => setConfettis(false)} />}
    </>
  )
}
