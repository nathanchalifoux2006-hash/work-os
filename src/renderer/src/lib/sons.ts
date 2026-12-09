// Sons de l'interface, générés avec la Web Audio API (aucun fichier nécessaire).
// Style : clics feutrés, très courts, volume bas. Pour les remplacer, mets un fichier
// du même nom dans sons/ui/ (tick.mp3, pop.mp3, whoosh.mp3, …) : il sera utilisé à la place.

let ctx: AudioContext | null = null
let volume = 0.35
let muet = false
const fichiers = new Map<string, AudioBuffer | null>()

export function reglerSons(v: number, m: boolean) {
  volume = v
  muet = m
}

function ac() {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

/** Volume effectif des sons de l'interface (0 si coupés). */
export function niveauSons() {
  return muet ? 0 : volume
}

export function contexteAudio() {
  return ac()
}

let persos: string[] | null = null
// Sons d'interface fournis avec WorkOS (pack Kenney, CC0) : utilisés si le style « verre » est choisi
let pack: string[] = []
let stylePack = true
export function definirPack(liste: string[], actif: boolean) {
  pack = liste
  stylePack = actif
  fichiers.clear()
}

export function definirSonsPersos(liste: string[]) {
  persos = liste
}

async function fichier(nom: string): Promise<AudioBuffer | null> {
  if (fichiers.has(nom)) return fichiers.get(nom)!
  fichiers.set(nom, null)
  const f = persos?.find((x) => x.replace(/\.[^.]+$/, '').toLowerCase() === nom.toLowerCase())
  const p = !f && stylePack ? pack.find((x) => x.replace(/\.[^.]+$/, '').toLowerCase() === nom.toLowerCase()) : undefined
  if (!f && !p) return null
  {
    try {
      const r = await fetch(f ? `workos-son://ui/${encodeURIComponent(f)}` : `workos-son://pack/${encodeURIComponent(p!)}`)
      if (!r.ok) return null
      const b = await ac().decodeAudioData(await r.arrayBuffer())
      fichiers.set(nom, b)
      return b
    } catch {
      /* pas de fichier perso */
    }
  }
  return null
}

function bip(freq: number, duree: number, vol: number, type: OscillatorType = 'sine', glisse = 1.4, delai = 0) {
  const a = ac()
  const t = a.currentTime + delai
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(freq * glisse, t + duree)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * volume), t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  o.connect(g)
  g.connect(a.destination)
  o.start(t)
  o.stop(t + duree + 0.03)
}

function souffle(duree: number, vol: number, de = 400, a = 2400) {
  const c = ac()
  const t = c.currentTime
  const n = c.createBufferSource()
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * duree), c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  n.buffer = buf
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.Q.value = 1.2
  f.frequency.setValueAtTime(de, t)
  f.frequency.exponentialRampToValueAtTime(a, t + duree * 0.6)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol * volume, t + duree * 0.35)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  n.connect(f)
  f.connect(g)
  g.connect(c.destination)
  n.start(t)
}

const SONS: Record<string, () => void> = {
  tick: () => bip(900, 0.06, 0.05),
  pop: () => bip(520, 0.12, 0.12, 'sine', 1.6),
  whoosh: () => souffle(0.35, 0.09),
  onglet: () => bip(700, 0.12, 0.08),
  erreur: () => {
    bip(220, 0.14, 0.1, 'triangle', 0.8)
    bip(180, 0.18, 0.08, 'triangle', 0.8, 0.09)
  },
  coche: () => {
    bip(660, 0.09, 0.1)
    bip(990, 0.14, 0.1, 'sine', 1.2, 0.07)
  },
  succes: () => {
    bip(523, 0.18, 0.1, 'sine', 1.01)
    bip(659, 0.18, 0.1, 'sine', 1.01, 0.09)
    bip(784, 0.3, 0.1, 'sine', 1.01, 0.18)
  },
  niveau: () => {
    ;[523, 659, 784, 1047].forEach((f, i) => bip(f, 0.32, 0.1, 'triangle', 1.01, i * 0.1))
  },
  cloche: () => {
    bip(880, 1.2, 0.1, 'sine', 1.0)
    bip(1320, 0.9, 0.05, 'sine', 1.0, 0.01)
  },
  fermeture: () => {
    ;[784, 659, 523, 392].forEach((f, i) => bip(f, 0.8, 0.06, 'sine', 0.99, i * 0.16))
    souffle(1.4, 0.04, 1200, 200)
  },
  demarrage: () => {
    souffle(1.6, 0.05, 200, 1200)
    ;[392, 523, 659, 784].forEach((f, i) => bip(f, 0.9, 0.06, 'sine', 1.0, 0.25 + i * 0.14))
  }
}

export async function jouer(nom: keyof typeof SONS | string) {
  if (muet || volume <= 0) return
  try {
    const b = await fichier(nom)
    if (b) {
      const c = ac()
      const s = c.createBufferSource()
      const g = c.createGain()
      g.gain.value = volume
      s.buffer = b
      s.connect(g)
      g.connect(c.destination)
      s.start()
      return
    }
    SONS[nom]?.()
  } catch {
    /* audio indisponible */
  }
}
