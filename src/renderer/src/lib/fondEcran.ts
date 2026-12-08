// Dessine le fond de WorkOS (taches de couleur floues du thème) en image, à la taille de l'écran,
// pour en faire le fond d'écran de Windows pendant que WorkOS tourne (voir src/main/fondEcran.ts).

import { api, ecouter } from './api'

function dessiner(): string {
  const w = Math.round(screen.width * (window.devicePixelRatio || 1))
  const h = Math.round(screen.height * (window.devicePixelRatio || 1))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  const css = getComputedStyle(document.documentElement)
  const v = (n: string, d: string) => css.getPropertyValue(n).trim() || d
  ctx.fillStyle = v('--fond', '#eef1f7')
  ctx.fillRect(0, 0, w, h)
  // mêmes taches que le fond de l'accueil (composants/Fond.tsx), en dégradés radiaux très doux
  const taches: [string, number, number, number, number][] = [
    [v('--bleu', '#a9c4ff'), -0.07, -0.17, 0.42, 0.8],
    [v('--rose', '#ffc7dd'), 1.02, 0.25, 0.4, 0.75],
    [v('--peche', '#ffd9b8'), 0.45, 1.05, 0.46, 0.75],
    [v('--menthe', '#bff0de'), 0.55, 0.35, 0.3, 0.6]
  ]
  for (const [couleur, x, y, r, a] of taches) {
    const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w)
    ctx.globalAlpha = a
    g.addColorStop(0, couleur)
    g.addColorStop(1, 'transparent')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
  ctx.globalAlpha = 1
  return c.toDataURL('image/png')
}

export function brancherFondEcran() {
  return ecouter('fond:generer', () => {
    try {
      api('fond:image', dessiner()).catch(() => {})
    } catch {
      /* ignore */
    }
  })
}
