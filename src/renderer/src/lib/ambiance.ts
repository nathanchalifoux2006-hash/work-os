// Mixeur de sons d'ambiance, entièrement généré avec la Web Audio API (aucun fichier, aucun droit d'auteur).
// Pour utiliser tes propres sons : mets un fichier en boucle dans sons/ambiance/ nommé comme l'id
// (pluie.mp3, cafe.mp3, foret.mp3, feu.mp3, vagues.mp3, lofi.mp3) : il remplace le son généré.

import { contexteAudio } from './sons'

export const PISTES = [
  { id: 'pluie', nom: 'Pluie', couleur: '#2F6BFF' },
  { id: 'cafe', nom: 'Café', couleur: '#F2701F' },
  { id: 'foret', nom: 'Forêt', couleur: '#1F9D55' },
  { id: 'feu', nom: 'Feu de cheminée', couleur: '#E8364F' },
  { id: 'vagues', nom: 'Vagues', couleur: '#0E9AAE' },
  { id: 'lofi', nom: 'Lofi', couleur: '#8B5CF6' },
  { id: 'blanc', nom: 'Bruit blanc', couleur: '#5B6478' },
  { id: 'rose', nom: 'Bruit rose', couleur: '#E0408F' },
  { id: 'brun', nom: 'Bruit brun', couleur: '#A15C12' }
] as const

export type IdPiste = (typeof PISTES)[number]['id']

interface Piste {
  gain: GainNode
  arreter: () => void
}

let maitre: GainNode | null = null
const pistes = new Map<IdPiste, Piste>()
const volumes: Record<string, number> = JSON.parse(localStorage.getItem('ambiance:volumes') || '{}')
let fichiersPersos: string[] = []
const tampons = new Map<string, AudioBuffer>()

export function definirFichiersAmbiance(l: string[]) {
  fichiersPersos = l
}

function ac() {
  const c = contexteAudio()
  if (!maitre) {
    maitre = c.createGain()
    maitre.gain.value = 0.9
    maitre.connect(c.destination)
  }
  return c
}

function tamponBruit(type: 'blanc' | 'rose' | 'brun', secondes = 4): AudioBuffer {
  const cle = 'bruit-' + type
  if (tampons.has(cle)) return tampons.get(cle)!
  const c = ac()
  const n = c.sampleRate * secondes
  const b = c.createBuffer(2, n, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, dernier = 0
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1
      if (type === 'blanc') d[i] = w * 0.5
      else if (type === 'rose') {
        // filtre de Paul Kellet
        b0 = 0.99886 * b0 + w * 0.0555179
        b1 = 0.99332 * b1 + w * 0.0750759
        b2 = 0.969 * b2 + w * 0.153852
        b3 = 0.8665 * b3 + w * 0.3104856
        b4 = 0.55 * b4 + w * 0.5329522
        b5 = -0.7616 * b5 - w * 0.016898
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
        b6 = w * 0.115926
      } else {
        dernier = (dernier + 0.02 * w) / 1.02
        d[i] = dernier * 3.5
      }
    }
  }
  tampons.set(cle, b)
  return b
}

function sourceBoucle(b: AudioBuffer) {
  const s = ac().createBufferSource()
  s.buffer = b
  s.loop = true
  return s
}

function filtre(type: BiquadFilterType, f: number, q = 0.7) {
  const x = ac().createBiquadFilter()
  x.type = type
  x.frequency.value = f
  x.Q.value = q
  return x
}

function lfo(freq: number, profondeur: number, cible: AudioParam) {
  const c = ac()
  const o = c.createOscillator()
  const g = c.createGain()
  o.frequency.value = freq
  g.gain.value = profondeur
  o.connect(g)
  g.connect(cible)
  o.start()
  return o
}

