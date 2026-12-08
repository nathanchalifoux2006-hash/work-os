// Choix d'une date dans le style de WorkOS (remplace le calendrier gris de Windows).
// Bouton « Échéance » → calendrier en verre : mois précédent / suivant, Aujourd'hui, Demain, Effacer.

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Icone } from './Icone'
import { jouer } from '../lib/sons'

const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function ChampDate({ valeur, changer, libelle = 'Échéance', largeur = 130 }: { valeur: string; changer: (v: string) => void; libelle?: string; largeur?: number }) {
  const [ouvert, setOuvert] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState({ x: 0, y: 0, dessus: false })
  const choisie = valeur ? new Date(valeur + 'T12:00') : null
  const [mois, setMois] = useState(() => {
    const d = choisie ?? new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  useEffect(() => {
    if (!ouvert) return
    const fermer = (e: MouseEvent) => !(e.target as HTMLElement).closest('[data-calendrier]') && e.target !== bouton.current && setOuvert(false)
    const k = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), setOuvert(false))
    window.addEventListener('mousedown', fermer)
    window.addEventListener('keydown', k, true)
    return () => {
      window.removeEventListener('mousedown', fermer)
      window.removeEventListener('keydown', k, true)
    }
  }, [ouvert])

  function basculer() {
    jouer('pop')
    if (!ouvert && bouton.current) {
      const r = bouton.current.getBoundingClientRect()
      const dessus = r.bottom + 330 > window.innerHeight
      setPos({ x: Math.min(r.left, window.innerWidth - 292), y: dessus ? r.top - 8 : r.bottom + 8, dessus })
      const d = choisie ?? new Date()
      setMois(new Date(d.getFullYear(), d.getMonth(), 1))
    }
    setOuvert((o) => !o)
  }

  function prendre(d: Date | null) {
    jouer(d ? 'coche' : 'tick')
    changer(d ? iso(d) : '')
    setOuvert(false)
  }

  // grille du mois, semaine commençant le lundi
  const debut = (mois.getDay() + 6) % 7
  const cases: Date[] = Array.from({ length: 42 }, (_, i) => new Date(mois.getFullYear(), mois.getMonth(), i - debut + 1))
  const aujourdhui = iso(new Date())
  const demain = new Date()
  demain.setDate(demain.getDate() + 1)

  return (
    <>
      <button
        ref={bouton}
        type="button"
        className="champ text-[12px] py-2 flex items-center gap-2 flex-none text-left"
        style={{ width: largeur, color: valeur ? 'var(--texte)' : 'var(--texte2)', cursor: 'pointer' }}
        onClick={basculer}
        aria-label={`${libelle}${valeur ? ' : ' + valeur : ''}`}
        aria-expanded={ouvert}
      >
        <Icone nom="calendrier" taille={14} couleur={valeur ? 'var(--accent)' : 'var(--texte2)'} />
        <span className="truncate">{choisie ? choisie.toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' }) : libelle}</span>
      </button>
      {createPortal(
        <AnimatePresence>
          {ouvert && (
            <motion.div
              data-calendrier
              className="fixed z-[150] p-3 flex flex-col gap-2"
              style={{
                left: pos.x,
                top: pos.y,
                y: pos.dessus ? '-100%' : 0,
                width: 280,
                borderRadius: 20,
                background: 'color-mix(in srgb, var(--fond) 86%, transparent)',
                backdropFilter: 'blur(30px) saturate(190%)',
                border: '1px solid var(--verre-bord)',
                boxShadow: '0 24px 60px -20px var(--ombre), inset 0 1px 0 var(--verre-reflet)',
                transformOrigin: pos.dessus ? 'bottom left' : 'top left'
              }}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 520, damping: 34 } }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-[14px] font-bold capitalize">{mois.toLocaleDateString('fr-CA', { month: 'long', year: 'numeric' })}</span>
                <span className="flex gap-1">
                  <button type="button" className="w-7 h-7 rounded-full border-0 flex items-center justify-center p-0" style={{ background: 'var(--piste)' }} aria-label="Mois précédent" onClick={() => (jouer('tick'), setMois(new Date(mois.getFullYear(), mois.getMonth() - 1, 1)))}>
                    <Icone nom="gauche" taille={13} />
                  </button>
                  <button type="button" className="w-7 h-7 rounded-full border-0 flex items-center justify-center p-0" style={{ background: 'var(--piste)' }} aria-label="Mois suivant" onClick={() => (jouer('tick'), setMois(new Date(mois.getFullYear(), mois.getMonth() + 1, 1)))}>
                    <Icone nom="droite" taille={13} />
                  </button>
                </span>
              </div>
              <div className="grid grid-cols-7 gap-[2px] text-center">
                {JOURS.map((j, i) => (
                  <span key={i} className="text-[11px] font-semibold py-1" style={{ color: 'var(--texte2)' }}>
                    {j}
                  </span>
                ))}
                {cases.map((d) => {
                  const k = iso(d)
                  const dansMois = d.getMonth() === mois.getMonth()
                  const sel = k === valeur
                  const auj = k === aujourdhui
                  return (
                    <button
                      key={k}
                      type="button"
                      className="chiffres h-9 rounded-full border-0 text-[13px] p-0"
                      style={{
                        background: sel ? 'var(--accent)' : auj ? 'color-mix(in srgb, var(--accent) 14%, transparent)' : 'transparent',
                        color: sel ? '#fff' : auj ? 'var(--accent)' : dansMois ? 'var(--texte)' : 'var(--texte2)',
                        opacity: dansMois ? 1 : 0.45,
                        fontWeight: sel || auj ? 700 : 500
                      }}
                      onClick={() => prendre(d)}
                    >
                      {d.getDate()}
                    </button>
                  )
                })}
              </div>
              <div className="flex gap-1 pt-1" style={{ borderTop: '1px solid var(--piste)' }}>
                <button type="button" className="flex-1 border-0 rounded-xl h-8 text-[12px] font-semibold" style={{ background: 'var(--piste)' }} onClick={() => prendre(new Date())}>
                  Aujourd’hui
                </button>
                <button type="button" className="flex-1 border-0 rounded-xl h-8 text-[12px] font-semibold" style={{ background: 'var(--piste)' }} onClick={() => prendre(demain)}>
                  Demain
                </button>
                {valeur && (
                  <button type="button" className="flex-1 border-0 rounded-xl h-8 text-[12px] font-semibold" style={{ background: 'transparent', color: '#E8364F' }} onClick={() => prendre(null)}>
                    Effacer
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  )
}
