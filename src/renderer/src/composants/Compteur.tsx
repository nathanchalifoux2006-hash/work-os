// Nombre qui « roule » jusqu'à sa valeur (à l'affichage et à chaque changement), comme les anneaux d'Activité d'Apple.

import { useEffect, useRef } from 'react'
import { animate } from 'framer-motion'

export function Compteur({ valeur, format = (n) => String(Math.round(n)) }: { valeur: number; format?: (n: number) => string }) {
  const el = useRef<HTMLSpanElement>(null)
  const actuel = useRef(0)
  useEffect(() => {
    const reduit = document.documentElement.classList.contains('reduit') || matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduit || !el.current) {
      actuel.current = valeur
      if (el.current) el.current.textContent = format(valeur)
      return
    }
    const a = animate(actuel.current, valeur, {
      type: 'spring',
      stiffness: 90,
      damping: 22,
      onUpdate: (n) => {
        actuel.current = n
        if (el.current) el.current.textContent = format(n)
      }
    })
    return () => a.stop()
  }, [valeur])
  return (
    <span ref={el} className="chiffres">
      {format(actuel.current)}
    </span>
  )
}