/** Planificateur d'événements (gouttes, crépitements, oiseaux, notes) */
function planifier(intervalle: number, f: (t: number) => void) {
  const id = window.setInterval(() => f(ac().currentTime + 0.05), intervalle)
  return () => clearInterval(id)
}

function impulsion(sortie: AudioNode, t: number, duree: number, vol: number, f: number, q = 4, type: BiquadFilterType = 'bandpass') {
  const c = ac()
  const s = c.createBufferSource()
  s.buffer = tamponBruit('blanc', 1)
  const fl = filtre(type, f, q)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.003)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  s.connect(fl)
  fl.connect(g)
  g.connect(sortie)
  s.start(t, Math.random() * 0.5)
  s.stop(t + duree + 0.05)
}

function note(sortie: AudioNode, t: number, freq: number, duree: number, vol: number, type: OscillatorType = 'triangle') {
  const c = ac()
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.value = freq
  o.detune.value = (Math.random() - 0.5) * 12
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.04)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  o.connect(g)
  g.connect(sortie)
  o.start(t)
  o.stop(t + duree + 0.1)
}

const GENERATEURS: Record<IdPiste, (sortie: GainNode) => () => void> = {
  blanc: (s) => {
    const src = sourceBoucle(tamponBruit('blanc'))
    const g = ac().createGain()
    g.gain.value = 0.35
    src.connect(g).connect(s)
    src.start()
    return () => src.stop()
  },
  rose: (s) => {
    const src = sourceBoucle(tamponBruit('rose'))
    src.connect(s)
    src.start()
    return () => src.stop()
  },
  brun: (s) => {
    const src = sourceBoucle(tamponBruit('brun'))
    src.connect(s)
    src.start()
    return () => src.stop()
  },
  pluie: (s) => {
    const src = sourceBoucle(tamponBruit('rose'))
    const hp = filtre('highpass', 500)
    const lp = filtre('lowpass', 7000)
    const g = ac().createGain()
    g.gain.value = 0.9
    src.connect(hp).connect(lp).connect(g).connect(s)
    src.start()
    const stop = planifier(60, (t) => {
      for (let i = 0; i < 3; i++) if (Math.random() < 0.7) impulsion(s, t + Math.random() * 0.06, 0.02 + Math.random() * 0.03, 0.04 + Math.random() * 0.12, 1800 + Math.random() * 4500, 6)
    })
    return () => (src.stop(), stop())
  },
  vagues: (s) => {
    const src = sourceBoucle(tamponBruit('brun'))
    const lp = filtre('lowpass', 700)
    const g = ac().createGain()
    g.gain.value = 0.5
    const o1 = lfo(0.09, 0.45, g.gain)
    const o2 = lfo(0.09, 500, lp.frequency)
    const src2 = sourceBoucle(tamponBruit('rose'))
    const hp = filtre('bandpass', 2500, 0.5)
    const g2 = ac().createGain()
    g2.gain.value = 0.08
    const o3 = lfo(0.09, 0.08, g2.gain)
    src.connect(lp).connect(g).connect(s)
    src2.connect(hp).connect(g2).connect(s)
    src.start()
    src2.start()
    return () => [src, src2, o1, o2, o3].forEach((x) => x.stop())
  },
  foret: (s) => {
    const src = sourceBoucle(tamponBruit('rose'))
    const bp = filtre('bandpass', 700, 0.4)
    const g = ac().createGain()
    g.gain.value = 0.25
    const o = lfo(0.05, 0.15, g.gain)
    src.connect(bp).connect(g).connect(s)
    src.start()
    // oiseaux : petits glissandos aigus
    const stop = planifier(400, (t) => {
      if (Math.random() > 0.18) return
      const c = ac()
      const base = 2200 + Math.random() * 2500
      const n = 2 + Math.floor(Math.random() * 4)
      for (let i = 0; i < n; i++) {
        const t0 = t + i * (0.09 + Math.random() * 0.05)
        const osc = c.createOscillator()
        const gg = c.createGain()
        const pan = c.createStereoPanner()
        pan.pan.value = Math.random() * 1.6 - 0.8
        osc.frequency.setValueAtTime(base, t0)
        osc.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.5), t0 + 0.05)
        osc.frequency.exponentialRampToValueAtTime(base * 0.9, t0 + 0.08)
        gg.gain.setValueAtTime(0.0001, t0)
        gg.gain.exponentialRampToValueAtTime(0.05, t0 + 0.01)
        gg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09)
        osc.connect(gg).connect(pan).connect(s)
        osc.start(t0)
        osc.stop(t0 + 0.12)
      }
    })
    return () => (src.stop(), o.stop(), stop())
  },
  feu: (s) => {
    const src = sourceBoucle(tamponBruit('brun'))
    const lp = filtre('lowpass', 400)
    const g = ac().createGain()
    g.gain.value = 0.7
    const o = lfo(0.3, 0.2, g.gain)
    src.connect(lp).connect(g).connect(s)
    src.start()
    const stop = planifier(50, (t) => {
      if (Math.random() < 0.35) impulsion(s, t + Math.random() * 0.05, 0.004 + Math.random() * 0.02, 0.05 + Math.random() * 0.3, 1500 + Math.random() * 4000, 1, 'highpass')
    })
    return () => (src.stop(), o.stop(), stop())
  },
  cafe: (s) => {
    const arrets: (() => void)[] = []
    // murmure de voix : plusieurs bandes modulées lentement
    for (const f of [350, 600, 950, 1400]) {
      const src = sourceBoucle(tamponBruit('rose'))
      const bp = filtre('bandpass', f, 2.5)
      const g = ac().createGain()
      g.gain.value = 0.18
      const o = lfo(0.3 + Math.random() * 0.9, 0.12, g.gain)
      src.connect(bp).connect(g).connect(s)
      src.start(ac().currentTime + Math.random())
      arrets.push(() => (src.stop(), o.stop()))
    }
    // tasses et cuillères
    arrets.push(
      planifier(300, (t) => {
        if (Math.random() > 0.06) return
        const f = 2500 + Math.random() * 2500
        note(s, t, f, 0.4, 0.025, 'sine')
        note(s, t, f * 2.76, 0.25, 0.012, 'sine')
      })
    )
    return () => arrets.forEach((a) => a())
  },
  lofi: (s) => {
    const c = ac()
    const lp = filtre('lowpass', 1600)
    const g = c.createGain()
    g.gain.value = 0.9
    lp.connect(g).connect(s)
    const accords = [
      [349.2, 440, 523.3, 659.3], // Fa maj7
      [329.6, 392, 493.9, 587.3], // Mi m7
      [293.7, 349.2, 440, 523.3], // Ré m7
      [261.6, 329.6, 392, 493.9] // Do maj7
    ]
    const tempo = 72
    const temps = 60 / tempo
    let prochain = c.currentTime + 0.1
    let pas = 0
    const stop = planifier(100, () => {
      while (prochain < c.currentTime + 0.3) {
        const mesure = Math.floor(pas / 8) % accords.length
        const dansMesure = pas % 8
        if (dansMesure === 0) accords[mesure].forEach((f) => note(lp, prochain, f, temps * 3.8, 0.035, 'triangle'))
        if (dansMesure === 0 || dansMesure === 5) note(lp, prochain, 55, 0.35, 0.18, 'sine') // grosse caisse douce
        if (dansMesure % 2 === 1) impulsion(s, prochain, 0.03, 0.015, 8000, 1, 'highpass') // charleston
        if (dansMesure === 4) impulsion(lp, prochain, 0.12, 0.05, 1800, 0.8) // caisse claire feutrée
        if (Math.random() < 0.25) {
          const m = accords[mesure]
          note(lp, prochain + temps / 4, m[Math.floor(Math.random() * 4)] * 2, temps * 0.9, 0.018, 'sine')
        }
        prochain += temps / 2
        pas++
      }
    })
    // craquement de vinyle
    const stopV = planifier(70, (t) => Math.random() < 0.3 && impulsion(s, t, 0.003, 0.02 + Math.random() * 0.04, 3000, 0.5, 'highpass'))
    return () => (stop(), stopV())
  }
}

