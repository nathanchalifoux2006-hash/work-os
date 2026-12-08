// Inclinaison 3D au survol des cartes et tuiles (.souleve), inspirée de liquidGL (tiltFactor 5°, tiltEase 400 ms).
// Un seul écouteur pour toute l'interface, calculé au plus une fois par image.

const FACTEUR = 9 // degrés au plus (petites cartes) ; les grandes s'inclinent moins
let cible: HTMLElement | null = null
let image = 0

function remettre(el: HTMLElement) {
  el.style.removeProperty('--rx')
  el.style.removeProperty('--ry')
  el.style.removeProperty('--px')
  el.style.removeProperty('--py')
  el.style.removeProperty('--lx')
  el.style.removeProperty('--ly')
}

export function brancherInclinaison() {
  const bouger = (e: PointerEvent) => {
    if (document.documentElement.classList.contains('reduit')) return
    const el = (e.target as HTMLElement | null)?.closest?.('.souleve, [data-incliner]') as HTMLElement | null
    if (cible && cible !== el) remettre(cible)
    cible = el
    if (!el || image) return
    image = requestAnimationFrame(() => {
      image = 0
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      // les grandes cartes s'inclinent moins (moins de 2°)
      const f = r.width * r.height > 60_000 ? 3.5 : FACTEUR
      el.style.setProperty('--rx', `${(-y * 2 * f).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${(x * 2 * f).toFixed(2)}deg`)
      el.style.setProperty('--px', `${(x * 16).toFixed(1)}px`)
      el.style.setProperty('--py', `${(y * 16).toFixed(1)}px`)
      el.style.setProperty('--lx', `${((x + 0.5) * 100).toFixed(0)}%`)
      el.style.setProperty('--ly', `${((y + 0.5) * 100).toFixed(0)}%`)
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
