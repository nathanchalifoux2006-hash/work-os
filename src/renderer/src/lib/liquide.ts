// Verre liquide : chaque panneau déforme ce qui se trouve derrière lui, comme une lentille.
// Technique : une « carte de déplacement » (image dont le rouge/vert = décalage horizontal/vertical) est calculée
// pour la taille et l'arrondi de chaque panneau, puis appliquée au fond avec un filtre SVG dans backdrop-filter.
// Les bords du panneau tirent l'image vers l'intérieur (effet de loupe sur les bords), le centre reste net.

const SVG_NS = 'http://www.w3.org/2000/svg'
const cache = new Map<string, string>()
let defs: SVGDefsElement | null = null
let compteur = 0

export const liquideSupporte = typeof CSS !== 'undefined' && CSS.supports('backdrop-filter', 'url(#a) blur(2px)')

function conteneur() {
  if (defs) return defs
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('width', '0')
  svg.setAttribute('height', '0')
  svg.setAttribute('aria-hidden', 'true')
  svg.style.position = 'absolute'
  svg.style.pointerEvents = 'none'
  defs = document.createElementNS(SVG_NS, 'defs')
  svg.appendChild(defs)
  document.body.appendChild(svg)
  return defs
}

/** Carte de déplacement d'un rectangle arrondi (calculée à demi-résolution, lissée par le filtre). */
function carte(w: number, h: number, r: number, bord: number): string {
  const k = 0.5
  const cw = Math.max(2, Math.round(w * k))
  const ch = Math.max(2, Math.round(h * k))
  const c = document.createElement('canvas')
  c.width = cw
  c.height = ch
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(cw, ch)
  const d = img.data
  const demiL = w / 2
  const demiH = h / 2
  for (let j = 0; j < ch; j++) {
    for (let i = 0; i < cw; i++) {
      const px = (i + 0.5) / k - demiL
      const py = (j + 0.5) / k - demiH
      const qx = Math.abs(px) - (demiL - r)
      const qy = Math.abs(py) - (demiH - r)
      const ext = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
      const sdf = ext + Math.min(Math.max(qx, qy), 0) - r // < 0 à l'intérieur
      const dist = -sdf // distance au bord, vers l'intérieur
      // Grossissement léger au centre (liquidGL : refraction 0,01 / magnify) : l'image est tirée vers le milieu
      let dx = dist > 0 ? -(px / demiL) * 0.1 : 0
      let dy = dist > 0 ? -(py / demiH) * 0.1 : 0
      if (dist > 0 && dist < bord) {
        // normale vers l'extérieur
        let nx = 0
        let ny = 0
        if (qx > 0 && qy > 0) {
          nx = qx / (ext || 1)
          ny = qy / (ext || 1)
        } else if (qx > qy) nx = 1
        else ny = 1
        nx *= Math.sign(px) || 1
        ny *= Math.sign(py) || 1
        // Biseau (liquidGL : bevelDepth / bevelWidth) : profil circulaire, doux à l'intérieur et très fort
        // tout au bord, comme la tranche arrondie d'un vrai verre
        const t = 1 - dist / bord
        const force = 1 - Math.sqrt(Math.max(0, 1 - t * t))
        dx += -nx * force * 0.9
        dy += -ny * force * 0.9
      }
      const o = (j * cw + i) * 4
      d[o] = 128 + dx * 127
      d[o + 1] = 128 + dy * 127
      d[o + 2] = 128
      d[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c.toDataURL()
}

/** Renvoie l'id d'un filtre SVG pour cette taille (créé une seule fois par taille). */
export function filtreLiquide(w: number, h: number, rayon: number, intensite = 1): string | null {
  if (!liquideSupporte || w < 8 || h < 8) return null
  const W = Math.round(w)
  const H = Math.round(h)
  const r = Math.min(rayon, W / 2, H / 2)
  // largeur du biseau : 15 % du plus petit côté (comme bevelWidth 0,15 de liquidGL)
  const bord = Math.max(14, Math.min(48, Math.min(W, H) * 0.15))
  const cle = `${W}x${H}x${Math.round(r)}x${intensite}`
  const deja = cache.get(cle)
  if (deja) return deja
  const id = `lq${++compteur}`
  const f = document.createElementNS(SVG_NS, 'filter')
  f.setAttribute('id', id)
  f.setAttribute('x', '0')
  f.setAttribute('y', '0')
  f.setAttribute('width', String(W))
  f.setAttribute('height', String(H))
  f.setAttribute('filterUnits', 'userSpaceOnUse')
  f.setAttribute('primitiveUnits', 'userSpaceOnUse')
  f.setAttribute('color-interpolation-filters', 'sRGB')
  const echelle = Math.round(bord * 1.4 * intensite)
  f.innerHTML = `
    <feImage href="${carte(W, H, r, bord)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="carte"/>
    <feDisplacementMap in="SourceGraphic" in2="carte" scale="${echelle}" xChannelSelector="R" yChannelSelector="G" result="r0"/>
    <feDisplacementMap in="SourceGraphic" in2="carte" scale="${Math.round(echelle * 1.1)}" xChannelSelector="R" yChannelSelector="G" result="b0"/>
    <feColorMatrix in="r0" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="rg"/>
    <feColorMatrix in="b0" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bl"/>
    <feBlend in="rg" in2="bl" mode="screen"/>`
  conteneur().appendChild(f)
  cache.set(cle, id)
  // évite d'accumuler des filtres quand on redimensionne la fenêtre
  if (cache.size > 160) {
    const [premiere, ancien] = cache.entries().next().value as [string, string]
    cache.delete(premiere)
    document.getElementById(ancien)?.remove()
  }
  return id
}

/** Applique le verre liquide à un élément et suit ses changements de taille. */
export function brancherLiquide(el: HTMLElement, rayon: number, flou = 3, intensite = 1) {
  if (!liquideSupporte) return () => {}
  let minuteur = 0
  const appliquer = () => {
    if (document.documentElement.classList.contains('leger')) {
      el.style.removeProperty('backdrop-filter')
      return
    }
    // Taille de mise en page (offsetWidth) et non getBoundingClientRect : celle-ci inclut les transformations
    // (ex. scale 0.96 pendant l'ouverture), ce qui décalait la carte et laissait un cadre visible sur les bords.
    const width = el.offsetWidth
    const height = el.offsetHeight
    // Petits éléments (tuiles, boutons) : simple flou, bien moins coûteux ; la réfraction est réservée aux grands panneaux.
    if (width * height < 60_000) {
      el.style.backdropFilter = `blur(${flou + 6}px) saturate(185%)`
      return
    }
    const id = filtreLiquide(width, height, rayon, intensite)
    if (id) el.style.backdropFilter = `blur(${flou}px) url(#${id}) saturate(185%) brightness(1.04)`
  }
  const ro = new ResizeObserver(() => {
    clearTimeout(minuteur)
    minuteur = window.setTimeout(appliquer, 60)
  })
  ro.observe(el)
  appliquer()
  return () => {
    ro.disconnect()
    clearTimeout(minuteur)
  }
}
