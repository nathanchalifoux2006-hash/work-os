// Pilote le script PowerShell scripts/fenetres.ps1 (fenêtre active, liste des fenêtres, focus, médias).

import { spawn, ChildProcessWithoutNullStreams } from 'child_process'
import { join } from 'path'
import { dossierScripts } from './chemins'
import type { MorceauEnCours } from '../shared/types'

export interface InfoFenetre {
  hwnd: number
  pid: number
  exe: string
  chemin: string
  titre: string
  pleinEcran: boolean
  reduit: boolean
}

let proc: ChildProcessWithoutNullStreams | null = null
let tampon = ''
let compteur = 0
const attentes = new Map<string, { ok: (v: any) => void; minuteur: NodeJS.Timeout }>()
// Chien de garde : le script traite les demandes une par une. Si l'une reste bloquée (appli figée, « Ne répond
// pas », comme Discord), toutes les suivantes attendent : plus d'applis dans la barre, plus de musique.
// Une demande sans aucune réponse du script depuis 15 s (les plus longues prennent 10 s) : on le relance.
let attenteDepuis: number | null = null
let garde: NodeJS.Timeout | null = null
function surveillerHelper() {
  if (garde) return
  garde = setInterval(() => {
    if (!proc || attenteDepuis === null || Date.now() - attenteDepuis < 15_000) return
    console.error('[fenetres.ps1] bloqué depuis 15 s : relancé')
    attenteDepuis = null
    const p = proc
    proc = null
    tampon = ''
    for (const [, a] of attentes) (clearTimeout(a.minuteur), a.ok(null))
    attentes.clear()
    try {
      p.kill()
    } catch {
      /* déjà arrêté */
    }
  }, 3000)
  garde.unref()
}

function demarrer() {
  if (proc) return
  surveillerHelper()
  attenteDepuis = null
  const script = join(dossierScripts(), 'fenetres.ps1')
  const p = (proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script], { windowsHide: true }))
  p.stdout.setEncoding('utf8')
  p.stdout.on('data', (d: string) => {
    if (proc !== p) return // ancien script, relancé entre-temps
    attenteDepuis = null
    tampon += d
    let i: number
    while ((i = tampon.indexOf('\n')) >= 0) {
      const ligne = tampon.slice(0, i).trim()
      tampon = tampon.slice(i + 1)
      if (!ligne.startsWith('{')) continue
      try {
        const m = JSON.parse(ligne)
        const a = attentes.get(String(m.id))
        if (a) {
          clearTimeout(a.minuteur)
          attentes.delete(String(m.id))
          a.ok(m.r)
        }
      } catch {
        /* ligne incomplète ou bruit */
      }
    }
  })
  p.stderr.on('data', (d) => console.error('[fenetres.ps1]', String(d).trim()))
  p.on('exit', () => {
    if (proc !== p) return
    proc = null
    for (const [, a] of attentes) a.ok(null)
    attentes.clear()
  })
}

function demander<T>(cmd: string, delai = 4000): Promise<T | null> {
  demarrer()
  if (!proc) return Promise.resolve(null)
  const id = String(++compteur)
  return new Promise((ok) => {
    const minuteur = setTimeout(() => {
      attentes.delete(id)
      ok(null)
    }, delai)
    if (attenteDepuis === null) attenteDepuis = Date.now()
    attentes.set(id, { ok, minuteur })
    proc!.stdin.write(`${id} ${cmd}\n`)
  })
}

