// Détection des logiciels installés.
// Sources : registre + menu Démarrer + Store (script PowerShell), chemins probables,
// bibliothèques Steam, fichier LauncherInstalled.dat d'Epic Games (Unreal, Fortnite/UEFN).

import { execFile } from 'child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'fs'
import { join, dirname } from 'path'
import { app, nativeImage } from 'electron'
import { dossierScripts, dossierLogos } from './chemins'
import { lireConfig } from './config'
import { kvLire } from './db'
import {
  correspondJoker,
  developperVariables,
  exeCorrespond,
  lireBibliothequesSteam,
  nomCorrespond,
  nomFichier,
  versionUnreal
} from './logique/correspondance'
import type { Categorie, LogicielCatalogue, LogicielDetecte, ResultatScan, ServiceMusique, VersionUnreal } from '../shared/types'

interface Inventaire {
  registre: { nom: string; dossier: string; icone: string }[]
  raccourcis: { nom: string; cible: string }[]
  store: { nom: string; id: string }[]
}

function inventaireWindows(): Promise<Inventaire> {
  return new Promise((ok) => {
    const script = join(dossierScripts(), 'scanner-logiciels.ps1')
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script],
      { windowsHide: true, maxBuffer: 64 * 1024 * 1024, timeout: 60_000, encoding: 'utf8' },
      (err, stdout) => {
        const vide = { registre: [], raccourcis: [], store: [] }
        if (err && !stdout) {
          console.error('[detection] scan PowerShell échoué :', err.message)
          return ok(vide)
        }
        try {
          const debut = stdout.indexOf('{')
          const j = JSON.parse(stdout.slice(debut))
          ok({ registre: j.registre ?? [], raccourcis: j.raccourcis ?? [], store: j.store ?? [] })
        } catch (e) {
          console.error('[detection] JSON illisible :', (e as Error).message)
          ok(vide)
        }
      }
    )
  })
}

/** Développe un chemin avec des * (un niveau de dossier par *). */
export function cheminsCorrespondants(motif: string): string[] {
  const env = process.env as Record<string, string | undefined>
  const p = developperVariables(motif, env)
  if (p.includes('%')) return []
  const parties = p.split('\\')
  let courants = [parties[0] + '\\']
  for (let i = 1; i < parties.length; i++) {
    const part = parties[i]
    const suivants: string[] = []
    for (const c of courants) {
      if (part.includes('*')) {
        try {
          for (const f of readdirSync(c)) if (correspondJoker(f, part)) suivants.push(join(c, f))
        } catch {
          /* dossier absent */
        }
      } else {
        const x = join(c, part)
        if (existsSync(x)) suivants.push(x)
      }
    }
    courants = suivants
    if (courants.length === 0) break
  }
  return courants.filter((c) => c.toLowerCase().endsWith('.exe'))
}

function chercherExeDans(dossier: string, l: LogicielCatalogue, profondeur = 3): string | null {
  if (!dossier || !existsSync(dossier) || profondeur < 0) return null
  let fichiers: string[] = []
  try {
    fichiers = readdirSync(dossier)
  } catch {
    return null
  }
  for (const f of fichiers) if (f.toLowerCase().endsWith('.exe') && l.exe.some((e) => correspondJoker(f, e))) return join(dossier, f)
  for (const f of fichiers) {
    const x = join(dossier, f)
    try {
      if (statSync(x).isDirectory() && !/^(redist|_commonredist|directx|vcredist|plugins|python|lib|resources)$/i.test(f)) {
        const r = chercherExeDans(x, l, profondeur - 1)
        if (r) return r
      }
    } catch {
      /* ignore */
    }
  }
  return null
}

