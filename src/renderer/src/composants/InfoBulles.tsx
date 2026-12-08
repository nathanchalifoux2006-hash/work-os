// Infobulles en verre, à la place des bulles grises de Windows.
// Tout élément avec un attribut title en profite automatiquement : le title est mis de côté (data-titre)
// pour que Windows n'affiche pas le sien, et une bulle douce apparaît après un court délai, comme sur macOS.

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

type Bulle = { texte: string; x: number; y: number; dessous: boolean; id: number }

export function InfoBulles() {
  const [bulle, setBulle] = useState<Bulle | null>(null)

  useEffect(() => {
    let minuterie = 0
    let cible: HTMLElement | null = null
    let derniere = 0 // une bulle vient de se fermer : la suivante s'ouvre tout de suite (survol d'une rangée de boutons)
    let compteur = 0

    const cacher = () => {
      clearTimeout(minuterie)
      if (cible) derniere = performance.now()
      cible = null
      setBulle(null)
    }

    const survol = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.('[title], [data-titre]') as HTMLElement | null
      if (!el) return cible && cacher()
      const t = el.getAttribute('title')
      if (t !== null) {
        el.setAttribute('data-titre', t)
        el.removeAttribute('title')
        if (!el.getAttribute('aria-label') && !el.textContent?.trim()) el.setAttribute('aria-label', t)
      }
      if (el === cible) return
      cacher()
      const texte = el.getAttribute('data-titre')
      if (!texte) return
      cible = el
      const delai = performance.now() - derniere < 500 ? 60 : 520
      minuterie = window.setTimeout(() => {
        if (cible !== el || !el.isConnected) return
        const r = el.getBoundingClientRect()
        const dessous = r.top < 70
        setBulle({ texte, x: Math.min(window.innerWidth - 16, Math.max(16, r.left + r.width / 2)), y: dessous ? r.bottom + 10 : r.top - 10, dessous, id: ++compteur })
      }, delai)
    }

    window.addEventListener('pointerover', survol, { passive: true })
    window.addEventListener('pointerdown', cacher, true)
    window.addEventListener('wheel', cacher, { passive: true })
    window.addEventListener('keydown', cacher)
    window.addEventListener('blur', cacher)
    return () => {
      clearTimeout(minuterie)
      window.removeEventListener('pointerover', survol)
      window.removeEventListener('pointerdown', cacher, true)
      window.removeEventListener('wheel', cacher)
      window.removeEventListener('keydown', cacher)
      window.removeEventListener('blur', cacher)
    }
  }, [])

  return (
    <AnimatePresence>
      {bulle && (
        <motion.div
          key={bulle.id}
          role="tooltip"
          className="fixed z-[200] pointer-events-none px-3 py-[7px] text-[12.5px] font-medium leading-snug"
          style={{
            left: bulle.x,
            top: bulle.y,
            x: '-50%',
            y: bulle.dessous ? 0 : '-100%',
            maxWidth: 300,
            borderRadius: 11,
            color: 'var(--texte)',
            background: 'color-mix(in srgb, var(--fond) 82%, transparent)',
            backdropFilter: 'blur(24px) saturate(180%)',
            border: '1px solid var(--verre-bord)',
            boxShadow: '0 10px 30px -10px var(--ombre), inset 0 1px 0 var(--verre-reflet)'
          }}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 520, damping: 32 } }}
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
        >
          {bulle.texte}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
