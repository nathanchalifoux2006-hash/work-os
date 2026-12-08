import { useEffect, useRef } from 'react'

/** Pluie de confettis (canvas) pendant ~2,5 s, puis appelle fin(). */
export function Confettis({ fin }: { fin: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const ctx = c.getContext('2d')!
    c.width = window.innerWidth
    c.height = window.innerHeight
    const couleurs = ['#2F6BFF', '#F2701F', '#E8364F', '#8B5CF6', '#10B981', '#E0408F', '#FFC83D']
    const p = Array.from({ length: 160 }, () => ({
      x: c.width / 2 + (Math.random() - 0.5) * 200,
      y: c.height * 0.45,
      vx: (Math.random() - 0.5) * 18,
      vy: -Math.random() * 18 - 6,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      t: 6 + Math.random() * 6,
      c: couleurs[Math.floor(Math.random() * couleurs.length)]
    }))
    let id = 0
    const debut = performance.now()
    const boucle = (t: number) => {
      ctx.clearRect(0, 0, c.width, c.height)
      for (const q of p) {
        q.vy += 0.45
        q.vx *= 0.99
        q.x += q.vx
        q.y += q.vy
        q.r += q.vr
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(q.r)
        ctx.globalAlpha = Math.max(0, 1 - (t - debut) / 2600)
        ctx.fillStyle = q.c
        ctx.fillRect(-q.t / 2, -q.t / 4, q.t, q.t / 2)
        ctx.restore()
      }
      if (t - debut < 2600) id = requestAnimationFrame(boucle)
      else fin()
    }
    id = requestAnimationFrame(boucle)
    return () => cancelAnimationFrame(id)
  }, [])
  return <canvas ref={ref} className="fixed inset-0 z-[110] pointer-events-none" aria-hidden />
}