function bibliothequesSteam(): string[] {
  const base = [join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Steam'), join(process.env.ProgramFiles || 'C:\\Program Files', 'Steam')]
  const res = new Set<string>()
  for (const b of base) {
    const vdf = join(b, 'steamapps', 'libraryfolders.vdf')
    if (existsSync(vdf)) {
      res.add(b)
      try {
        for (const p of lireBibliothequesSteam(readFileSync(vdf, 'utf8'))) res.add(p)
      } catch {
        /* ignore */
      }
    }
  }
  return [...res]
}

interface InstallEpic {
  InstallLocation: string
  AppName: string
}

function installationsEpic(): InstallEpic[] {
  const f = join(process.env.ProgramData || 'C:\\ProgramData', 'Epic', 'UnrealEngineLauncher', 'LauncherInstalled.dat')
  try {
    return JSON.parse(readFileSync(f, 'utf8')).InstallationList ?? []
  } catch {
    return []
  }
}

export function versionsUnreal(epic: InstallEpic[]): VersionUnreal[] {
  const res: VersionUnreal[] = []
  for (const i of epic) {
    if (!/^UE_/i.test(i.AppName)) continue
    for (const nom of ['UnrealEditor.exe', 'UE4Editor.exe']) {
      const exe = join(i.InstallLocation, 'Engine', 'Binaries', 'Win64', nom)
      if (existsSync(exe)) {
        res.push({ version: versionUnreal(i.AppName, i.InstallLocation) ?? i.AppName, exe })
        break
      }
    }
  }
  // versions installées hors du lanceur (ex. C:\Program Files\Epic Games\UE_5.4)
  for (const exe of cheminsCorrespondants('%ProgramFiles%\\Epic Games\\UE_*\\Engine\\Binaries\\Win64\\UnrealEditor.exe')) {
    if (!res.some((r) => r.exe.toLowerCase() === exe.toLowerCase())) res.push({ version: versionUnreal('', exe) ?? '?', exe })
  }
  return res.sort((a, b) => parseFloat(b.version) - parseFloat(a.version))
}

/** Version d'Unreal ouverte le plus récemment (journal de %LOCALAPPDATA%\\UnrealEngine\\<version> écrit en dernier). */
function derniereVersionUtilisee(v: VersionUnreal[]): VersionUnreal | null {
  const base = join(process.env.LOCALAPPDATA || '', 'UnrealEngine')
  let meilleure: VersionUnreal | null = null
  let t = 0
  for (const x of v) {
    const m = /^(\d+\.\d+)/.exec(x.version)
    if (!m) continue
    try {
      // son journal est réécrit à chaque ouverture de l'éditeur
      const d = Math.max(...[join(base, m[1], 'Saved', 'Logs'), join(base, m[1])].map((c) => (existsSync(c) ? statSync(c).mtimeMs : 0)))
      if (!d) continue
      if (d > t) (t = d), (meilleure = x)
    } catch {
      /* jamais ouverte */
    }
  }
  return meilleure
}

function exeUefn(epic: InstallEpic[]): string | null {
  for (const i of epic) {
    if (!/fortnite/i.test(i.AppName) && !/fortnite/i.test(i.InstallLocation)) continue
    const exe = join(i.InstallLocation, 'FortniteGame', 'Binaries', 'Win64', 'UnrealEditorFortnite-Win64-Shipping.exe')
    if (existsSync(exe)) return exe
  }
  return null
}

const cacheIcones = new Map<string, string>()
let iconeGenerique: string | null | undefined
/** Icône « programme » par défaut de Windows (exe sans icône) : on préfère alors le logo. */
async function generique(): Promise<string | null> {
  if (iconeGenerique !== undefined) return iconeGenerique
  try {
    const img = await app.getFileIcon(join(app.getPath('temp'), 'workos-inexistant-' + Date.now() + '.exe'), { size: 'large' })
    iconeGenerique = img.isEmpty() ? null : img.toDataURL()
  } catch {
    iconeGenerique = null
  }
  return iconeGenerique
}

async function iconeExe(exe: string): Promise<string | undefined> {
  if (cacheIcones.has(exe)) return cacheIcones.get(exe)
  try {
    const img = await app.getFileIcon(exe, { size: 'large' })
    if (img.isEmpty()) return undefined
    const url = img.toDataURL()
    if (url === (await generique())) return undefined
    cacheIcones.set(exe, url)
    return url
  } catch {
    return undefined
  }
}

const cacheLogos = new Map<string, string | undefined>()
export function logoLocal(nom: string): string | undefined {
  if (!nom) return undefined
  if (cacheLogos.has(nom)) return cacheLogos.get(nom)
  let url: string | undefined
  for (const ext of ['svg', 'png']) {
    const f = join(dossierLogos(), `${nom}.${ext}`)
    if (existsSync(f)) {
      const buf = readFileSync(f)
      url = ext === 'svg' ? 'data:image/svg+xml;base64,' + buf.toString('base64') : nativeImage.createFromBuffer(buf).toDataURL()
      break
    }
  }
  cacheLogos.set(nom, url)
  return url
}

const cacheCouleur = new Map<string, string | undefined>()
/** Logo en couleur (assets/logos/couleur/<id>.svg ou .png), préparé par scripts/generer-logos.mjs. */
export function logoCouleur(id: string): string | undefined {
  if (!id) return undefined
  if (cacheCouleur.has(id)) return cacheCouleur.get(id)
  let url: string | undefined
  for (const ext of ['svg', 'png']) {
    const f = join(dossierLogos(), 'couleur', `${id}.${ext}`)
    if (existsSync(f)) {
      url = `data:image/${ext === 'svg' ? 'svg+xml' : 'png'};base64,` + readFileSync(f).toString('base64')
      break
    }
  }
  cacheCouleur.set(id, url)
  return url
}

function categoriesAvecCouleurs(): Categorie[] {
  const cat = lireConfig<any>('catalogue')
  const theme = lireConfig<any>('theme')
  return (cat.categories ?? []).map((c: any) => ({ ...c, couleur: theme.categories?.[c.id] ?? '#5B6478' }))
}

export function catalogueComplet(): LogicielCatalogue[] {
  const cat = lireConfig<any>('catalogue')
  const ajouts = kvLire<LogicielCatalogue[]>('logicielsManuels', [])
  return [...(cat.logiciels ?? []), ...ajouts.map((a) => ({ ...a, manuel: true }))]
}

let dernierScan: ResultatScan | null = null
let scanEnCours: Promise<ResultatScan> | null = null
let inventaireCache: Inventaire | null = null

export function resultatScan() {
  return dernierScan
}

export function scanner(): Promise<ResultatScan> {
  if (scanEnCours) return scanEnCours
  scanEnCours = faireScan().finally(() => (scanEnCours = null))
  return scanEnCours
}

async function faireScan(): Promise<ResultatScan> {
  const t0 = Date.now()
  const inv = await inventaireWindows()
  inventaireCache = inv
  const epic = installationsEpic()
  const steam = bibliothequesSteam()
  const ecole = lireConfig<any>('ecole').outils ?? []
  const masques = new Set(kvLire<string[]>('logicielsMasques', []))
  const favoris = new Set(kvLire<string[]>('favoris', []))
  const res: LogicielDetecte[] = []

  for (const l of catalogueComplet()) {
    const d: LogicielDetecte = { ...l, installe: false, masque: masques.has(l.id), favori: favoris.has(l.id) }

    if (l.manuel && l.exe[0]) {
      const exe = l.chemins[0] || l.exe[0]
      d.installe = existsSync(exe)
      d.cible = exe
      d.typeCible = 'exe'
    } else if (l.special === 'unreal') {
      const v = versionsUnreal(epic)
      if (v.length) {
        d.installe = true
        d.versions = v
        // par défaut : la version que tu as utilisée en dernier (pas forcément la plus récente installée)
        d.cible = (derniereVersionUtilisee(v) ?? v[0]).exe
        d.typeCible = 'exe'
      }
    } else if (l.special === 'uefn') {
      const exe = exeUefn(epic) ?? cheminsCorrespondants(l.chemins[0] ?? '')[0]
      if (exe) {
        d.installe = true
        d.cible = exe
        d.typeCible = 'exe'
      }
    } else if (l.special === 'interne') {
      d.installe = true
      d.cible = l.web
      d.typeCible = 'web'
    } else if (l.id === 'parametres') {
      d.installe = true
      d.cible = 'ms-settings:'
      d.typeCible = 'appx'
    } else if (l.webEcole) {
      const o = ecole.find((x: any) => x.id === l.webEcole)
      if (o?.url) {
        d.installe = true
        d.cible = o.url
        d.typeCible = 'web'
      }
    } else {
      // 1. chemins probables
      for (const c of l.chemins) {
        const t = cheminsCorrespondants(c)
        if (t.length) {
          d.cible = t.sort().reverse()[0] // la version la plus récente en premier
          break
        }
      }
      // 2. raccourcis du menu Démarrer
      if (!d.cible) {
        const r = inv.raccourcis.find((x) => exeCorrespond(x.cible, l) && existsSync(x.cible)) ?? inv.raccourcis.find((x) => l.motsCles.length > 0 && nomCorrespond(x.nom, l) && existsSync(x.cible))
        if (r) d.cible = r.cible
      }
      // 3. registre (dossier d'installation ou icône)
      if (!d.cible && l.motsCles.length) {
        for (const r of inv.registre.filter((x) => nomCorrespond(x.nom, l))) {
          const icone = r.icone?.split(',')[0].replace(/"/g, '').trim()
          if (icone && icone.toLowerCase().endsWith('.exe') && exeCorrespond(icone, l) && existsSync(icone)) {
            d.cible = icone
            break
          }
          const trouve = chercherExeDans(r.dossier, l)
          if (trouve) {
            d.cible = trouve
            break
          }
        }
      }
      // 4. Steam
      if (!d.cible && l.steam) {
        for (const b of steam) {
          const trouve = chercherExeDans(join(b, 'steamapps', 'common', l.steam), l)
          if (trouve) {
            d.cible = trouve
            break
          }
        }
      }
      if (d.cible) d.typeCible = 'exe'
      // 5. applications du Store
      if (!d.cible && l.motsCles.length) {
        const s = inv.store.find((x) => nomCorrespond(x.nom, l))
        if (s) {
          d.cible = s.id
          d.typeCible = 'appx'
        }
      }
      d.installe = !!d.cible
      // 6. outils web (Penpot, Miro, Teams web…) toujours disponibles dans le navigateur
      if (!d.installe && l.web) {
        d.cible = l.web
        d.typeCible = 'web'
        // outil seulement en ligne (IA, Penpot…) : rien à installer, il est disponible
        if (!l.exe.length) d.installe = true
      }
    }
    res.push(d)
  }

  // Blender (Grease Pencil) = Blender
  for (const d of res) {
    if (d.aliasDe) {
      const src = res.find((x) => x.id === d.aliasDe)
      if (src) Object.assign(d, { installe: src.installe, cible: src.cible, typeCible: src.typeCible })
    }
  }

  // logos et icônes
  await Promise.all(
    res.map(async (d) => {
      d.logoFichier = logoLocal(d.logo) ?? logoLocal(d.id)
      d.logoCouleur = logoCouleur(d.aliasDe ?? d.id)
      if (d.installe && d.typeCible === 'exe' && d.cible) d.icone = await iconeExe(d.cible)
    })
  )

  dernierScan = { logiciels: res, categories: categoriesAvecCouleurs(), date: Date.now(), dureeMs: Date.now() - t0 }
  return dernierScan
}

/** Détecte les apps de musique (bureau) à partir du dernier inventaire. */
export function detecterMusique(): ServiceMusique[] {
  const services: ServiceMusique[] = lireConfig<any>('musique').services ?? []
  const inv = inventaireCache ?? { registre: [], raccourcis: [], store: [] }
  return services.map((s) => {
    const l = { id: s.id, nom: s.nom, categories: [], exe: s.exe, motsCles: s.motsCles, chemins: [], logo: s.logo } as LogicielCatalogue
    const r = s.exe.length ? inv.raccourcis.find((x) => exeCorrespond(x.cible, l) && existsSync(x.cible)) : undefined
    const st = !r ? inv.store.find((x) => nomCorrespond(x.nom, l)) : undefined
    const loc = !r && !st && s.exe.length ? cheminsCorrespondants(`%APPDATA%\\Spotify\\${s.exe[0]}`)[0] : undefined
    const cible = r?.cible ?? loc ?? st?.id
    return {
      ...s,
      installe: !!cible,
      cible: cible ?? s.web,
      typeCible: r || loc ? 'exe' : st ? 'appx' : 'web',
      logoFichier: logoLocal(s.logo),
      logoCouleur: logoCouleur(s.id)
    }
  })
}

export function nomsExeAutorises(): Set<string> {
  const s = new Set<string>()
  for (const d of dernierScan?.logiciels ?? []) {
    if (d.installe && d.typeCible === 'exe' && d.cible) s.add(nomFichier(d.cible).toLowerCase())
    for (const v of d.versions ?? []) s.add(nomFichier(v.exe).toLowerCase())
    for (const e of d.exe) if (!e.includes('*')) s.add(e.toLowerCase())
  }
  return s
}

export function exeVersLogiciel(exe: string, chemin?: string, titre?: string): LogicielDetecte | undefined {
  const liste = dernierScan?.logiciels ?? []
  const f = exe.toLowerCase()
  // Calculatrice, Paramètres, Outil Capture… : leur fenêtre appartient à ApplicationFrameHost.exe, on les reconnaît au titre
  if (f === 'applicationframehost.exe') {
    const t = (titre ?? '').toLowerCase()
    return t ? liste.find((d) => !d.aliasDe && d.titresFenetre?.some((x) => t === x.toLowerCase() || t.startsWith(x.toLowerCase() + ' '))) : undefined
  }
  const exact = chemin && liste.find((d) => d.cible && d.cible.toLowerCase() === chemin.toLowerCase())
  if (exact) return exact.aliasDe ? liste.find((x) => x.id === exact.aliasDe) ?? exact : exact
  return liste.find((d) => !d.aliasDe && d.installe && (d.exe.some((e) => correspondJoker(f, e)) || (d.cible && nomFichier(d.cible).toLowerCase() === f)))
}

export { dirname }
