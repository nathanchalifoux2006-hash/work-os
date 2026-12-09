// Boîte à outils des dessins de cartes : paysages en aplats superposés, en SVG (texte), pour rester nets à toutes les tailles.
// Chaque dessin reçoit un préfixe unique `p` pour ses dégradés (plusieurs cartes peuvent être affichées en même temps).
// Cadre normal : 200 × 135. Pleine illustration : 200 × 280.

export type Art = (p: string) => string

/** Hasard déterministe : le même dessin à chaque fois. */
export const R = (s: number) => {
  s = (s * 7919 + 12345) % 2147483647 || 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
export const f = (v: number) => String(Math.round(v * 10) / 10)
type Stop = [number, string, number?]
const st = (a: Stop[]) => a.map(([o, c, op = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${op}"/>`).join('')
export const G = (id: string, a: Stop[], x1 = 0, y1 = 0, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(a)}</linearGradient>`
export const RG = (id: string, a: Stop[]) => `<radialGradient id="${id}">${st(a)}</radialGradient>`
const etale = (cols: string[]): Stop[] => cols.map((c, i) => [cols.length === 1 ? 0 : i / (cols.length - 1), c])

/** Fond dégradé vertical (ciel, mur, eau profonde). */
export const fond = (p: string, cols: string[], h = 135) => `<defs>${G(p + 'fd', etale(cols))}</defs><rect width="200" height="${h}" fill="url(#${p}fd)"/>`
/** Bande dégradée quelconque. */
export const bande = (p: string, id: string, x: number, y: number, w: number, h: number, cols: string[], horiz = false) => `<defs>${G(p + id, etale(cols), 0, 0, horiz ? 1 : 0, horiz ? 0 : 1)}</defs><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="url(#${p}${id})"/>`
/** Lueur ronde (soleil, lampe, lune, aura). */
export const lueur = (p: string, x: number, y: number, r: number, col: string, op = 1) => {
  const id = `${p}l${Math.round(x)}_${Math.round(y)}_${Math.round(r)}`
  return `<defs>${RG(id, [[0, col, op], [1, col, 0]])}</defs><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${id})"/>`
}
export const soleil = (p: string, x: number, y: number, r: number, col = '#FFF4D4', glow = '#FFD9A0') => lueur(p, x, y, r * 2.6, glow, 0.9) + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${col}"/>`
export const lune = (x: number, y: number, r: number, col: string, ciel: string) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${col}"/><circle cx="${f(x + r * 0.45)}" cy="${f(y - r * 0.3)}" r="${f(r * 0.9)}" fill="${ciel}"/>`
export const pleineLune = (p: string, x: number, y: number, r: number, col = '#FFF6DA') => lueur(p, x, y, r * 2.2, col, 0.45) + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${col}"/><circle cx="${f(x - r * 0.3)}" cy="${f(y - r * 0.2)}" r="${f(r * 0.22)}" fill="#000" opacity=".06"/><circle cx="${f(x + r * 0.35)}" cy="${f(y + r * 0.3)}" r="${f(r * 0.15)}" fill="#000" opacity=".06"/>`

export const etoiles = (seed: number, n: number, w: number, h: number, col = '#fff', y0 = 0) => {
  const r = R(seed)
  let o = ''
  for (let i = 0; i < n; i++) o += `<circle cx="${f(r() * w)}" cy="${f(y0 + r() * h)}" r="${(r() * 0.8 + 0.25).toFixed(2)}" fill="${col}" opacity="${(r() * 0.6 + 0.3).toFixed(2)}"/>`
  return o
}
/** Scintillements à quatre branches (animés dans les cartes). */
export const scint = (seed: number, n: number, x0: number, y0: number, w: number, h: number, col = '#FFF6D0') => {
  const r = R(seed)
  let o = ''
  for (let i = 0; i < n; i++) o += `<path class="ce-scint" d="M0 -6L1.3 -1.3L6 0L1.3 1.3L0 6L-1.3 1.3L-6 0L-1.3 -1.3Z" fill="${col}" transform="translate(${f(x0 + r() * w)} ${f(y0 + r() * h)}) scale(${(0.4 + r() * 0.8).toFixed(2)})" style="animation-delay:${(-r() * 3).toFixed(2)}s"/>`
  return o
}
/** Braises / bulles qui montent (animées). */
export const braises = (seed: number, n: number, x0: number, y0: number, w: number, h: number, cols: string[]) => {
  const r = R(seed)
  let o = ''
  for (let i = 0; i < n; i++) o += `<circle class="ce-braise" cx="${f(x0 + r() * w)}" cy="${f(y0 + r() * h)}" r="${f(0.8 + r() * 1.6)}" fill="${cols[i % cols.length]}" style="animation-delay:${(-r() * 4).toFixed(2)}s;animation-duration:${f(3 + r() * 3)}s"/>`
  return o
}
/** Crête douce (collines, dunes, vagues lointaines). */
export const crete = (seed: number, y: number, amp: number, col: string, h = 135, n = 8, w = 200) => {
  const r = R(seed)
  const p: [number, number][] = []
  for (let i = 0; i <= n; i++) p.push([(i * w) / n, y + (r() - 0.5) * 2 * amp])
  let d = `M0 ${h}L0 ${f(p[0][1])}`
  for (let i = 1; i < n; i++) d += `Q${f(p[i][0])} ${f(p[i][1])} ${f((p[i][0] + p[i + 1][0]) / 2)} ${f((p[i][1] + p[i + 1][1]) / 2)}`
  return `<path d="${d}L${w} ${f(p[n][1])}L${w} ${h}Z" fill="${col}"/>`
}
/** Sol légèrement bombé. */
export const sol = (y: number, col: string, h = 135, bombe = 6) => `<path d="M0 ${y}Q100 ${y - bombe} 200 ${y}V${h}H0Z" fill="${col}"/>`
export const sapin = (x: number, y: number, h: number, col: string, neige?: string) => {
  const l = h * 0.36
  let o = `<rect x="${f(x - h * 0.03)}" y="${f(y - h * 0.12)}" width="${f(h * 0.06)}" height="${f(h * 0.12)}" fill="#3B2A22"/>`
  for (let i = 0; i < 3; i++) {
    const t = y - h * 0.1 - i * h * 0.27
    const w = l * (1 - i * 0.22)
    o += `<path d="M${f(x)} ${f(t - h * 0.42)}L${f(x + w)} ${f(t)}L${f(x - w)} ${f(t)}Z" fill="${col}"/>`
    if (neige) o += `<path d="M${f(x)} ${f(t - h * 0.42)}L${f(x + w * 0.35)} ${f(t - h * 0.27)}Q${f(x)} ${f(t - h * 0.22)} ${f(x - w * 0.35)} ${f(t - h * 0.27)}Z" fill="${neige}"/>`
  }
  return o
}
export const sapins = (seed: number, y: number, n: number, hmin: number, hmax: number, col: string, x0 = 0, x1 = 200) => {
  const r = R(seed)
  let o = ''
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0)
    const hh = hmin + r() * (hmax - hmin)
    const l = hh * 0.36
    o += `<path d="M${f(x)} ${f(y - hh)}L${f(x + l)} ${y}L${f(x - l)} ${y}Z" fill="${col}"/>`
  }
  return o
}
export const arbreRond = (x: number, y: number, s: number, tronc: string, feuil: string, ombre?: string) =>
  `<rect x="${f(x - s * 0.08)}" y="${f(y - s * 0.6)}" width="${f(s * 0.16)}" height="${f(s * 0.6)}" fill="${tronc}"/>` +
  `<circle cx="${f(x)}" cy="${f(y - s * 0.85)}" r="${f(s * 0.42)}" fill="${feuil}"/><circle cx="${f(x - s * 0.3)}" cy="${f(y - s * 0.7)}" r="${f(s * 0.3)}" fill="${feuil}"/><circle cx="${f(x + s * 0.3)}" cy="${f(y - s * 0.68)}" r="${f(s * 0.32)}" fill="${feuil}"/>` +
  (ombre ? `<circle cx="${f(x + s * 0.18)}" cy="${f(y - s * 0.72)}" r="${f(s * 0.26)}" fill="${ombre}"/>` : '')
