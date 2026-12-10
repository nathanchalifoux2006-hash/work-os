// Menu Démarrer de WorkOS (touche Windows ou logo de la barre du bas) : remplace celui de Windows.
// - Toutes tes applis : raccourcis du menu Démarrer de Windows + logiciels détectés par WorkOS (y compris
//   les applis « modernes » comme la Calculatrice). Recherche instantanée.
// - Épinglées : celles que tu choisis (clic droit → Épingler).
// - Récents : tes derniers fichiers ouverts (dossier « Récent » de Windows).
// La touche Windows est interceptée par scripts/touche-windows.ps1 : un appui seul ouvre ce menu au lieu de
// celui de Windows ; les raccourcis (Win+E, Win+Tab, Win+D…) continuent de marcher normalement.

import { app, shell } from 'electron'
import { execFile, spawn, ChildProcessWithoutNullStreams } from 'child_process'
import { existsSync, readdirSync, statSync } from 'fs'
import { join, basename, dirname, extname } from 'path'
import { gerer } from './ipc'
import { modules } from './modules'
import { reglages } from './reglages'
import { kvLire, kvEcrire } from './db'
import { resultatScan } from './detection'
import { lancerLogiciel } from './lanceur'
import { dossierScripts } from './chemins'
import { montrerDock } from './dock'
import { basculerFlottant } from './flottants'
import { basculerInternet, ouvrirInternet } from './internet'
import { navigateurSupervisablePour } from './navigateurExterne'
import { estCibleNavigateur } from './logique/navigateurs'
import { estProcrastination } from './logique/procrastination'
import { choixProcrastination } from './antiProcrastination'
import { iconeInternet } from './fenetreInternet'

interface AppDemarrer {
  id: string // 'lnk:<chemin>', 'wos:<id logiciel>', 'appx:<AppID>' (Microsoft Store) ou 'app:internet'
  nom: string
  icone?: string
  /** programme lancé (sert à reconnaître une appli de distraction et à retenir ton choix) */
  exe?: string
  /** pourquoi c'est une appli de distraction (jeu, vidéo à la demande…) */
  distraction?: string | null
}

/** Applis du Microsoft Store (Spotify, Netflix, Xbox, Calculatrice…) : Windows les liste avec Get-StartApps. */
let cacheStore: { t: number; liste: { Name: string; AppID: string }[] } | null = null
function applisStore(): Promise<{ Name: string; AppID: string }[]> {
  if (cacheStore && Date.now() - cacheStore.t < 600_000) return Promise.resolve(cacheStore.liste)
  return new Promise((ok) =>
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Get-StartApps | Select-Object Name, AppID | ConvertTo-Json -Compress'], { windowsHide: true, timeout: 20000, encoding: 'utf8', maxBuffer: 4_000_000 }, (_e, out) => {
      try {
        const j = JSON.parse(String(out).trim())
        const liste = (Array.isArray(j) ? j : [j]).filter((a: any) => a?.Name && a?.AppID)
        cacheStore = { t: Date.now(), liste }
        ok(liste)
      } catch {
        ok(cacheStore?.liste ?? [])
      }
    })
  )
}

const IGNORER = /(uninstall|désinstaller|desinstaller|readme|lisez|help|aide|manual|manuel|website|site web|license|licence|release notes|documentation|^ ?support)/i
let cache: { t: number; liste: AppDemarrer[] } | null = null
const icones = new Map<string, string>()

function lnksDe(dossier: string, profondeur = 0): string[] {
  if (!existsSync(dossier) || profondeur > 3) return []
  const res: string[] = []
  for (const n of readdirSync(dossier)) {
    const c = join(dossier, n)
    try {
      if (statSync(c).isDirectory()) res.push(...lnksDe(c, profondeur + 1))
      else if (/\.(lnk|url)$/i.test(n)) res.push(c)
    } catch {
      /* ignore */
    }
  }
  return res
}

async function icone(chemin: string): Promise<string | undefined> {
  if (icones.has(chemin)) return icones.get(chemin)
  try {
    let cible = chemin
    if (/\.lnk$/i.test(chemin)) {
      try {
        const l = shell.readShortcutLink(chemin)
        if (l.icon && existsSync(l.icon)) cible = l.icon
        else if (l.target && existsSync(l.target)) cible = l.target
      } catch {
        /* raccourci spécial */
      }
    }
    const i = (await app.getFileIcon(cible, { size: 'large' })).toDataURL()
    icones.set(chemin, i)
    return i
  } catch {
    return undefined
  }
}

