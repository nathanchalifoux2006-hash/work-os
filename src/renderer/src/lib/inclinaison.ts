// Inclinaison 3D au survol des cartes et tuiles (.souleve), inspirée de liquidGL (tiltFactor 5°, tiltEase 400 ms).
// Un seul écouteur pour toute l'interface, calculé au plus une fois par image.

const FACTEUR = 5 // degrés au plus
let cible: HTMLElement | null = null
let image = 0

function remettre(el: HTMLElement) {
  el.style.removeProperty('--rx')
  el.style.removeProperty('--ry')
  el.style.removeProperty('--px')
  el.style.removeProperty('--py')
}

export function brancherInclinaison() {
  const bouger = (e: PointerEvent) => {
    if (document.documentElement.classList.contains('reduit')) return
    const el = (e.target as HTMLElement | null)?.closest?.('.souleve') as HTMLElement | null
    if (cible && cible !== el) remettre(cible)
    cible = el
    if (!el || image) return
    image = requestAnimationFrame(() => {
      image = 0
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      // les grandes cartes s'inclinent moins (moins de 2°)
      const f = r.width * r.height > 60_000 ? 1.6 : FACTEUR
      el.style.setProperty('--rx', `${(-y * 2 * f).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${(x * 2 * f).toFixed(2)}deg`)
      el.style.setProperty('--px', `${(x * 6).toFixed(1)}px`)
      el.style.setProperty('--py', `${(y * 6).toFixed(1)}px`)
    })
  }
  const sortir = () => cible && (remettre(cible), (cible = null))
  window.addEventListener('pointermove', bouger, { passive: true })
  document.addEventListener('pointerleave', sortir)
  return () => {
    window.removeEventListener('pointermove', bouger)
    document.removeEventListener('pointerleave', sortir)
  }
}