export const fenetreActive = () => demander<InfoFenetre>('fg', 2500)
export const listerFenetres = async () => (await demander<InfoFenetre[]>('list', 5000)) ?? []
export const focusFenetre = (hwnd: number) => demander<boolean>(`focus ${hwnd}`)
export const fermerFenetre = (hwnd: number) => demander<boolean>(`close ${hwnd}`)
export const reduireFenetre = (hwnd: number) => demander<boolean>(`min ${hwnd}`)
/** Place une fenêtre (pixels physiques de l'écran) : sert au « Côte à côte ». */
export const placerFenetre = (hwnd: number, r: { x: number; y: number; width: number; height: number }) => demander<boolean>(`placer ${hwnd} ${Math.round(r.x)} ${Math.round(r.y)} ${Math.round(r.width)} ${Math.round(r.height)}`)
export const toucheMedia = (a: 'play' | 'next' | 'prev') => demander<boolean>(`media ${a}`)
export const morceauEnCours = () => demander<MorceauEnCours>('nowplaying', 5000)
/** Adresse affichée dans la barre d'un navigateur (Chrome, Edge, Brave, Firefox) : temps par site hors de WorkOS. */
export const urlNavigateur = (hwnd: number) => demander<string | null>(`url ${hwnd}`, 4000)
export const etatBarre = () => demander<number>('barre-etat')
export const lireVolume = () => demander<{ volume: number; muet: boolean }>('volume')
export const definirVolume = (v: number) => demander<boolean>(`volume-definir ${Math.max(0, Math.min(1, v)).toFixed(3)}`)
export const definirMuet = (m: boolean) => demander<boolean>(`muet-definir ${m ? 1 : 0}`)
export const definirEtatBarre = (n: number) => demander<boolean>(`barre-definir ${n}`)
export const poserAppBar = (hwnd: number, hauteur: number) => demander<boolean>(`appbar-poser ${hwnd} ${hauteur}`)
export const retirerAppBar = (hwnd: number) => demander<boolean>(`appbar-retirer ${hwnd}`)
/** Version synchrone pour la sortie de l'app */
export function retirerAppBarSynchrone(hwnd: number) {
  const { execFileSync } = require('child_process') as typeof import('child_process')
  try {
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(dossierScripts(), 'fenetres.ps1')], { input: `1 appbar-retirer ${hwnd}
`, windowsHide: true, timeout: 8000 })
  } catch {
    /* ignore */
  }
}
/** Centre de contrôle : Wi-Fi / Bluetooth, luminosité (portables), thème clair ou sombre de Windows. */
export const radios = async () => {
  const r = await demander<unknown>('radios', 8000)
  return Array.isArray(r) ? (r as { type: string; actif: boolean; nom: string }[]) : []
}
export const definirRadio = (type: string, actif: boolean) => demander<boolean>(`radio-definir ${type.replace(/\s/g, '')} ${actif ? 1 : 0}`, 8000)
export const luminosite = () => demander<number | null>('luminosite', 6000)
export const definirLuminosite = (v: number) => demander<boolean>(`luminosite-definir ${Math.round(Math.max(0, Math.min(100, v)))}`, 6000)
export const themeSombreWindows = () => demander<boolean>('theme-sombre')
export const definirThemeSombreWindows = (s: boolean) => demander<boolean>(`theme-sombre-definir ${s ? 1 : 0}`)
/** Ligne de commande d'un processus (null si illisible : processus administrateur, déjà fermé). */
export const ligneDeCommande = async (pid: number) => {
  const r = await demander<unknown>(`cmdline ${Math.trunc(pid)}`, 6000)
  return typeof r === 'string' && r ? r : null
}
export const processus = () => demander<{ nom: string; desc: string; nb: number; cpu: number; ram: number }[]>('processus', 10000)
export const lireFondEcran = () => demander<string>('fond-lire')
export const definirFondEcran = (chemin: string) => demander<boolean>('fond-definir ' + chemin)
export const cacherBarre = () => demander<boolean>('barre-cacher')
export const montrerBarre = () => demander<boolean>('barre-montrer')

/** Fond d'écran remis de façon synchrone à la sortie de l'app. */
export function definirFondSynchrone(chemin: string) {
  const { execFileSync } = require('child_process') as typeof import('child_process')
  try {
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(dossierScripts(), 'fenetres.ps1')], {
      input: '1 fond-definir ' + chemin + '\n',
      windowsHide: true,
      timeout: 8000
    })
  } catch {
    /* ignore */
  }
}

/** Version synchrone pour la sortie de l'app (le script permanent est peut-être déjà arrêté). */
/** Mode nuit : multiplicateurs rouge, vert, bleu de l'écran (1 1 1 = normal). */
export const definirGamma = (r: number, g: number, b: number) => demander<number>(`gamma ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`)

/** Couleurs normales, même si WorkOS se ferme (sortie, plantage) : sinon l'écran resterait orangé. */
export function gammaNormalSynchrone() {
  const { execFileSync } = require('child_process') as typeof import('child_process')
  try {
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(dossierScripts(), 'fenetres.ps1')], { input: '1 gamma 1 1 1\n', windowsHide: true, timeout: 8000 })
  } catch {
    /* au pire : changer la résolution ou redémarrer remet les couleurs */
  }
}

export function restaurerBarreSynchrone(etat: number) {
  const { execFileSync } = require('child_process') as typeof import('child_process')
  const script = join(dossierScripts(), 'fenetres.ps1')
  try {
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script], {
      input: `1 barre-definir ${etat}\n2 barre-montrer\n`,
      windowsHide: true,
      timeout: 8000
    })
  } catch {
    /* au pire : redémarrer l'Explorateur Windows remet la barre */
  }
}

export function arreterHelper() {
  try {
    proc?.stdin.write('0 quit\n')
    proc?.kill()
  } catch {
    /* déjà arrêté */
  }
  proc = null
}