async function fichierPerso(id: string): Promise<AudioBuffer | null> {
  const f = fichiersPersos.find((x) => x.replace(/\.[^.]+$/, '').toLowerCase() === id)
  if (!f) return null
  if (tampons.has('f-' + id)) return tampons.get('f-' + id)!
  try {
    const r = await fetch('workos-son://ambiance/' + encodeURIComponent(f))
    const b = await ac().decodeAudioData(await r.arrayBuffer())
    tampons.set('f-' + id, b)
    return b
  } catch {
    return null
  }
}

async function demarrerPiste(id: IdPiste) {
  const c = ac()
  const gain = c.createGain()
  gain.gain.value = 0.0001
  gain.connect(maitre!)
  const perso = await fichierPerso(id)
  let arreter: () => void
  if (perso) {
    const src = sourceBoucle(perso)
    src.connect(gain)
    src.start()
    arreter = () => src.stop()
  } else arreter = GENERATEURS[id](gain)
  pistes.set(id, { gain, arreter })
  return pistes.get(id)!
}

/** Règle le volume d'une piste (0 à 1), avec un fondu doux. 0 l'arrête. */
export async function reglerVolume(id: IdPiste, v: number) {
  volumes[id] = v
  localStorage.setItem('ambiance:volumes', JSON.stringify(volumes))
  const c = ac()
  let p = pistes.get(id)
  if (v <= 0.001) {
    if (p) {
      const pp = p
      pistes.delete(id)
      pp.gain.gain.cancelScheduledValues(c.currentTime)
      pp.gain.gain.setTargetAtTime(0.0001, c.currentTime, 0.4)
      setTimeout(() => {
        pp.arreter()
        pp.gain.disconnect()
      }, 2000)
    }
    return
  }
  if (!p) p = await demarrerPiste(id)
  p.gain.gain.cancelScheduledValues(c.currentTime)
  p.gain.gain.setTargetAtTime(v * v * 0.9, c.currentTime, 0.5) // fondu en entrée
}

