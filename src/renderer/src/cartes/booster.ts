// Le sachet du booster Élan (recto et verso), en SVG : utilisé dans la barre, et comme texture du sachet en 3D.
import { G, etoiles, f } from './art/outils'
import { RARETES, type Rarete } from '../../../shared/cartes'

/** Le logo « Deux vitres » de WorkOS (bleu, ou or pour le booster brillant), viewBox 0 0 168 168. */
export const logoWorkOS = (id: string, or = false) =>
  `<defs>${G(id + 'q', or ? [[0, '#FFF0B0'], [0.5, '#E9B23A'], [1, '#9C6A12']] : [[0, '#5B9BFF'], [0.55, '#2F6BFF'], [1, '#1D4ED8']], 0, 0, 1, 1)}${G(id + 'a', [[0, '#fff', 0.6], [1, '#fff', 0.22]])}${G(id + 'b', [[0, '#fff', 0.95], [1, '#fff', 0.6]])}</defs><rect x="4" y="4" width="160" height="160" rx="44" fill="url(#${id}q)"/><rect x="4" y="4" width="160" height="160" rx="44" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="3"/><rect x="34" y="40" width="58" height="88" rx="16" fill="url(#${id}a)" stroke="#fff" stroke-opacity=".7" stroke-width="2.5" transform="rotate(-12 63 84)"/><rect x="76" y="40" width="58" height="88" rx="16" fill="url(#${id}b)" stroke="#fff" stroke-width="2.5" transform="rotate(12 105 84)"/><path d="M44 66L60 110L84 74L108 110L124 66" fill="none" stroke="${or ? '#6B4508' : '#1E3A8A'}" stroke-opacity=".85" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`

/** Sachet complet (viewBox 0 0 200 300). `textes` : false pour la texture 3D (les textes y sont dessinés à part). */
export function booster(id: string, or = false, dos = false, textes = true) {
  const fd: [number, string][] = or ? [[0, '#7A4E0A'], [0.45, '#E3A82B'], [0.75, '#FFE39A'], [1, '#B87A14']] : [[0, '#1338B8'], [0.45, '#2F6BFF'], [0.75, '#6FA4FF'], [1, '#2449D8']]
  const cr: [number, string][] = or ? [[0, '#FFF4C8'], [1, '#C99A3A']] : [[0, '#DCE6FF'], [1, '#8FA8EE']]
  let zz = 'M0 14L0 4'
  let zb = 'M0 286L0 296'
  for (let x = 0; x < 200; x += 8) {
    zz += `L${x + 4} 0L${x + 8} 4`
    zb += `L${x + 4} 300L${x + 8} 296`
  }
  zz += 'L200 14Z'
  zb += 'L200 286Z'
  const fond = `<defs>${G(id + 'f', fd, 0, 0, 1, 1)}${G(id + 'c', cr)}${G(id + 'o', [[0, '#000', 0.3], [0.18, '#000', 0], [0.82, '#000', 0], [1, '#000', 0.32]], 0, 0, 1, 0)}${G(id + 's', [[0, '#1B1446'], [0.6, '#E2706A'], [1, '#FFD58A']])}<clipPath id="${id}w"><rect x="24" y="72" width="152" height="112" rx="12"/></clipPath></defs><path d="${zz}" fill="url(#${id}c)"/><rect y="12" width="200" height="276" fill="url(#${id}f)"/><rect y="12" width="200" height="276" fill="url(#${id}o)"/><path d="${zb}" fill="url(#${id}c)"/><line x1="6" y1="29" x2="194" y2="29" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" stroke-dasharray="5 4"/>`
  const etoilesFenetre = etoiles(9, 14, 200, 110).replace(/<circle cx="([\d.]+)" cy="([\d.]+)"/g, (_m, x, y) => `<circle cx="${f(24 + +x * 0.76)}" cy="${f(72 + +y * 0.5)}"`)
  const recto =
    `<g transform="translate(85.7 37) scale(.17)">${logoWorkOS(id + 'l', or)}</g><g clip-path="url(#${id}w)"><rect x="24" y="72" width="152" height="112" fill="url(#${id}s)"/>${etoilesFenetre}<circle cx="100" cy="152" r="22" fill="#FFF0C0"/><path d="M24 184L24 160L58 128L80 146L104 118L140 152L176 132L176 184Z" fill="#2A1840"/><path d="M58 128L80 146L104 118L140 152" fill="none" stroke="#E98A8A" stroke-width="1.5" stroke-linejoin="round"/></g><rect x="24" y="72" width="152" height="112" rx="12" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="2"/>` +
    (textes ? `<text x="100" y="224" text-anchor="middle" font-family="Inter,Segoe UI,sans-serif" font-weight="800" font-size="40" fill="#fff" letter-spacing="3">ÉLAN</text><text x="100" y="246" text-anchor="middle" font-family="Inter,Segoe UI,sans-serif" font-weight="600" font-size="11" fill="#fff" fill-opacity=".9" letter-spacing="1.5">BOOSTER · 5 CARTES</text><text x="100" y="266" text-anchor="middle" font-family="Inter,Segoe UI,sans-serif" font-size="10" fill="#fff" fill-opacity=".75">Édition 1 · Origines</text>` : '') +
    `<path d="M-10 150L210 60L210 84L-10 174Z" fill="#fff" opacity=".1"/>`
  let code = ''
  for (let i = 0; i < 34; i++) code += `<rect x="${f(62 + i * 2.3)}" y="220" width="${[1, 2, 1, 3, 1, 2][i % 6] * 0.7}" height="26" fill="#111"/>`
  const verso = `<g transform="translate(85.7 46) scale(.17)">${logoWorkOS(id + 'l', or)}</g><path d="M30 142H170M30 152H170" stroke="#fff" stroke-opacity=".3"/><rect x="56" y="212" width="88" height="42" rx="6" fill="#fff" opacity=".95"/>${code}`
  return `<svg viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${fond}${dos ? verso : recto}</svg>`
}

