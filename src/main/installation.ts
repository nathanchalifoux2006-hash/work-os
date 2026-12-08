// Installer un logiciel du catalogue qui manque : winget (paquet officiel) ou page de téléchargement officielle.

import { spawn, ChildProcess } from 'child_process'
import { lireConfig } from './config'
import { gerer } from './ipc'
import { diffuser, etatPartage, majEtat } from './etat'
import { scanner } from './detection'
import { evenement } from './db'
import { hoteDe } from './logique/domaines'
import { jourLocal } from './logique/score'

interface InfoInstall {
  winget?: string
  source?: string
  page?: string
  note?: string
}

const enCours = new Map<string, ChildProcess>()

export function infosInstallation(id: string): InfoInstall | null {
  const c = lireConfig<any>('installation')
  return c.logiciels?.[id] ?? c.musique?.[id] ?? null
}

export function installationEnCours(): boolean {
  return enCours.size > 0
}

/** Autorise temporairement le site de téléchargement officiel dans le navigateur intégré (1 h). */
export function autoriserPageTelechargement(url: string) {
  const h = hoteDe(url)
  if (!h) return
  const base = h.split('.').slice(-2).join('.')
  const t = { ...etatPartage().sitesTemporaires }
  t[base] = Date.now() + 60 * 60_000
  majEtat({ sitesTemporaires: t })
}

function installerWinget(id: string): { ok: boolean; raison?: string } {
  const info = infosInstallation(id)
  if (!info?.winget) return { ok: false, raison: 'Pas de paquet winget pour ce logiciel.' }
  if (enCours.has(id)) return { ok: true }
  const source = info.source ?? (/^[0-9A-Z]{12}$/.test(info.winget) ? 'msstore' : 'winget')
  const args = ['install', '--id', info.winget, '-e', '--source', source, '--accept-package-agreements', '--accept-source-agreements', '--disable-interactivity']
  const p = spawn('winget', args, { windowsHide: true })
  enCours.set(id, p)
  evenement(jourLocal(), 'installation', { id, paquet: info.winget })
  let dernier = ''
  const lire = (d: Buffer) => {
    const txt = d.toString('utf8')
    for (const brut of txt.split(/[\r\n]+/)) {
      const ligne = brut.replace(/[█▒░■□▓]+/g, ' ').replace(/\s+/g, ' ').trim()
      if (!ligne || ligne === dernier || /^[-\\|/]$/.test(ligne)) continue
      dernier = ligne
      const m = /(\d{1,3})\s*%/.exec(ligne)
      diffuser('installation', { id, ligne, pourcent: m ? Number(m[1]) : undefined })
    }
  }
  p.stdout?.on('data', lire)
  p.stderr?.on('data', lire)
  p.on('error', (e) => {
    enCours.delete(id)
    diffuser('installation', { id, fini: true, ok: false, ligne: 'winget introuvable : ' + e.message })
  })
  p.on('exit', async (code) => {
    enCours.delete(id)
    // 0 = installé ; 0x8A15002B = déjà installé / aucune mise à jour
    const ok = code === 0 || code === -1978335189 || code === 2316632107
    const scan = await scanner()
    diffuser('scan', scan)
    const trouve = scan.logiciels.find((l) => l.id === id)?.installe
    diffuser('installation', {
      id,
      fini: true,
      ok,
      installe: !!trouve,
      ligne: ok ? (trouve ? 'Installé ! Tu peux le lancer.' : 'Installé. S’il n’apparaît pas, clique sur Re-scanner.') : `L’installation a échoué (code ${code}). Essaie la page officielle.`
    })
  })
  return { ok: true }
}

export function enregistrerIpcInstallation() {
  gerer('installer:infos', (id: string) => infosInstallation(id))
  gerer('installer:winget', (id: string) => installerWinget(id))
  gerer('installer:annuler', (id: string) => {
    enCours.get(id)?.kill()
    enCours.delete(id)
  })
  gerer('installer:page', (id: string) => {
    const info = infosInstallation(id)
    if (!info?.page) throw new Error('Pas de page de téléchargement connue.')
    autoriserPageTelechargement(info.page)
    return info.page
  })
}