/** Montagne : face éclairée, face à l'ombre, neige au sommet. */
export const montagne = (x: number, base: number, w: number, h: number, col: string, ombre: string, neige?: string) => {
  const sx = x
  const sy = base - h
  let o = `<path d="M${f(x - w / 2)} ${base}L${f(sx)} ${f(sy)}L${f(x + w / 2)} ${base}Z" fill="${col}"/><path d="M${f(sx)} ${f(sy)}L${f(x + w / 2)} ${base}L${f(x + w * 0.08)} ${base}L${f(x + w * 0.02)} ${f(sy + h * 0.45)}Z" fill="${ombre}"/>`
  if (neige) o += `<path d="M${f(sx)} ${f(sy)}L${f(sx + w * 0.14)} ${f(sy + h * 0.28)}L${f(sx + w * 0.05)} ${f(sy + h * 0.24)}L${f(sx - w * 0.02)} ${f(sy + h * 0.32)}L${f(sx - w * 0.09)} ${f(sy + h * 0.25)}L${f(sx - w * 0.14)} ${f(sy + h * 0.28)}Z" fill="${neige}"/>`
  return o
}
export const nuage = (x: number, y: number, s: number, col: string, op = 1) =>
  `<g fill="${col}" opacity="${op}"><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s * 1.6)}" ry="${f(s * 0.55)}"/><circle cx="${f(x - s * 0.6)}" cy="${f(y - s * 0.3)}" r="${f(s * 0.55)}"/><circle cx="${f(x + s * 0.1)}" cy="${f(y - s * 0.55)}" r="${f(s * 0.75)}"/><circle cx="${f(x + s * 0.8)}" cy="${f(y - s * 0.2)}" r="${f(s * 0.5)}"/></g>`