/** Symboles de rareté (cercle, losange, étoile, couronne), en SVG. */
const rond = (c: string) => `<svg viewBox="-6 -6 12 12"><circle r="4.3" fill="${c}" stroke="#fff" stroke-width="1.3"/></svg>`
const losange = (c: string) => `<svg viewBox="-6 -6 12 12"><path d="M0 -5.4L4.6 0L0 5.4L-4.6 0Z" fill="${c}" stroke="#fff" stroke-width="1.2"/></svg>`
const etoile = (c: string) => `<svg viewBox="-6 -6 12 12"><path d="M0 -5.6L1.6 -1.8L5.6 -1.6L2.5 1L3.5 5.2L0 2.9L-3.5 5.2L-2.5 1L-5.6 -1.6L-1.6 -1.8Z" fill="${c}" stroke="#fff" stroke-width="1"/></svg>`
const couronne = `<svg viewBox="-7 -7 14 14"><path d="M-6 4L-6.4 -3.6L-2.8 -.6L0 -5L2.8 -.6L6.4 -3.6L6 4Z" fill="#F0B429" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/></svg>`
export const ETINCELLE = `<svg viewBox="-7 -7 14 14"><path d="M0 -6L1.4 -1.4L6 0L1.4 1.4L0 6L-1.4 1.4L-6 0L-1.4 -1.4Z" fill="#7FD8FF" stroke="#fff" stroke-width=".8"/></svg>`
export const SYMBOLES: Record<Rarete, string> = {
  C: rond('#8E97AE'),
  P: rond('#2FA56B') + rond('#2FA56B'),
  R: losange('#2F6BFF'),
  E: losange('#7B4DFF') + losange('#7B4DFF'),
  L: etoile('#F0B429'),
  M: etoile('#FF5FC8') + etoile('#FF5FC8'),
  K: couronne
}
export const couleurRarete = (r: Rarete) => (r === 'M' ? '#FF8FE3' : RARETES[r].couleur)

/** Mélange deux couleurs (#rrggbb), t = part de la première. */
export function melange(a: string, b: string, t: number) {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
  const A = h(a)
  const B = h(b)
  return `rgb(${A.map((v, i) => Math.round(v * t + B[i] * (1 - t))).join(',')})`
}
