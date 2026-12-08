// Phase 7 : mode verrouillé (kiosque). Actif UNIQUEMENT quand WorkOS est lancé par le compte « Création »
// avec --kiosque (voir scripts/installer-kiosque.ps1), et JAMAIS en développement (MODE_DEV).
// - Surveillance des fenêtres : ferme les programmes hors liste (navigateurs externes, Discord, Steam, jeux…),
//   même lancés depuis un terminal ou VS Code. Ne touche jamais aux processus système ni aux outils autorisés.
// - Blocage des touches Windows et Ctrl+Échap (scripts/clavier-kiosque.ps1).
// - Mode simulation (développement) : liste ce qui SERAIT fermé, sans rien fermer.

import { spawn, ChildProcess, execFile } from 'child_process'
import { join } from 'path'
import { lireConfig } from './config'
import { listerFenetres, fermerFenetre, InfoFenetre } from './helper'
import { nomsExeAutorises } from './detection'
import { installationEnCours } from './installation'
import { gerer } from './ipc'
import { modules } from './modules'
import { dossierScripts } from './chemins'
import { evenement } from './db'
import { jourLocal } from './logique/score'
import { correspondJoker } from './logique/correspondance'
import { fenetrePrincipale } from './fenetres'

let actif = false
let clavier: ChildProcess | null = null
const avertis = new Map<number, number>() // pid → moment de la demande de fermeture
let tic = 0

const INSTALLATEURS = ['winget.exe', 'msiexec.exe', 'AppInstaller.exe', 'setup.exe', 'install*.exe', '*setup*.exe', '*installer*.exe', 'consent.exe']

function listes() {
  const c = lireConfig<any>('catalogue')
  const musique = (lireConfig<any>('musique').services ?? []).flatMap((s: any) => s.exe ?? [])
  return {
    autorises: [...(c.processusAutorises?.liste ?? []), ...musique].map((x: string) => x.toLowerCase()),
    interdits: (c.processusInterdits?.liste ?? []).map((x: string) => x.toLowerCase())
  }
}

export interface Decision {
  exe: string
  titre: string
  pid: number
  hwnd: number
  action: 'garder' | 'fermer'
  raison: string
}

/** Décide pour chaque fenêtre ouverte si elle est autorisée. Fonction partagée par le vrai mode et la simulation. */
export function decider(fenetres: InfoFenetre[]): Decision[] {
  const { autorises, interdits } = listes()
  const catalogue = nomsExeAutorises()
  const uefnOuvert = fenetres.some((f) => /^UnrealEditorFortnite/i.test(f.exe || ''))
  return fenetres
    .filter((f) => f && f.exe)
    .map((f) => {
      const exe = f.exe.toLowerCase()
      const chemin = (f.chemin || '').toLowerCase()
      const d = (action: Decision['action'], raison: string): Decision => ({ exe: f.exe, titre: f.titre, pid: f.pid, hwnd: f.hwnd, action, raison })
      if (f.pid === process.pid || /^(workos|electron)\.exe$/.test(exe)) return d('garder', 'WorkOS')
      if (/^fortniteclient/i.test(exe)) return uefnOuvert ? d('garder', 'test d’île UEFN') : d('fermer', 'Fortnite sans UEFN ouvert')
      if (interdits.some((m: string) => correspondJoker(exe, m))) return d('fermer', 'programme interdit')
      if (catalogue.has(exe)) return d('garder', 'logiciel du catalogue')
      if (autorises.some((m: string) => correspondJoker(exe, m))) return d('garder', 'outil autorisé')
      if (installationEnCours() && INSTALLATEURS.some((m) => correspondJoker(exe, m))) return d('garder', 'installation en cours')
      if (chemin.startsWith('c:\\windows\\')) return d('garder', 'composant de Windows')
      return d('fermer', 'hors de la liste')
    })
}

async function surveiller() {
  const decisions = decider(await listerFenetres())
  const maintenant = Date.now()
  for (const d of decisions) {
    if (d.action !== 'fermer') continue
    const depuis = avertis.get(d.pid)
    if (!depuis) {
      avertis.set(d.pid, maintenant)
      fermerFenetre(d.hwnd) // fermeture polie d'abord (le programme peut sauvegarder)
      evenement(jourLocal(), 'kiosque-fermeture', { exe: d.exe, raison: d.raison })
      fenetrePrincipale?.webContents.send('kiosque-ferme', { exe: d.exe, raison: d.raison })
    } else if (maintenant - depuis > 5000) {
      execFile('taskkill', ['/PID', String(d.pid), '/T', '/F'], { windowsHide: true }, () => {})
      avertis.delete(d.pid)
    }
  }
  for (const [pid, t] of avertis) if (maintenant - t > 30000) avertis.delete(pid)
}

function demarrerClavier() {
  if (clavier) return
  clavier = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(dossierScripts(), 'clavier-kiosque.ps1')], { windowsHide: true, stdio: 'ignore' })
  clavier.on('exit', () => {
    clavier = null
    if (actif) setTimeout(demarrerClavier, 2000) // relance si le script s'arrête
  })
}

export function kiosqueActif() {
  return actif
}

modules.push({
  nom: 'kiosque',
  demarrer({ modeDev, kiosque }) {
    gerer('kiosque:etat', () => ({ actif, modeDev }))
    // Simulation : ce que la surveillance fermerait maintenant (sans rien fermer).
    gerer('kiosque:simuler', async () => decider(await listerFenetres()))
    if (modeDev || !kiosque) return
    actif = true
    demarrerClavier()
    // Si la page plante, on la recharge (et le lanceur relance WorkOS si l'app entière plante).
    fenetrePrincipale?.webContents.on('render-process-gone', () => setTimeout(() => fenetrePrincipale?.reload(), 1000))
  },
  seconde() {
    if (actif && ++tic % 3 === 0) surveiller()
  },
  arreter() {
    actif = false
    clavier?.kill()
  }
})