export const oiseau = (x: number, y: number, s: number, col: string) => `<path d="M${f(x)} ${f(y)}q${f(s)} ${f(-s)} ${f(s * 2)} 0q${f(s)} ${f(-s)} ${f(s * 2)} 0" fill="none" stroke="${col}" stroke-width="${f(Math.max(0.8, s * 0.4))}" stroke-linecap="round"/>`
export const vagues = (seed: number, y0: number, y1: number, n: number, col: string, op = 0.6) => {
  const r = R(seed)
  let o = ''
  for (let i = 0; i < n; i++) {
    const x = r() * 190
    const y = y0 + r() * (y1 - y0)
    const l = 8 + r() * 16
    o += `<path d="M${f(x)} ${f(y)}q${f(l / 4)} -2 ${f(l / 2)} 0t${f(l / 2)} 0" stroke="${col}" stroke-width="1" fill="none" opacity="${(op * (0.5 + r() * 0.5)).toFixed(2)}"/>`
  }
  return o
}
export const herbe = (seed: number, y: number, n: number, col: string, h = 10, x0 = 0, x1 = 200) => {
  const r = R(seed)
  let d = ''
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0)
    const hh = h * (0.5 + r() * 0.7)
    d += `M${f(x)} ${y}q${f((r() - 0.5) * 4)} ${f(-hh / 2)} ${f((r() - 0.5) * 6)} ${f(-hh)}`
  }
  return `<path d="${d}" stroke="${col}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`
}
/** Rayons fixes ou qui tournent (Légendaires et Mythiques). */
export const rayons = (cx: number, cy: number, n: number, len: number, larg: number, col: string, op = 0.12, tourne = false) => {
  let o = ''
  for (let i = 0; i < n; i++) o += `<path d="M0 0L${f(-larg)} ${f(-len)}L${f(larg)} ${f(-len)}Z" fill="${col}" opacity="${i % 2 ? op : op / 2}" transform="rotate(${f((i * 360) / n)})"/>`
  return `<g transform="translate(${f(cx)} ${f(cy)})">${tourne ? `<g class="ce-tourne">${o}</g>` : o}</g>`
}
/** Silhouettes humaines simples (de profil ou de face), pieds en (x, y). */
export const personne = (x: number, y: number, s: number, col: string, pose: 'debout' | 'bras' | 'court' | 'yoga' | 'marche' | 'grimpe' = 'debout') => {
  const t = (v: number) => f(v * s)
  const tete = `<circle cx="${f(x)}" cy="${f(y - 17 * s)}" r="${t(2.6)}" fill="${col}"/>`
  const corps = `<path d="M${f(x - 2 * s)} ${f(y - 14 * s)}h${t(4)}l${t(0.6)} ${t(7)}h${t(-5.2)}Z" fill="${col}"/>`
  const trait = (d: string) => `<path d="${d}" stroke="${col}" stroke-width="${t(1.7)}" stroke-linecap="round" fill="none"/>`
  const X = (v: number) => f(x + v * s)
  const Y = (v: number) => f(y + v * s)
  if (pose === 'bras') return tete + corps + trait(`M${X(-1.4)} ${Y(-13)}L${X(-6)} ${Y(-21)}M${X(1.4)} ${Y(-13)}L${X(6)} ${Y(-21)}M${X(-1.2)} ${Y(-7)}L${X(-1.8)} ${Y(0)}M${X(1.2)} ${Y(-7)}L${X(1.8)} ${Y(0)}`)
  if (pose === 'court') return `<circle cx="${X(1.5)}" cy="${Y(-17)}" r="${t(2.6)}" fill="${col}"/>` + trait(`M${X(1)} ${Y(-14)}L${X(-0.5)} ${Y(-7)}M${X(0.5)} ${Y(-12)}L${X(4.5)} ${Y(-9)}L${X(6)} ${Y(-12)}M${X(0.5)} ${Y(-12)}L${X(-3)} ${Y(-10)}L${X(-5)} ${Y(-7)}M${X(-0.5)} ${Y(-7)}L${X(4)} ${Y(-3.5)}L${X(3)} ${Y(0)}M${X(-0.5)} ${Y(-7)}L${X(-3.5)} ${Y(-3)}L${X(-7)} ${Y(-3.5)}`) + `<path d="M${X(-1.5)} ${Y(-14)}h${t(3.5)}l${t(-1)} ${t(7)}h${t(-2.6)}Z" fill="${col}"/>`
  if (pose === 'yoga') return tete + corps + trait(`M${X(-1.4)} ${Y(-13)}L${X(-1)} ${Y(-22)}M${X(1.4)} ${Y(-13)}L${X(1)} ${Y(-22)}M${X(-1)} ${Y(-7)}L${X(-1)} ${Y(0)}M${X(1)} ${Y(-7)}L${X(4.5)} ${Y(-4.5)}L${X(0)} ${Y(-3.5)}`)
  if (pose === 'marche') return tete + corps + trait(`M${X(-1.4)} ${Y(-13)}L${X(-3.5)} ${Y(-8)}M${X(1.4)} ${Y(-13)}L${X(3.2)} ${Y(-8.5)}M${X(-1)} ${Y(-7)}L${X(-3)} ${Y(0)}M${X(1)} ${Y(-7)}L${X(3)} ${Y(0)}`)
  if (pose === 'grimpe') return tete + corps + trait(`M${X(-1.4)} ${Y(-13)}L${X(-3)} ${Y(-20)}M${X(1.4)} ${Y(-13)}L${X(4)} ${Y(-18)}M${X(-1)} ${Y(-7)}L${X(-4)} ${Y(-3)}M${X(1)} ${Y(-7)}L${X(2.5)} ${Y(0)}`)
  return tete + corps + trait(`M${X(-1.4)} ${Y(-13)}L${X(-2.4)} ${Y(-7)}M${X(1.4)} ${Y(-13)}L${X(2.4)} ${Y(-7)}M${X(-1)} ${Y(-7)}L${X(-1.2)} ${Y(0)}M${X(1)} ${Y(-7)}L${X(1.2)} ${Y(0)}`)
}
/** Ombre portée au sol. */
export const ombre = (x: number, y: number, rx: number, op = 0.25) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(rx * 0.16)}" fill="#000" opacity="${op}"/>`
/** Plume / flamme pointue (ailes de phénix, plumes de paon), base en (0,0), pointe vers le haut. */
export const plume = (fill: string, a: number, L: number, w: number, cx: number, cy: number) =>
  `<path d="M0 0C${w} ${f(-L * 0.3)} ${f(w * 0.7)} ${f(-L * 0.75)} 0 ${-L}C${f(-w * 0.35)} ${f(-L * 0.7)} ${-w} ${f(-L * 0.35)} 0 0Z" fill="${fill}" transform="translate(${cx} ${cy}) rotate(${a})"/>`