export function volume(id: IdPiste) {
  return volumes[id] ?? 0
}

export function volumes_() {
  return { ...volumes }
}

export async function toutCouper() {
  for (const id of [...pistes.keys()]) await reglerVolume(id, 0)
}

export async function appliquerPreregle(v: Record<string, number>) {
  for (const p of PISTES) await reglerVolume(p.id, v[p.id] ?? 0)
}

export function prereglages(): { nom: string; volumes: Record<string, number> }[] {
  const perso = JSON.parse(localStorage.getItem('ambiance:prereglages') || 'null')
  return (
    perso ?? [
      { nom: 'Pluie de nuit', volumes: { pluie: 0.7, feu: 0.3, brun: 0.2 } },
      { nom: 'Café créatif', volumes: { cafe: 0.6, lofi: 0.45 } },
      { nom: 'Bord de mer', volumes: { vagues: 0.7, foret: 0.25 } },
      { nom: 'Concentration', volumes: { brun: 0.6 } }
    ]
  )
}

export function enregistrerPreregle(nom: string) {
  const l = prereglages().filter((p) => p.nom !== nom)
  l.push({ nom, volumes: { ...volumes } })
  localStorage.setItem('ambiance:prereglages', JSON.stringify(l))
}

/** Reprend les volumes de la dernière fois (appelé au démarrage, après un premier geste). */
export async function restaurer() {
  for (const p of PISTES) if ((volumes[p.id] ?? 0) > 0) await reglerVolume(p.id, volumes[p.id])
}