export async function applisDemarrer(): Promise<AppDemarrer[]> {
  if (cache && Date.now() - cache.t < 120_000) return cache.liste
  const dossiers = [join(process.env.ProgramData ?? 'C:\\ProgramData', 'Microsoft\\Windows\\Start Menu\\Programs'), join(app.getPath('appData'), 'Microsoft\\Windows\\Start Menu\\Programs')]
  const vus = new Set<string>()
  const liste: AppDemarrer[] = []
  // d'abord les logiciels connus de WorkOS (beaux logos, applis modernes)
  for (const l of resultatScan()?.logiciels ?? []) {
    if (!l.installe || l.aliasDe || l.masque || l.special === 'interne') continue
    vus.add(l.nom.toLowerCase())
    liste.push({ id: 'wos:' + l.id, nom: l.nom, icone: l.icone ?? l.logoCouleur })
  }
  for (const f of dossiers.flatMap((d) => lnksDe(d))) {
    const nom = basename(f, extname(f))
    if (IGNORER.test(nom) || vus.has(nom.toLowerCase()) || /.url$/i.test(f)) continue
    // seulement des programmes (pas les PDF, pages web ou dossiers de documentation)
    try {
      const cible = shell.readShortcutLink(f).target ?? ''
      if (cible && !/.(exe|msc|bat|cmd)$/i.test(cible)) continue
    } catch {
      /* raccourci d'appli moderne : gardé */
    }
    vus.add(nom.toLowerCase())
    let exe: string | undefined
    try {
      exe = basename(shell.readShortcutLink(f).target ?? '') || undefined
    } catch {
      /* raccourci d'appli moderne */
    }
    liste.push({ id: 'lnk:' + f, nom, exe })
  }
  // toutes les autres applis du PC : celles du Microsoft Store (sans raccourci classique)
  for (const a of await applisStore()) {
    if (!a.AppID.includes('!') || IGNORER.test(a.Name) || vus.has(a.Name.toLowerCase())) continue
    vus.add(a.Name.toLowerCase())
    liste.push({ id: 'appx:' + a.AppID, nom: a.Name })
  }
  // applis de distraction (jeux, Netflix, TikTok…) : marquées dans le menu, et surveillées quand elles sont devant
  const choix = choixProcrastination()
  for (const a of liste) {
    if (a.id === 'app:internet') continue
    const l = a.id.startsWith('wos:') ? resultatScan()?.logiciels.find((x) => x.id === a.id.slice(4)) : undefined
    a.distraction = estProcrastination({ nom: a.nom, exe: a.exe, chemin: a.id.startsWith('lnk:') ? safeCible(a.id.slice(4)) : (l?.cible ?? '') }, choix)
  }
  // L'app Internet de WorkOS, rangée avec tes autres applis (épinglable)
  liste.push({ id: 'app:internet', nom: 'Internet', icone: iconeInternet().toDataURL() })
  liste.sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }))
  // icônes des raccourcis (en parallèle, gardées en mémoire)
  await Promise.all(liste.filter((a) => !a.icone && a.id.startsWith('lnk:')).map(async (a) => (a.icone = await icone(a.id.slice(4)))))
  cache = { t: Date.now(), liste }
  return liste
}

/** Raccourci qui lancerait un navigateur ordinaire (sans le profil WorkOS, donc sans les restrictions) ? */
function estRaccourciNavigateur(lnk: string) {
  try {
    return estCibleNavigateur(shell.readShortcutLink(lnk).target ?? '')
  } catch {
    return /^(google chrome|microsoft edge|brave|firefox|mozilla firefox|opera( gx)?|vivaldi)$/i.test(basename(lnk, extname(lnk)))
  }
}

/** Navigateur supervisable (Edge, Brave, Opera…) que lance ce raccourci, s'il y en a un. */
function navigateurDuRaccourci(lnk: string) {
  try {
    return navigateurSupervisablePour(shell.readShortcutLink(lnk).target ?? '')?.id
  } catch {
    return undefined
  }
}

function safeCible(lnk: string) {
  try {
    return shell.readShortcutLink(lnk).target ?? ''
  } catch {
    return ''
  }
}

/**
 * Lance une appli du menu Démarrer ou de la barre : 'lnk:<raccourci>', 'wos:<logiciel>', 'appx:<AppID>',
 * 'exe:<programme>' ou 'app:internet'. Un navigateur ouvre toujours sa version supervisée (avec les restrictions).
 */