/** Engrenage centré en (cx, cy). */
export const engrenage = (cx: number, cy: number, r: number, dents: number, col: string, trou: string) => {
  let d = ''
  for (let i = 0; i < dents * 2; i++) {
    const a = (i * Math.PI) / dents
    const a2 = ((i + 1) * Math.PI) / dents
    const rr = i % 2 ? r : r * 1.18
    d += `${i ? 'L' : 'M'}${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)}L${f(cx + Math.cos(a2) * rr)} ${f(cy + Math.sin(a2) * rr)}`
  }
  return `<path d="${d}Z" fill="${col}"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.35)}" fill="${trou}"/>`
}
/** Rideaux d'aurore boréale (animés). */
export const aurore = (p: string, y: number, h: number, cols: string[], n = 4) => {
  let o = `<defs>${G(p + 'au', [[0, cols[0], 0], [0.5, cols[0], 0.75], [1, cols[1] ?? cols[0], 0]])}</defs><g class="ce-aurore">`
  for (let i = 0; i < n; i++) {
    const x0 = -20 + i * 60
    o += `<path d="M${x0} ${y + h}C${x0 + 20} ${y + h * 0.4} ${x0 + 40} ${y + h * 0.9} ${x0 + 70} ${y}L${x0 + 85} ${y}C${x0 + 55} ${y + h * 0.9} ${x0 + 35} ${y + h * 0.5} ${x0 + 15} ${y + h}Z" fill="url(#${p}au)" opacity="${(0.55 + (i % 2) * 0.25).toFixed(2)}"/>`
  }
  return o + '</g>'
}
/** Feu d'artifice en (x, y). */
export const artifice = (x: number, y: number, r: number, col: string, n = 16) => {
  let o = ''
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n
    o += `<path d="M${f(x + Math.cos(a) * r * 0.25)} ${f(y + Math.sin(a) * r * 0.25)}L${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)}" stroke="${col}" stroke-width="1.2" stroke-linecap="round"/><circle cx="${f(x + Math.cos(a) * r * 1.12)}" cy="${f(y + Math.sin(a) * r * 1.12)}" r="1.3" fill="${col}"/>`
  }
  return o
}
