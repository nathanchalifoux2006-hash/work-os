// Déballage en 3D (three.js) : vrai sachet en aluminium froissé, éclairage de studio, cartes épaisses,
// mouvements physiques (ressorts, gravité), lumière volumétrique et étincelles.
// Économie : textures de taille modérée, pas d'ombres, rendu ralenti quand rien ne bouge, et TOUT est libéré
// (géométries, textures, contexte WebGL) à la fermeture : la fenêtre n'existe que le temps du déballage.

import * as T from 'three'
import { carte, pleineIllustration, estEclat, NB_CARTES, RARETES, SERIES, type Rarete } from '../../../shared/cartes'
import { dessin } from './art'
import { R } from './art/outils'
import { booster, couleurRarete, logoWorkOS, melange } from './booster'
import { contexteAudio, niveauSons } from '../lib/sons'

export interface OptionsScene {
  cartes: { n: number; nouvelle: boolean; eclats: number }[]
  brillant: boolean
  depart: { x: number; y: number; w: number; h: number } | null
  differentes: number
  total: number
  reste: number
  onFermer: () => void
  onSuivant: () => void
}

// ---------- textures dessinées (gardées en cache : les mêmes servent à chaque déballage) ----------
const CW = 512
const CH = 717
const EM = CW / 20
const PW = 1.6
const PH = 2.4
const YT = PH / 2 - PH * 0.0967
const PRISME = ['#FF5E7E', '#FFB443', '#FFF06A', '#5CF0A0', '#4FC3FF', '#8F7BFF', '#FF6BD5', '#FF5E7E']
const CADRE: Record<Rarete, [string, string]> = { C: ['#EEF0F5', '#B7BECD'], P: ['#D3F5E2', '#4DB884'], R: ['#C2D8FF', '#2F6BFF'], E: ['#E3D2FF', '#7B4DFF'], L: ['#FFF2BE', '#D3941A'], M: ['#FFFFFF', '#FFFFFF'], K: ['#FFF4C8', '#A8790A'] }
const cache = new Map<string, Promise<HTMLCanvasElement> | HTMLCanvasElement>()
function memo<V extends Promise<HTMLCanvasElement> | HTMLCanvasElement>(k: string, f: () => V): V {
  if (!cache.has(k)) cache.set(k, f())
  return cache.get(k) as V
}
const toile = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!]
}
const svgImg = (inner: string, vb: string, w: number, h: number) =>
  new Promise<HTMLImageElement | null>((res) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = () => res(null)
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${Math.round(w)}" height="${Math.round(h)}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`)
  })

function symbole(x: CanvasRenderingContext2D, r: Rarete, cx: number, cy: number, s: number) {
  const M: Record<Rarete, [string, string][]> = { C: [['o', '#8E97AE']], P: [['o', '#2FA56B'], ['o', '#2FA56B']], R: [['d', '#2F6BFF']], E: [['d', '#7B4DFF'], ['d', '#7B4DFF']], L: [['s', '#F0B429']], M: [['s', '#FF5FC8'], ['s', '#FF5FC8']], K: [['k', '#F0B429']] }
  const l = M[r]
  l.forEach(([t, col], i) => {
    x.save()
    x.translate(cx - (l.length - 1 - i) * s * 0.95, cy)
    x.beginPath()
    if (t === 'o') x.arc(0, 0, s * 0.36, 0, 7)
    else if (t === 'd') {
      x.moveTo(0, -s * 0.45)
      x.lineTo(s * 0.38, 0)
      x.lineTo(0, s * 0.45)
      x.lineTo(-s * 0.38, 0)
      x.closePath()
    } else if (t === 's') {
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5
        const rr = k % 2 ? s * 0.2 : s * 0.47
        x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
      }
      x.closePath()
    } else {
      const q = s / 14
      ;[[-6, 4], [-6.4, -3.6], [-2.8, -0.6], [0, -5], [2.8, -0.6], [6.4, -3.6], [6, 4]].forEach(([a, b], k) => (k ? x.lineTo(a * q, b * q) : x.moveTo(a * q, b * q)))
      x.closePath()
    }
    x.fillStyle = col
    x.fill()
    x.lineWidth = s * 0.1
    x.strokeStyle = '#fff'
    x.stroke()
    x.restore()
  })
}
function lignes(x: CanvasRenderingContext2D, txt: string, maxW: number) {
  const L: string[] = []
  let l = ''
  for (const m of txt.split(' ')) {
    const t = l ? l + ' ' + m : m
    if (x.measureText(t).width > maxW && l) {
      L.push(l)
      l = m
    } else l = t
  }
  if (l) L.push(l)
  return L
}

async function canvasCarte(n: number) {
  const c = carte(n)
  const s = SERIES[c.serie]
  const full = pleineIllustration(c)
  const eclat = estEclat(c)
  const [cv, x] = toile(CW, CH)
  const rr = (X: number, Y: number, w: number, h: number, r: number) => {
    x.beginPath()
    x.roundRect(X, Y, w, h, r)
  }
  let g: CanvasGradient
  if (c.r === 'M') {
    g = x.createConicGradient(0, CW / 2, CH / 2)
    PRISME.forEach((k, i) => g.addColorStop(i / (PRISME.length - 1), k))
  } else if (eclat) {
    g = x.createLinearGradient(0, 0, CW, CH)
    ;['#FFFFFF', '#BFD2F2', '#FCE8FF', '#B8F0FF', '#E6DCFF', '#FFFFFF'].forEach((k, i) => g.addColorStop(i / 5, k))
  } else {
    g = x.createLinearGradient(0, 0, CW, CH)
    g.addColorStop(0, CADRE[c.r][0])
    g.addColorStop(1, CADRE[c.r][1])
  }
  x.fillStyle = g
  rr(0, 0, CW, CH, 1.3 * EM)
  x.fill()
  const P = 0.6 * EM
  const iw = CW - 2 * P
  const ih = CH - 2 * P
  const pd = 0.8 * EM
  const yT = P + 1.75 * EM
  x.save()
  rr(P, P, iw, ih, 0.85 * EM)
  x.clip()
  if (full) {
    x.fillStyle = '#111'
    x.fillRect(P, P, iw, ih)
    const im = await svgImg(dessin(n), '0 0 200 280', iw, ih)
    if (im) x.drawImage(im, P, P, iw, ih)
    let gg = x.createLinearGradient(0, P, 0, P + 3.4 * EM)
    gg.addColorStop(0, 'rgba(0,0,0,.42)')
    gg.addColorStop(1, 'rgba(0,0,0,0)')
    x.fillStyle = gg
    x.fillRect(P, P, iw, 3.4 * EM)
    gg = x.createLinearGradient(0, P + ih * 0.45, 0, P + ih)
    gg.addColorStop(0, 'rgba(8,6,20,0)')
    gg.addColorStop(0.45, 'rgba(8,6,20,.85)')
    gg.addColorStop(1, 'rgba(8,6,20,.92)')
    x.fillStyle = gg
    x.fillRect(P, P + ih * 0.45, iw, ih * 0.55)
  } else {
    x.fillStyle = melange(s.couleur, '#FFFDF8', 0.1)
    x.fillRect(P, P, iw, ih)
  }
  x.textBaseline = 'middle'
  x.textAlign = 'left'
  x.fillStyle = full ? '#fff' : '#1A1F33'
  x.font = `700 ${1.3 * EM}px Inter, "Segoe UI", sans-serif`
  if (full) {
    x.shadowColor = 'rgba(0,0,0,.6)'
    x.shadowBlur = 8
  }
  x.fillText(c.nom, P + pd, yT, iw - 2 * pd - 3.2 * EM)
  x.shadowBlur = 0
  symbole(x, c.r, P + iw - pd - 0.55 * EM, yT, 1.15 * EM)
  x.font = `italic 500 ${1.12 * EM}px Georgia, "Times New Roman", serif`
  const L = lignes(x, '« ' + c.citation + ' »', iw - 2 * pd)
  const lh = 1.36 * 1.12 * EM
  let y: number
  if (full) y = P + ih - 0.6 * EM - (1.2 * EM + 0.6 * EM + L.length * lh + 0.3 * EM + 1.2 * EM + 1.6 * EM)
  else {
    const ax = P + pd
    const ay = yT + 1.4 * EM
    const aw = iw - 2 * pd
    const ah = (aw * 135) / 200
    x.save()
    rr(ax, ay, aw, ah, 0.55 * EM)
    x.clip()
    x.fillStyle = '#223'
    x.fillRect(ax, ay, aw, ah)
    const im = await svgImg(dessin(n), '0 0 200 135', aw, ah)
    if (im) x.drawImage(im, ax, ay, aw, ah)
    x.restore()
    x.strokeStyle = 'rgba(0,0,0,.14)'
    x.lineWidth = 2
    rr(ax, ay, aw, ah, 0.55 * EM)
    x.stroke()
    y = ay + ah + 0.55 * EM
  }
  const yb = y + 0.6 * EM
  x.fillStyle = s.couleur
  x.beginPath()
  x.arc(P + pd + 0.37 * EM, yb, 0.37 * EM, 0, 7)
  x.fill()
  x.fillStyle = full ? 'rgba(255,255,255,.82)' : '#4A5270'
  x.font = `600 ${0.92 * EM}px Inter, "Segoe UI", sans-serif`
  x.fillText(`${s.nom} · ${s.theme}`, P + pd + 1.1 * EM, yb)
  x.textAlign = 'right'
  x.globalAlpha = 0.75
  x.fillText(`${String(n).padStart(3, '0')}/${NB_CARTES}`, P + iw - pd, yb)
  x.globalAlpha = 1
  y = yb + 1.15 * EM
  x.textAlign = 'left'
  x.textBaseline = 'top'
  x.fillStyle = full ? '#fff' : '#262B42'
  x.font = `italic 500 ${1.12 * EM}px Georgia, "Times New Roman", serif`
  L.forEach((l, i) => x.fillText(l, P + pd, y + i * lh))
  y += L.length * lh + 0.3 * EM
  x.textAlign = 'right'
  x.font = `${0.9 * EM}px Inter, "Segoe UI", sans-serif`
  x.fillStyle = full ? 'rgba(255,255,255,.82)' : '#5B6380'
  x.fillText(c.auteur, P + iw - pd, y)
  x.textBaseline = 'alphabetic'
  x.font = `${0.78 * EM}px Inter, "Segoe UI", sans-serif`
  x.fillStyle = full ? 'rgba(255,255,255,.75)' : '#7A819A'
  const yp = P + ih - 0.6 * EM
  x.textAlign = 'left'
  x.fillText('Élan · Origines', P + pd, yp)
  x.textAlign = 'right'
  x.fillText(RARETES[c.r].nom + (eclat ? ' · Éclat' : ''), P + iw - pd, yp)
  x.restore()
  x.strokeStyle = 'rgba(255,255,255,.5)'
  x.lineWidth = 3
  rr(1.5, 1.5, CW - 3, CH - 3, 1.3 * EM)
  x.stroke()
  return cv
}
function canvasMasque(r: Rarete, type: 'iri' | 'metal', eclat: boolean) {
  const s = 0.25
  const [cv, x] = toile(CW * s, CH * s)
  const P = 0.6 * EM * s
  x.fillStyle = '#000'
  x.fillRect(0, 0, cv.width, cv.height)
  if (type === 'iri') {
    x.fillStyle = '#fff'
    if (r === 'R' && !eclat) {
      const pd = 0.8 * EM * s
      const aw = cv.width - 2 * P - 2 * pd
      x.fillRect(P + pd, P + 3.15 * EM * s, aw, (aw * 135) / 200)
    } else x.fillRect(0, 0, cv.width, cv.height)
  } else {
    x.fillStyle = '#fff'
    x.fillRect(0, 0, cv.width, cv.height)
    x.fillStyle = r === 'K' ? '#555' : '#000'
    x.beginPath()
    x.roundRect(P, P, cv.width - 2 * P, cv.height - 2 * P, 0.85 * EM * s)
    x.fill()
  }
  return cv
}
async function canvasDos() {
  const [cv, x] = toile(CW, CH)
  x.beginPath()
  x.roundRect(0, 0, CW, CH, 1.3 * EM)
  x.clip()
  const g = x.createRadialGradient(CW / 2, CH * 0.4, 10, CW / 2, CH * 0.45, CH * 0.75)
  g.addColorStop(0, '#6FA4FF')
  g.addColorStop(0.55, '#2048C9')
  g.addColorStop(1, '#0D1E66')
  x.fillStyle = g
  x.fillRect(0, 0, CW, CH)
  x.strokeStyle = 'rgba(255,255,255,.07)'
  x.lineWidth = 2
  for (let i = -CH; i < CW + CH; i += 30) {
    x.beginPath()
    x.moveTo(i, 0)
    x.lineTo(i + CH, CH)
    x.stroke()
    x.beginPath()
    x.moveTo(i, CH)
    x.lineTo(i + CH, 0)
    x.stroke()
  }
  x.strokeStyle = 'rgba(255,255,255,.3)'
  x.lineWidth = 0.45 * EM
  x.beginPath()
  x.roundRect(0.55 * EM, 0.55 * EM, CW - 1.1 * EM, CH - 1.1 * EM, 0.95 * EM)
  x.stroke()
  const im = await svgImg(logoWorkOS('dl3', false), '0 0 168 168', 220, 220)
  if (im) x.drawImage(im, CW / 2 - 110, CH * 0.42 - 110, 220, 220)
  x.fillStyle = '#fff'
  x.font = `700 ${2.4 * EM}px Inter, "Segoe UI", sans-serif`
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.letterSpacing = '6px'
  x.fillText('ÉLAN', CW / 2, CH * 0.42 + 160)
  return cv
}
async function canvasSachet(or: boolean, dos: boolean) {
  const [cv, x] = toile(512, 768)
  const svg = booster('t' + (or ? 'o' : 'b') + (dos ? 'd' : 'f'), or, dos, false).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
  const im = await svgImg(svg, '0 0 200 300', 512, 768)
  if (im) x.drawImage(im, 0, 0, 512, 768)
  x.fillStyle = '#fff'
  x.textAlign = 'center'
  const k = 512 / 600
  if (!dos) {
    x.font = `700 ${120 * k}px Inter, "Segoe UI", sans-serif`
    x.letterSpacing = '8px'
    x.fillText('ÉLAN', 256, 672 * k)
    x.letterSpacing = '3px'
    x.globalAlpha = 0.9
    x.font = `600 ${33 * k}px Inter, "Segoe UI", sans-serif`
    x.fillText('BOOSTER · 5 CARTES', 256, 738 * k)
    x.letterSpacing = '0px'
    x.globalAlpha = 0.75
    x.font = `${30 * k}px Inter, "Segoe UI", sans-serif`
    x.fillText('Édition 1 · Origines', 256, 798 * k)
  } else {
    x.globalAlpha = 0.95
    x.font = `700 ${40 * k}px Inter, "Segoe UI", sans-serif`
    x.fillText('5 cartes à collectionner', 256, 310 * k)
    x.globalAlpha = 0.8
    x.font = `${30 * k}px Inter, "Segoe UI", sans-serif`
    x.fillText('1 heure de création = 1 booster', 256, 360 * k)
    x.fillText(`${NB_CARTES} cartes · 7 raretés`, 256, 402 * k)
  }
  x.globalAlpha = 1
  return cv
}
/** Plis de l'aluminium et dents des soudures, en carte de normales. */
function canvasPlis() {
  const w = 256
  const h = 384
  const [c, x] = toile(w, h)
  x.fillStyle = '#808080'
  x.fillRect(0, 0, w, h)
  const r = R(77)
  x.filter = 'blur(1.2px)'
  x.lineCap = 'round'
  for (let i = 0; i < 64; i++) {
    const x0 = r() * w
    const y0 = h * 0.06 + r() * h * 0.88
    const a = r() * Math.PI
    const l = 15 + r() * 85
    x.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.45)' : 'rgba(0,0,0,.45)'
    x.lineWidth = 0.8 + r() * 2.2
    x.beginPath()
    x.moveTo(x0, y0)
    x.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l)
    x.stroke()
  }
  x.filter = 'none'
  const b = Math.round(h * 0.047)
  for (let i = 0; i < w; i++) {
    const v = Math.round(128 + 100 * Math.sin((i / w) * Math.PI * 50))
    x.fillStyle = `rgb(${v},${v},${v})`
    x.fillRect(i, 0, 1, b)
    x.fillRect(i, h - b, 1, b)
  }
  const src = x.getImageData(0, 0, w, h).data
  const out = x.createImageData(w, h)
  const o = out.data
  const H = (X: number, Y: number) => src[(Math.min(h - 1, Math.max(0, Y)) * w + Math.min(w - 1, Math.max(0, X))) * 4] / 255
  for (let Y = 0; Y < h; Y++)
    for (let X = 0; X < w; X++) {
      const dx = (H(X + 1, Y) - H(X - 1, Y)) * 3
      const dy = (H(X, Y + 1) - H(X, Y - 1)) * 3
      const L = Math.hypot(dx, dy, 1)
      const j = (Y * w + X) * 4
      o[j] = (-dx / L * 0.5 + 0.5) * 255
      o[j + 1] = (dy / L * 0.5 + 0.5) * 255
      o[j + 2] = (1 / L * 0.5 + 0.5) * 255
      o[j + 3] = 255
    }
  x.putImageData(out, 0, 0)
  return c
}
function canvasRond() {
  const [c, x] = toile(64, 64)
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.22, 'rgba(255,255,255,.6)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 64, 64)
  return c
}
function canvasRai() {
  const [c, x] = toile(32, 128)
  let g = x.createLinearGradient(0, 128, 0, 0)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 32, 128)
  x.globalCompositeOperation = 'destination-in'
  g = x.createLinearGradient(0, 0, 32, 0)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(0.5, 'rgba(0,0,0,1)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 32, 128)
  return c
}
function canvasLigne() {
  const [c, x] = toile(128, 16)
  const g = x.createLinearGradient(0, 0, 0, 16)
  g.addColorStop(0, 'rgba(255,255,255,0)')
  g.addColorStop(0.5, 'rgba(255,255,255,1)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 128, 16)
  return c
}

// ---------- sons (bruits filtrés : souffle, papier, frottement) ----------
function sons() {
  let ac: AudioContext | null = null
  const ctx = () => (ac ??= contexteAudio())
  const vol = () => niveauSons() * 2.2
  const bruit = (dur: number, f0: number, f1: number, v: number, q = 1, type: BiquadFilterType = 'bandpass') => {
    if (!vol()) return
    const a = ctx()
    const n = Math.floor(a.sampleRate * dur)
    const buf = a.createBuffer(1, n, a.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    const s = a.createBufferSource()
    const fl = a.createBiquadFilter()
    const g = a.createGain()
    const t = a.currentTime
    s.buffer = buf
    fl.type = type
    fl.Q.value = q
    fl.frequency.setValueAtTime(f0, t)
    fl.frequency.exponentialRampToValueAtTime(f1, t + dur)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v * vol(), t + dur * 0.2)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(fl).connect(g).connect(a.destination)
    s.start(t)
  }
  const ton = (fr: number, dur: number, v: number, ret = 0) => {
    if (!vol()) return
    const a = ctx()
    const t = a.currentTime + ret
    const o = a.createOscillator()
    const g = a.createGain()
    o.frequency.value = fr
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v * vol(), t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(a.destination)
    o.start(t)
    o.stop(t + dur + 0.05)
  }
  return {
    vol: () => bruit(0.9, 260, 1500, 0.12, 0.7),
    crac: () => bruit(0.06, 4200, 2600, 0.14, 1.5, 'highpass'),
    dechire: () => bruit(0.4, 2600, 1800, 0.5, 0.8),
    chute: () => bruit(0.55, 900, 180, 0.1, 0.8),
    carte: () => bruit(0.24, 2200, 600, 0.22, 0.9),
    charge: () => {
      if (!vol()) return
      const a = ctx()
      const o = a.createOscillator()
      const g = a.createGain()
      const t = a.currentTime
      o.frequency.setValueAtTime(180, t)
      o.frequency.exponentialRampToValueAtTime(900, t + 0.9)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.07 * vol(), t + 0.8)
      g.gain.linearRampToValueAtTime(0, t + 0.95)
      o.connect(g).connect(a.destination)
      o.start(t)
      o.stop(t + 1)
    },
    rare: (r: Rarete) => {
      const notes = [523, 659, 784, 1047, 1319, 1568]
      const k = Math.max(2, ['C', 'P', 'R', 'E', 'L', 'M', 'K'].indexOf(r) + 1)
      for (let i = 0; i < k && i < notes.length; i++) ton(notes[i], 0.9, 0.09, i * 0.07)
    }
  }
}

// ---------- mouvement ----------
class Rs {
  x: number
  v = 0
  t: number
  constructor(x: number, public k: number, public c: number) {
    this.x = x
    this.t = x
  }
  pas(dt: number) {
    this.v += (this.k * (this.t - this.x) - this.c * this.v) * dt
    this.x += this.v * dt
  }
  calme() {
    return Math.abs(this.v) < 0.002 && Math.abs(this.t - this.x) < 0.002
  }
}
class Mobile {
  s: Rs[]
  r: Rs[]
  constructor(public o: T.Object3D, k = 80, c = 12) {
    this.s = [0, 1, 2].map((i) => new Rs(o.position.getComponent(i), k, c))
    this.r = [o.rotation.x, o.rotation.y, o.rotation.z].map((v) => new Rs(v, k, c))
  }
  vise(p?: (number | null)[] | null, r?: (number | null)[] | null) {
    p?.forEach((v, i) => v != null && (this.s[i].t = v))
    r?.forEach((v, i) => v != null && (this.r[i].t = v))
  }
  pas(dt: number) {
    this.s.forEach((s, i) => (s.pas(dt), this.o.position.setComponent(i, s.x)))
    this.r.forEach((s, i) => (s.pas(dt), (this.o.rotation[(['x', 'y', 'z'] as const)[i]] = s.x)))
  }
  calme() {
    return this.s.every((s) => s.calme()) && this.r.every((s) => s.calme())
  }
}
const easeOut = (k: number) => 1 - (1 - k) ** 3
const back = (k: number) => 1 + 2.5 * (k - 1) ** 3 + 1.5 * (k - 1) ** 2
const VS_CONE = 'varying float vY;varying vec3 vN;varying vec3 vV;void main(){vY=uv.y;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}'
const FS_CONE = 'uniform vec3 c;uniform float o;varying float vY;varying vec3 vN;varying vec3 vV;void main(){float f=pow(abs(dot(vN,vV)),3.0);float a=f*smoothstep(0.0,1.0,vY)*o*0.2;gl_FragColor=vec4(c,a);}'

/** WebGL disponible ? (sinon la fenêtre affiche le déballage simple en 2D) */
export function webglDispo() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/** Lance le déballage dans `racine`. Renvoie une fonction qui libère tout. */
export async function lancerScene(racine: HTMLElement, o: OptionsScene): Promise<() => void> {
  const cartes = o.cartes.map((c) => c.n)
  const best = carte(cartes[4]).r
  const cache_ = 'RELMK'.includes(best)
  const colB = couleurRarete(best)
  const S = sons()
  racine.style.setProperty('--lum', colB)
  racine.innerHTML = `<div class="deb-voile"></div><canvas class="deb-c3d"></canvas><div class="deb-flash"></div><div class="deb-rangee"></div><div class="deb-aide"></div><div class="deb-haut"><button type="button" class="tout">Tout révéler</button><button type="button" class="ferme">Fermer</button></div>`
  requestAnimationFrame(() => racine.classList.add('on'))
  S.vol()
  let vw = innerWidth
  let vh = innerHeight
  const renderer = new T.WebGLRenderer({ canvas: racine.querySelector('canvas')!, antialias: true, alpha: true, powerPreference: 'default' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.setSize(vw, vh, false)
  renderer.setClearColor(0, 0)
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  const jet: { dispose: () => void }[] = []
  const tex = (c: HTMLCanvasElement) => {
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    jet.push(t)
    return t
  }
  const texL = (c: HTMLCanvasElement) => {
    const t = new T.CanvasTexture(c)
    jet.push(t)
    return t
  }
  const scene = new T.Scene()
  // studio photo invisible : il ne sert qu'aux reflets sur le métal et le vernis
  {
    const s = new T.Scene()
    s.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: '#262c48', side: T.BackSide })))
    const pan = (w: number, h: number, col: string, k: number, pos: [number, number, number]) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide }))
      m.position.set(...pos)
      m.lookAt(0, 0, 0)
      s.add(m)
    }
    pan(9, 3, '#fff4e0', 5, [0, 8, 2])
    pan(1.4, 10, '#bcd4ff', 3, [-8, 0, 3])
    pan(1.4, 10, '#ffd2a8', 3, [8, 0, 1])
    pan(2.5, 1.4, '#ffffff', 1.4, [3.5, 3.5, 8])
    pan(7, 7, '#3b4fd8', 0.9, [0, -7, -5])
    const pm = new T.PMREMGenerator(renderer)
    const rt = pm.fromScene(s, 0.035)
    scene.environment = rt.texture
    jet.push(rt)
    pm.dispose()
    s.traverse((x) => {
      const m = x as T.Mesh
      m.geometry?.dispose()
      ;(m.material as T.Material | undefined)?.dispose?.()
    })
  }
  const cam = new T.PerspectiveCamera(35, vw / vh, 0.1, 400)
  cam.position.set(0, 0, 6.5)
  scene.add(cam)
  cam.updateMatrixWorld()
  const key = new T.DirectionalLight('#fff3e2', 1.5)
  key.position.set(-2, 4, 5)
  scene.add(key)
  const tR = texL(memo('rond', canvasRond))
  // cône de lumière volumétrique et poussière qui flotte dedans
  const cone = new T.Mesh(new T.CylinderGeometry(0.35, 2.7, 9, 32, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { c: { value: new T.Color(o.brillant ? '#FFD27A' : '#FFE8C4') }, o: { value: 0 } }, vertexShader: VS_CONE, fragmentShader: FS_CONE }))
  cone.position.set(0, 2.6, -1.6)
  scene.add(cone)
  const coneO = (cone.material as T.ShaderMaterial).uniforms.o
  const NP = 140
  const gP = new T.BufferGeometry()
  const pP = new Float32Array(NP * 3)
  const cP = new Float32Array(NP * 3)
  const phP = new Float32Array(NP)
  {
    const r = R(11)
    for (let i = 0; i < NP; i++) {
      pP[i * 3] = (r() - 0.5) * 3.4
      pP[i * 3 + 1] = (r() - 0.5) * 6
      pP[i * 3 + 2] = -1.6 + (r() - 0.5) * 3
      phP[i] = r() * 6.28
    }
  }
  gP.setAttribute('position', new T.BufferAttribute(pP, 3))
  gP.setAttribute('color', new T.BufferAttribute(cP, 3))
  const dust = new T.Points(gP, new T.PointsMaterial({ size: 0.035, map: tR, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  dust.frustumCulled = false
  scene.add(dust)
  class Parts {
    g = new T.BufferGeometry()
    p: Float32Array
    c: Float32Array
    v: Float32Array
    b: Float32Array
    vie: Float32Array
    max: Float32Array
    i = 0
    vivantes = 0
    constructor(public n: number, taille: number, public grav: number, public frein: number) {
      this.p = new Float32Array(n * 3)
      this.c = new Float32Array(n * 3)
      this.v = new Float32Array(n * 3)
      this.b = new Float32Array(n * 3)
      this.vie = new Float32Array(n)
      this.max = new Float32Array(n)
      this.g.setAttribute('position', new T.BufferAttribute(this.p, 3))
      this.g.setAttribute('color', new T.BufferAttribute(this.c, 3))
      const pts = new T.Points(this.g, new T.PointsMaterial({ size: taille, map: tR, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
      pts.frustumCulled = false
      scene.add(pts)
    }
    emet(p: number[], v: number[], col: number[], vie: number) {
      const i = this.i
      this.i = (i + 1) % this.n
      this.p.set(p, i * 3)
      this.v.set(v, i * 3)
      this.b.set(col, i * 3)
      this.vie[i] = vie
      this.max[i] = vie
      this.vivantes = this.n
    }
    pas(dt: number) {
      if (!this.vivantes) return
      let vivantes = 0
      const f = Math.exp(-this.frein * dt)
      for (let i = 0; i < this.n; i++) {
        const k = i * 3
        if (this.vie[i] <= 0) {
          this.c[k] = this.c[k + 1] = this.c[k + 2] = 0
          continue
        }
        vivantes++
        this.vie[i] -= dt
        this.v[k] *= f
        this.v[k + 1] = this.v[k + 1] * f + this.grav * dt
        this.v[k + 2] *= f
        this.p[k] += this.v[k] * dt
        this.p[k + 1] += this.v[k + 1] * dt
        this.p[k + 2] += this.v[k + 2] * dt
        const a = Math.max(0, this.vie[i] / this.max[i]) ** 1.5
        this.c[k] = this.b[k] * a
        this.c[k + 1] = this.b[k + 1] * a
        this.c[k + 2] = this.b[k + 2] * a
      }
      this.vivantes = vivantes
      this.g.attributes.position.needsUpdate = true
      this.g.attributes.color.needsUpdate = true
    }
  }
  const gerbe = new Parts(380, 0.055, -2.6, 1.6)
  const aspi = new Parts(200, 0.05, 0, 0)
  const petits = new Parts(140, 0.04, -2.2, 1.2)
  const coul = (h: string) => {
    const c = new T.Color(h)
    return [c.r, c.g, c.b]
  }
  const palette = best === 'M' ? null : best === 'L' || best === 'K' ? ['#FFE39A', '#FFC94A', '#FFF6D0'].map(coul) : [coul(colB), coul('#ffffff')]
  const unecoul = () => {
    if (palette) return palette[Math.floor(Math.random() * palette.length)]
    const c = new T.Color().setHSL(Math.random(), 1, 0.62)
    return [c.r, c.g, c.b]
  }

  // ---- le sachet ----
  const [cvF, cvD] = await Promise.all([memo('sf' + o.brillant, () => canvasSachet(o.brillant, false)), memo('sd' + o.brillant, () => canvasSachet(o.brillant, true))])
  const plis = texL(memo('plis', canvasPlis))
  const foil = (c: HTMLCanvasElement) => new T.MeshPhysicalMaterial({ map: tex(c), metalness: 0.55, roughness: 0.33, normalMap: plis, normalScale: new T.Vector2(0.4, 0.4), clearcoat: 0.5, clearcoatRoughness: 0.25, iridescence: 0.4, iridescenceIOR: 1.4, iridescenceThicknessRange: [200, 520], alphaTest: 0.5 })
  const mF = foil(cvF)
  const mD = foil(cvD)
  const geoSachet = (y0: number, y1: number, sx: number, sy: number) => {
    const g = new T.PlaneGeometry(PW, y1 - y0, sx, sy)
    g.translate(0, (y0 + y1) / 2, 0)
    const p = g.attributes.position
    const uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i)
      const Y = p.getY(i)
      const u = X / (PW / 2)
      const v = Y / (PH / 2)
      const lim = v >= 0 ? YT / (PH / 2) : 0.93
      p.setZ(i, Math.abs(v) < lim ? 0.1 * (1 - u ** 4) * (1 - (Math.abs(v) / lim) ** 8) : 0)
      uv.setXY(i, (X + PW / 2) / PW, (Y + PH / 2) / PH)
    }
    g.computeVertexNormals()
    return g
  }
  const gCorps = geoSachet(-PH / 2, YT, 32, 48)
  const gLang = geoSachet(YT, PH / 2, 40, 5)
  const gLang2 = gLang.clone()
  const baseL = (gLang.attributes.position.array as Float32Array).slice()
  const baseC = (gCorps.attributes.position.array as Float32Array).slice()
  const sachet = new T.Group()
  const lang = new T.Group()
  const cF = new T.Mesh(gCorps, mF)
  const cD = new T.Mesh(gCorps, mD)
  cD.rotation.y = Math.PI
  const lF = new T.Mesh(gLang, mF)
  const lD = new T.Mesh(gLang2, mD)
  lD.rotation.y = Math.PI
  lang.add(lF, lD)
  const lueur = new T.Mesh(new T.PlaneGeometry(PW, 0.17), new T.MeshBasicMaterial({ map: texL(memo('ligne', canvasLigne)), color: colB, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }))
  lueur.position.set(0, YT + 0.03, 0.004)
  const lumIn = new T.PointLight(colB, 0, 4, 2)
  lumIn.position.set(0, YT + 0.05, 0.3)
  sachet.add(cF, cD, lang, lueur, lumIn)
  const pivot = new T.Group()
  const vol = new T.Group()
  pivot.position.y = 0.08
  scene.add(pivot)
  pivot.add(vol)
  vol.add(sachet)
  const mPiv = new Mobile(pivot, 38, 9)
  const plier = (p: number) => {
    ;([[gLang, 1], [gLang2, -1]] as [T.BufferGeometry, number][]).forEach(([g, sg]) => {
      const a = g.attributes.position
      for (let i = 0; i < a.count; i++) {
        const lx = baseL[i * 3]
        const ly = baseL[i * 3 + 1]
        const xn = (lx * sg + PW / 2) / PW
        const k = Math.min(1, Math.max(0, (p * 1.18 - xn) / 0.18))
        const th = k * (0.95 + (1 - xn) * 0.5)
        const dy = ly - YT
        const lift = k * 0.085 * (1 + (1 - xn) * 0.7)
        a.setY(i, YT + lift + dy * Math.cos(th))
        a.setZ(i, sg * (dy * Math.sin(th) + k * 0.04))
      }
      a.needsUpdate = true
      g.computeVertexNormals()
    })
  }

  // ---- les cartes ----
  const gc = (() => {
    const w = 1.4
    const h = 1.96
    const r = 0.091
    const ep = 0.008
    const sh = new T.Shape()
    sh.moveTo(-w / 2 + r, -h / 2)
    sh.lineTo(w / 2 - r, -h / 2)
    sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
    sh.lineTo(w / 2, h / 2 - r)
    sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
    sh.lineTo(-w / 2 + r, h / 2)
    sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
    sh.lineTo(-w / 2, -h / 2 + r)
    sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
    const corps = new T.ExtrudeGeometry(sh, { depth: ep, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 6 })
    corps.translate(0, 0, -ep / 2)
    const face = new T.ShapeGeometry(sh, 6)
    const uv = face.attributes.uv
    const p = face.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h)
    return { corps, face, zf: ep / 2 + 0.0018 }
  })()
  const mTr = new T.MeshStandardMaterial({ color: '#EEEBE3', roughness: 0.65 })
  let mDos: T.Material | null = null
  const mats = new Map<number, T.MeshPhysicalMaterial>()
  const cvC = new Map<number, HTMLCanvasElement>()
  const matCarte = (n: number) => {
    const m = mats.get(n)
    if (m) return m
    const c = carte(n)
    const eclat = estEclat(c)
    const p: T.MeshPhysicalMaterialParameters = { map: tex(cvC.get(n)!), roughness: 0.42, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.22 }
    if ('RELMK'.includes(c.r) || eclat) {
      p.iridescence = eclat ? 1 : ({ R: 0.7, E: 0.7, L: 0.45, K: 0.45, M: 0.8 } as Record<string, number>)[c.r]
      p.iridescenceIOR = 1.7
      p.iridescenceThicknessRange = [150, 650]
      p.iridescenceMap = texL(memo('iri' + c.r + eclat, () => canvasMasque(c.r, 'iri', eclat)))
    }
    if (c.r === 'L' || c.r === 'K' || eclat) {
      p.metalness = 1
      p.metalnessMap = texL(memo('met' + c.r, () => canvasMasque(c.r, 'metal', eclat)))
      p.roughness = 0.28
    }
    if (c.r === 'M') {
      p.sheen = 1
      p.sheenColor = new T.Color('#ffb3ee')
      p.sheenRoughness = 0.35
    }
    const nm = new T.MeshPhysicalMaterial(p)
    mats.set(n, nm)
    return nm
  }
  const meshCarte = (n: number) => {
    const g = new T.Group()
    const f = new T.Mesh(gc.face, matCarte(n))
    const d = new T.Mesh(gc.face, mDos!)
    f.position.z = gc.zf
    d.position.z = -gc.zf
    d.rotation.y = Math.PI
    g.add(new T.Mesh(gc.corps, mTr), f, d)
    return g
  }
  const pile = new T.Group()
  pile.visible = false
  pile.position.set(0, -0.2, 0)
  vol.add(pile)
  let meshes: T.Group[] = []
  let actif = true
  const pileOk = Promise.all([memo('dos', canvasDos), ...cartes.map((n) => memo('c' + n, () => canvasCarte(n)))]).then(([dos, ...cs]) => {
    if (!actif) return
    mDos = new T.MeshPhysicalMaterial({ map: tex(dos), roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.15 })
    cartes.forEach((n, i) => cvC.set(n, cs[i]))
    meshes = cartes.map((n, i) => {
      const m = meshCarte(n)
      const r = R(n * 7 + i)
      m.position.set((r() - 0.5) * 0.025, (r() - 0.5) * 0.025, 0.028 - i * 0.014)
      m.rotation.z = (r() - 0.5) * 0.05
      if (i === 4 && cache_) m.rotation.y = Math.PI
      m.userData.p0 = m.position.clone()
      pile.add(m)
      return m
    })
  })
  // effets de la révélation
  const halo = new T.Sprite(new T.SpriteMaterial({ map: tR, color: colB, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }))
  halo.scale.setScalar(4.2)
  halo.position.z = -0.3
  pile.add(halo)
  const rim = new T.PointLight(colB, 0, 7, 2)
  rim.position.set(0, 0, -0.7)
  pile.add(rim)
  const rays = new T.Group()
  const mRay = new T.MeshBasicMaterial({ map: texL(memo('rai', canvasRai)), color: best === 'M' ? '#ffffff' : colB, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })
  {
    const g = new T.PlaneGeometry(0.14, 4.8)
    g.translate(0, 2.4, 0)
    for (let j = 0; j < 16; j++) {
      const r = new T.Mesh(g, mRay)
      r.rotation.z = (j / 16) * Math.PI * 2
      rays.add(r)
    }
  }
  rays.position.z = -0.25
  pile.add(rays)

  // ---- arrivée depuis la barre ----
  const d0 = o.depart ?? { x: vw / 2 - 18, y: vh - 80, w: 36, h: 54 }
  const dir = new T.Vector3(((d0.x + d0.w / 2) / vw) * 2 - 1, -(((d0.y + d0.h / 2) / vh) * 2 - 1), 0.5).unproject(cam).sub(cam.position).normalize()
  const dep = cam.position
    .clone()
    .addScaledVector(dir, Math.min(160, (PH * vh) / (2 * Math.tan(T.MathUtils.degToRad(17.5)) * Math.max(14, d0.h))))
    .sub(pivot.position)
  const zero = new T.Vector3()
  vol.position.copy(dep)
  vol.rotation.set(0.5, -Math.PI * 1.6, -0.3)
  let t = 0
  let phase = 'arrivee'
  let mx = 0
  let my = 0
  let p = 0
  let pVu = 0
  let drag = false
  let x0 = 0
  let auto = false
  let i = 0
  let sh = 0
  let crac = 0
  let mPile: Mobile | null = null
  let fan: T.Group | null = null
  let mFan: Mobile | null = null
  let survol = -1
  let dernierGeste = 0
  const taches: { t0: number; dur: number; f: (k: number) => void; fin?: () => void }[] = []
  const chutes: { o: T.Object3D; v: T.Vector3; w: T.Vector3; g: number; vie: number; t: number }[] = []
  const mobiles: Mobile[] = [mPiv]
  const camZ = new Rs(6.5, 40, 11)
  const tache = (dur: number, f: (k: number) => void, fin?: () => void) => taches.push({ t0: t, dur, f, fin })
  const chute = (ob: T.Object3D, v: number[], w: number[], g: number, vie: number) => chutes.push({ o: ob, v: new T.Vector3(...v), w: new T.Vector3(...w), g, vie, t: 0 })
  const aideEl = racine.querySelector('.deb-aide') as HTMLElement
  const rangee = racine.querySelector('.deb-rangee') as HTMLElement
  const aide = (txt: string | false, haut = false) => {
    if (!txt) return aideEl.classList.remove('on')
    aideEl.textContent = txt
    aideEl.style.top = (haut ? vh * 0.085 : vh * 0.845) + 'px'
    aideEl.classList.add('on')
  }
  const proj = (v: T.Vector3) => {
    const q = v.clone().project(cam)
    return { x: ((q.x + 1) / 2) * vw, y: ((1 - q.y) / 2) * vh }
  }
  const flash = () => {
    const f = racine.querySelector('.deb-flash') as HTMLElement
    f.classList.remove('go')
    void f.offsetWidth
    f.classList.add('go')
  }
  tache(
    1.05,
    (k) => {
      const e = easeOut(k)
      const b = back(k)
      vol.position.lerpVectors(dep, zero, e)
      vol.rotation.set(0.5 * (1 - b), -Math.PI * 1.6 * (1 - b), -0.3 * (1 - b))
      coneO.value = k
    },
    () => {
      if (phase !== 'arrivee') return
      phase = 'pack'
      aide('Glisse le long de la ligne pointillée pour ouvrir (ou clique dessus)')
    }
  )

  // ---- ouverture ----
  const dechireAuto = () => {
    if (auto || phase !== 'pack') return
    auto = true
    const p0 = p
    tache(0.5, (k) => (p = Math.max(p, p0 + (1 - p0) * k * k * (3 - 2 * k))), ouvrir)
  }
  async function ouvrir() {
    if (phase !== 'pack') return
    phase = 'sortie'
    aide(false)
    S.dechire()
    plier(1)
    scene.attach(lang)
    chute(lang, [1.3, 3.1, 1.5], [-3.4, 1.4, -4.6], -9, 2.4)
    lueur.visible = false
    flash()
    sh = 0.03
    const col = new T.Mesh(new T.PlaneGeometry(1.5, 4), new T.MeshBasicMaterial({ map: texL(memo('rai', canvasRai)), color: colB, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))
    col.geometry.translate(0, 2, 0)
    col.position.set(0, YT, 0.02)
    sachet.add(col)
    tache(
      1.2,
      (k) => {
        col.scale.y = 0.25 + k
        ;(col.material as T.MeshBasicMaterial).opacity = 1 - k
        lumIn.intensity = 6 * (1 - k)
      },
      () => sachet.remove(col)
    )
    tache(0.3, (k) => {
      const a = gCorps.attributes.position
      for (let j = 0; j < a.count; j++) {
        const v = baseC[j * 3 + 1] / (PH / 2)
        if (v > 0.5) a.setZ(j, baseC[j * 3 + 2] + k * 0.075 * ((v - 0.5) / (YT / (PH / 2) - 0.5)) ** 2)
      }
      a.needsUpdate = true
      gCorps.computeVertexNormals()
    })
    await pileOk
    if (!actif || phase === 'fin') return
    pile.visible = true
    tache(0.6, (k) => (pile.position.y = -0.2 + 1.5 * easeOut(k)))
    tache(
      0.18,
      () => {},
      () => {
        if (phase === 'fin') return
        scene.attach(sachet)
        chute(sachet, [0, -0.5, -0.35], [0.8, 0.1, 0.2], -8, 1.8)
        S.chute()
      }
    )
    tache(
      0.62,
      () => {},
      () => {
        if (phase === 'fin') return
        scene.attach(pile)
        mPile = new Mobile(pile, 55, 11)
        mobiles.push(mPile)
        mPile.vise([0, 0.05, 1.55], [0, 0, 0])
        phase = 'cartes'
        aide('Clique pour voir la carte suivante')
        if (i === 4) preparer()
      }
    )
  }
  const mini = (n: number) => {
    const c = carte(n)
    const div = document.createElement('div')
    div.style.cssText = 'width:68px;height:95px;border-radius:6px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,.4)'
    div.innerHTML = `<svg viewBox="0 0 200 ${pleineIllustration(c) ? 280 : 135}" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block">${dessin(n)}</svg>`
    div.className = 'ce-carte-mini'
    rangee.append(div)
  }
  function preparer() {
    if (!cache_) return aide('Clique pour continuer')
    aide('La plus rare arrive… clique pour la retourner')
    tache(0.6, (k) => {
      ;(halo.material as T.SpriteMaterial).opacity = k * 0.75
      rim.intensity = k * 10
    })
  }
  function suivant() {
    if (phase === 'cartes') {
      if (i < 4) {
        const c = meshes[i]
        scene.attach(c)
        chute(c, [-4.3 - Math.random(), 0.9 + Math.random() * 0.6, 1.3], [(Math.random() - 0.5) * 1.2, -6, 2.8], -5, 1.5)
        S.carte()
        mini(cartes[i])
        i++
        mPile!.s[2].t += 0.014
        if (i === 4) preparer()
      } else if (cache_) reveler()
      else finir()
    } else if (phase === 'vue') finir()
  }
  function reveler() {
    phase = 'charge'
    aide(false)
    S.charge()
    const c = meshes[4]
    const c0 = c.userData.p0 as T.Vector3
    camZ.t = 6.05
    tache(
      1,
      (k) => {
        c.position.set(c0.x + (Math.random() - 0.5) * 0.035 * k, c0.y + (Math.random() - 0.5) * 0.035 * k, c0.z)
        c.rotation.z = (Math.random() - 0.5) * 0.05 * k
        halo.scale.setScalar(4.2 + k * 2.4)
        rim.intensity = 10 + k * 28
        const cp = pile.position
        for (let j = 0; j < 3; j++) {
          const a = Math.random() * 6.283
          const r = 2.3 + Math.random()
          const P = [cp.x + Math.cos(a) * r, cp.y + Math.sin(a) * r, cp.z - 0.2]
          aspi.emet(P, [(cp.x - P[0]) / 0.5, (cp.y - P[1]) / 0.5, 0], unecoul(), 0.5)
        }
      },
      () => {
        if (phase !== 'charge') return
        c.position.copy(c0)
        c.rotation.z = 0
        retourner(c)
      }
    )
  }
  function retourner(c: T.Group) {
    phase = 'flip'
    const r0 = Math.PI
    const r1 = best === 'M' || best === 'K' ? 4 * Math.PI : 2 * Math.PI
    const z0 = c.position.z
    let ok = false
    tache(
      0.9,
      (k) => {
        c.rotation.y = r0 + (r1 - r0) * back(k)
        c.position.z = z0 + Math.sin(Math.min(1, k * 1.35) * Math.PI) * 0.5
        c.rotation.x = Math.sin(k * Math.PI) * 0.2
        if (!ok && k > 0.16 && phase === 'flip') {
          ok = true
          explosion(c)
        }
      },
      () => {
        c.rotation.set(0, r1, 0)
        c.position.z = z0
        tache(
          0.6,
          () => {},
          () => {
            if (phase === 'flip') {
              phase = 'vue'
              aide('Clique pour continuer')
            }
          }
        )
      }
    )
  }
  function explosion(c: T.Group) {
    flash()
    S.rare(best)
    sh = 'LMK'.includes(best) ? 0.075 : 0.035
    camZ.t = 6.25
    const cp = pile.position
    const ring = new T.Mesh(new T.RingGeometry(0.95, 1, 72), new T.MeshBasicMaterial({ color: colB, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }))
    ring.position.copy(cp)
    ring.position.z -= 0.1
    scene.add(ring)
    tache(
      0.95,
      (k) => {
        ring.scale.setScalar(0.3 + 5.6 * easeOut(k))
        ;(ring.material as T.MeshBasicMaterial).opacity = 1 - k
      },
      () => {
        scene.remove(ring)
        ring.geometry.dispose()
        ;(ring.material as T.Material).dispose()
      }
    )
    const nb = ({ R: 130, E: 190, L: 300, M: 360, K: 340 } as Record<string, number>)[best] ?? 100
    for (let j = 0; j < nb; j++) {
      const a = Math.random() * 6.283
      const v = 2 + Math.random() * 4.4
      gerbe.emet([cp.x, cp.y, cp.z], [Math.cos(a) * v, Math.sin(a) * v + 1, (Math.random() - 0.3) * 2.2], unecoul(), 0.9 + Math.random() * 0.9)
    }
    tache(0.7, (k) => {
      halo.scale.setScalar(6.6 - 2 * k)
      rim.intensity = 38 - 24 * k
    })
    if ('LMK'.includes(best)) tache(0.45, (k) => (mRay.opacity = 0.34 * k))
    if (best === 'K') racine.classList.add('dore')
    const haut = proj(pile.localToWorld(new T.Vector3(0, 1, c.position.z)))
    const coin = proj(pile.localToWorld(new T.Vector3(0.6, 0.96, c.position.z)))
    const ti = document.createElement('div')
    ti.className = 'deb-titre'
    ti.textContent = RARETES[best].nom + (estEclat(carte(cartes[4])) ? ' · Éclat' : '')
    ti.style.top = Math.max(8, haut.y - 66) + 'px'
    racine.append(ti)
    requestAnimationFrame(() => ti.classList.add('on'))
    const derniere = o.cartes[4]
    const bd = document.createElement('span')
    bd.className = 'deb-badge'
    bd.textContent = derniere.nouvelle ? 'Nouvelle !' : `+${derniere.eclats} éclats`
    bd.style.left = coin.x + 'px'
    bd.style.top = coin.y + 'px'
    racine.append(bd)
    requestAnimationFrame(() => bd.classList.add('on'))
  }
  function finir() {
    if (phase === 'fin') return
    phase = 'fin'
    aide(false)
    rangee.innerHTML = ''
    racine.querySelectorAll('.deb-titre,.deb-badge').forEach((e) => e.remove())
    ;[sachet, lang, pile].forEach((x) => x.parent && x.parent.remove(x))
    coneO.value = 1
    const go = () => {
      const ka = Math.min(1, vw / vh)
      fan = new T.Group()
      fan.position.set(0, 0.12, 0)
      fan.scale.setScalar(0.62 + 0.38 * ka)
      scene.add(fan)
      mFan = new Mobile(fan, 30, 8)
      mobiles.push(mFan)
      cartes.forEach((n, j) => {
        const m = meshCarte(n)
        const a = (j - 2) * 0.15 * ka
        m.position.set(0, -0.3, 1.2)
        fan!.add(m)
        const mo = new Mobile(m, 70, 12)
        mobiles.push(mo)
        m.userData = { a, j, mo }
        tache(0.001 + j * 0.09, () => {}, () => mo.vise([Math.sin(a) * 4.2, -4.2 + Math.cos(a) * 4.2, 0.9 + j * 0.004], [0, 0, -a]))
      })
      camZ.t = 7
      const nouvelles = o.cartes.filter((c) => c.nouvelle).length
      const eclats = o.cartes.reduce((s, c) => s + c.eclats, 0)
      const rc = document.createElement('div')
      rc.className = 'deb-recap'
      rc.innerHTML = `<p>${nouvelles ? `${nouvelles} nouvelle${nouvelles > 1 ? 's' : ''} carte${nouvelles > 1 ? 's' : ''}` : 'Que des doubles'}${eclats ? ` · +${eclats} éclats d’étoile` : ''} · ${o.differentes} / ${o.total}</p><div class="deb-bt"><button type="button" class="plein" data-a="fin">Continuer</button>${o.reste > 0 ? `<button type="button" data-a="suivant">Ouvrir le suivant (${o.reste})</button>` : ''}</div>`
      racine.append(rc)
      rc.addEventListener('click', (e) => {
        const a = (e.target as HTMLElement).dataset?.a
        if (a === 'fin') o.onFermer()
        if (a === 'suivant') o.onSuivant()
      })
      ;(rc.querySelector('[data-a=fin]') as HTMLElement).focus()
    }
    if (meshes.length) go()
    else pileOk.then(() => actif && go())
  }
  const ray = new T.Raycaster()
  const souris = new T.Vector2()
  function survoler(e: PointerEvent) {
    if (!fan) return
    souris.set((e.clientX / vw) * 2 - 1, -((e.clientY / vh) * 2 - 1))
    ray.setFromCamera(souris, cam)
    const h = ray.intersectObjects(fan.children, true)[0]
    let j = -1
    if (h) {
      let ob: T.Object3D = h.object
      while (ob.parent && ob.parent !== fan) ob = ob.parent
      j = ob.userData.j
    }
    if (j !== survol) {
      survol = j
      fan.children.forEach((m) => {
        const { a, j: k, mo } = m.userData as { a: number; j: number; mo: Mobile }
        const up = k === survol
        mo.vise([Math.sin(a) * (up ? 4.45 : 4.2), -4.2 + Math.cos(a) * (up ? 4.45 : 4.2), up ? 1.25 : 0.9 + k * 0.004], [0, 0, up ? -a * 0.4 : -a])
      })
      if (j >= 0) S.crac()
    }
  }
  // ---- entrées ----
  const ligne = () => {
    const a = proj(sachet.localToWorld(new T.Vector3(-PW / 2, YT, 0)))
    const b = proj(sachet.localToWorld(new T.Vector3(PW / 2, YT, 0)))
    return { x0: a.x, x1: b.x, y: (a.y + b.y) / 2 }
  }
  const surMouvement = (e: PointerEvent) => {
    mx = (e.clientX / vw) * 2 - 1
    my = -((e.clientY / vh) * 2 - 1)
    dernierGeste = t
    if (drag && phase === 'pack') {
      const L = ligne()
      p = Math.max(p, Math.min(1, (e.clientX - L.x0) / (L.x1 - L.x0)))
      if (p > 0.96) ouvrir()
    }
    if (phase === 'fin') survoler(e)
  }
  const surAppui = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    x0 = e.clientX
    dernierGeste = t
    if (phase === 'pack') {
      const L = ligne()
      if (Math.abs(e.clientY - L.y) < 60 && e.clientX > L.x0 - 50 && e.clientX < L.x1 + 50) {
        drag = true
        S.crac()
      }
    }
  }
  const surRelache = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    dernierGeste = t
    if (phase === 'pack') {
      if (!drag || Math.abs(e.clientX - x0) < 6) dechireAuto()
      drag = false
      return
    }
    if (phase === 'cartes' || phase === 'vue') suivant()
  }
  const clav = (e: KeyboardEvent) => {
    dernierGeste = t
    if (e.key === 'Escape') o.onFermer()
    else if (e.key === ' ' || e.key === 'Enter') {
      if ((e.target as HTMLElement).tagName === 'BUTTON') return
      e.preventDefault()
      if (phase === 'pack') dechireAuto()
      else suivant()
    }
  }
  const redim = () => {
    vw = innerWidth
    vh = innerHeight
    renderer.setSize(vw, vh, false)
    cam.aspect = vw / vh
    cam.updateProjectionMatrix()
  }
  racine.addEventListener('pointermove', surMouvement)
  racine.addEventListener('pointerdown', surAppui)
  racine.addEventListener('pointerup', surRelache)
  document.addEventListener('keydown', clav)
  addEventListener('resize', redim)
  racine.querySelector('.ferme')!.addEventListener('click', () => o.onFermer())
  racine.querySelector('.tout')!.addEventListener('click', () => finir())

  // ---- boucle ----
  const clock = new T.Clock()
  let image = 0
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 1 / 30)
    t += dt
    // au repos sur le récapitulatif, sans geste depuis 2 s : on ne redessine plus qu'une image sur quatre
    const repos = phase === 'fin' && t - dernierGeste > 2 && mobiles.every((m) => m.calme()) && !gerbe.vivantes
    if (repos && ++image % 4) return
    for (let j = taches.length - 1; j >= 0; j--) {
      const a = taches[j]
      if (!a) continue
      const k = Math.min(1, (t - a.t0) / a.dur)
      a.f(k)
      if (k >= 1) {
        taches.splice(j, 1)
        a.fin?.()
      }
    }
    if (phase === 'arrivee' || phase === 'pack') {
      mPiv.vise(null, [-my * 0.22, mx * 0.32, 0])
      if (phase === 'pack') {
        vol.position.y = 0.04 * Math.sin(t * 1.6)
        vol.rotation.z = 0.012 * Math.sin(t * 1.1)
      }
    }
    if (mPile && phase !== 'fin') mPile.vise(null, [-my * 0.16, mx * 0.24, 0])
    if (mFan) mFan.vise(null, [-my * 0.1, mx * 0.18, 0])
    for (let h = 0; h < 2; h++) mobiles.forEach((m) => m.pas(dt / 2))
    for (let j = chutes.length - 1; j >= 0; j--) {
      const c = chutes[j]
      c.t += dt
      c.v.y += c.g * dt
      c.o.position.addScaledVector(c.v, dt)
      c.o.rotation.x += c.w.x * dt
      c.o.rotation.y += c.w.y * dt
      c.o.rotation.z += c.w.z * dt
      if (c.t > c.vie) {
        c.o.parent?.remove(c.o)
        chutes.splice(j, 1)
      }
    }
    // déchirure : la bande se décolle, la lumière fuit, ça crépite
    if (phase === 'pack' && p > pVu) {
      plier(p)
      ;(lueur.material as T.MeshBasicMaterial).opacity = Math.min(1, p * 3)
      lueur.scale.x = Math.max(0.001, p)
      lueur.position.x = -PW / 2 + (p * PW) / 2
      lumIn.intensity = 1 + p * 5
      lumIn.position.x = -PW / 2 + p * PW
      const f = sachet.localToWorld(new T.Vector3(-PW / 2 + p * PW, YT, 0.03))
      for (let j = 0; j < 3; j++) petits.emet([f.x, f.y, f.z], [(Math.random() - 0.3) * 0.8, 0.5 + Math.random() * 1.2, 0.3 + Math.random() * 0.8], unecoul(), 0.5 + Math.random() * 0.5)
      if (p - crac > 0.08) {
        crac = p
        S.crac()
      }
      pVu = p
    }
    if (phase === 'pack' && p > 0) (lueur.material as T.MeshBasicMaterial).opacity = Math.min(1, p * 3) * (0.75 + 0.25 * Math.sin(t * 22))
    // carte rare qui attend : halo qui respire, étincelles autour
    if (phase === 'cartes' && i === 4 && cache_) {
      halo.scale.setScalar(4.2 + 0.35 * Math.sin(t * 3))
      if (Math.random() < 0.5) {
        const a = Math.random() * 6.283
        const cp = pile.position
        petits.emet([cp.x + Math.cos(a) * 0.8, cp.y + Math.sin(a) * 1.1, cp.z - 0.05], [Math.cos(a) * 0.3, Math.sin(a) * 0.3 + 0.2, 0.2], unecoul(), 1)
      }
    }
    if (best === 'M' && phase !== 'fin') {
      const hh = (t * 0.15) % 1
      rim.color.setHSL(hh, 0.85, 0.6)
      ;(halo.material as T.SpriteMaterial).color.setHSL(hh, 0.9, 0.65)
    }
    rays.rotation.z += dt * 0.25
    // poussière dans le cône de lumière
    for (let j = 0; j < NP; j++) {
      const k = j * 3
      pP[k + 1] += dt * (0.08 + 0.05 * Math.sin(phP[j]))
      pP[k] += Math.sin(t * 0.6 + phP[j]) * 0.0008
      if (pP[k + 1] > 3) pP[k + 1] = -3
      const rad = 0.35 + (7.1 - pP[k + 1]) * 0.261
      const v = Math.max(0, 1 - Math.hypot(pP[k], pP[k + 2] + 1.6) / rad) * (0.6 + 0.4 * Math.sin(t * 2 + phP[j] * 3)) * coneO.value
      cP[k] = v
      cP[k + 1] = v * 0.86
      cP[k + 2] = v * 0.62
    }
    gP.attributes.position.needsUpdate = true
    gP.attributes.color.needsUpdate = true
    gerbe.pas(dt)
    aspi.pas(dt)
    petits.pas(dt)
    // caméra tenue à la main, qui suit un peu la souris et tremble aux grands moments
    camZ.pas(dt)
    sh *= Math.exp(-5 * dt)
    cam.position.set(Math.sin(t * 0.5) * 0.03 + mx * 0.16 + sh * (Math.random() - 0.5), Math.sin(t * 0.37) * 0.02 + my * 0.1 + sh * (Math.random() - 0.5), camZ.x)
    cam.lookAt(0, 0, 0.4)
    renderer.render(scene, cam)
  })

  // ---- libération complète ----
  return () => {
    actif = false
    renderer.setAnimationLoop(null)
    racine.removeEventListener('pointermove', surMouvement)
    racine.removeEventListener('pointerdown', surAppui)
    racine.removeEventListener('pointerup', surRelache)
    document.removeEventListener('keydown', clav)
    removeEventListener('resize', redim)
    const geos = new Set<T.BufferGeometry>()
    const matsL = new Set<T.Material>()
    scene.traverse((x) => {
      const m = x as T.Mesh
      if (m.geometry) geos.add(m.geometry)
      if (m.material) [m.material].flat().forEach((mm) => matsL.add(mm as T.Material))
    })
    ;[gc.corps, gc.face, gCorps, gLang, gLang2, gP].forEach((g) => geos.add(g))
    ;[mF, mD, mTr, mRay, ...mats.values()].forEach((m) => matsL.add(m))
    if (mDos) matsL.add(mDos)
    geos.forEach((g) => g.dispose())
    matsL.forEach((m) => m.dispose())
    jet.forEach((x) => x.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
    racine.innerHTML = ''
  }
}