export async function lancerIdDemarrer(id: string) {
  if (id === 'app:internet') return (await basculerInternet(), { ok: true })
  if (id.startsWith('exe:')) {
    const exe = id.slice(4)
    if (estCibleNavigateur(exe)) return (await ouvrirInternet(undefined, navigateurSupervisablePour(exe)?.id), { ok: true })
    spawn(exe, [], { cwd: dirname(exe), detached: true, stdio: 'ignore' }).unref()
    return { ok: true }
  }
  if (id.startsWith('wos:')) return lancerLogiciel(id.slice(4))
  if (id.startsWith('appx:')) {
    spawn('explorer.exe', ['shell:AppsFolder\\' + id.slice(5)], { detached: true, stdio: 'ignore' }).unref()
    return { ok: true }
  }
  // Chrome, Edge, Firefox… (et leurs applis web) : toujours le navigateur supervisé, avec les restrictions
  // Edge ouvre Edge, Opera ouvre Opera… (supervisés, profil « WorkOS ») ; Firefox & cie : ton navigateur choisi
  if (estRaccourciNavigateur(id.slice(4))) return (await ouvrirInternet(undefined, navigateurDuRaccourci(id.slice(4))), { ok: true })
  const err = await shell.openPath(id.slice(4))
  if (err) throw new Error(err)
  return { ok: true }
}

async function recents() {
  const dossier = join(app.getPath('appData'), 'Microsoft\\Windows\\Recent')
  if (!existsSync(dossier)) return []
  const fichiers = readdirSync(dossier)
    .filter((n) => /\.lnk$/i.test(n))
    .map((n) => ({ c: join(dossier, n), t: statSync(join(dossier, n)).mtimeMs }))
    .sort((a, b) => b.t - a.t)
  const res: { nom: string; chemin: string; t: number; icone?: string }[] = []
  for (const f of fichiers) {
    if (res.length >= 8) break
    try {
      const cible = shell.readShortcutLink(f.c).target
      if (!cible || !existsSync(cible) || statSync(cible).isDirectory()) continue
      res.push({ nom: basename(cible), chemin: cible, t: f.t, icone: await icone(cible) })
    } catch {
      /* raccourci illisible */
    }
  }
  return res
}

// ---------- Touche Windows ----------
let crochet: ChildProcessWithoutNullStreams | null = null
let toucheVoulue = () => false
function brancherToucheWindows() {
  const script = join(dossierScripts(), 'touche-windows.ps1')
  if (!existsSync(script)) return
  crochet = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script], { windowsHide: true })
  let tampon = ''
  crochet.stdout.on('data', (d) => {
    tampon += d.toString()
    const lignes = tampon.split(/\r?\n/)
    tampon = lignes.pop() ?? ''
    for (const l of lignes)
      if (l.trim() === 'WIN') {
        montrerDock()
        basculerFlottant('demarrer')
      }
  })
  crochet.on('exit', () => (crochet = null))
}

modules.push({
  nom: 'demarrer',
  demarrer({ kiosque }) {
    gerer('demarrer:applis', () => applisDemarrer())
    gerer('demarrer:recents', () => recents())
    gerer('demarrer:lancer', (id: string) => lancerIdDemarrer(id))
    gerer('demarrer:ouvrir-fichier', (chemin: string) => shell.openPath(chemin))
    gerer('demarrer:epingles', () => kvLire<string[]>('epinglesDemarrer', []))
    // clic droit → « C'est une distraction » / « Ce n'est pas une distraction »
    gerer('demarrer:distraction', (cle: string, valeur: boolean | null) => {
      const c = { ...choixProcrastination() }
      const k = String(cle || '').toLowerCase().trim()
      if (k) valeur === null ? delete c[k] : (c[k] = !!valeur)
      kvEcrire('procrastinationChoix', c)
      cache = null
      return true
    })
    gerer('demarrer:epingler', (id: string, oui: boolean) => {
      const l = new Set(kvLire<string[]>('epinglesDemarrer', []))
      oui ? l.add(id) : l.delete(id)
      kvEcrire('epinglesDemarrer', [...l])
      return [...l]
    })
    // jamais pendant les tests ni en développement (sauf test explicite) : on ne touche pas à ton clavier
    const permis = (app.isPackaged || process.env.WORKOS_TEST_TOUCHE) && !process.env.WORKOS_CAPTURE && !kiosque
    toucheVoulue = () => !!permis && reglages().toucheWindows !== false
    if (toucheVoulue()) brancherToucheWindows()
    // préparation de la liste en arrière-plan : le menu s'ouvre sans attendre
    setTimeout(() => applisDemarrer().catch(() => {}), 9000)
  },
  arreter() {
    crochet?.kill()
  },
  // en arrière-plan, la touche Windows ouvre de nouveau le menu de Windows
  arrierePlan(actif) {
    if (actif) crochet?.kill()
    else if (!crochet && toucheVoulue()) brancherToucheWindows()
  }
})
