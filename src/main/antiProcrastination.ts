// Anti-procrastination pour les applis (comme l'alerte YouTube, mais pour les jeux, Netflix, TikTok…).
// Dès qu'une appli de distraction passe au premier plan (lancée depuis le menu Démarrer ou autrement) :
// - une alerte plein écran pulse en rouge avec un compte à rebours de 10 s ;
// - « Je retourne travailler » ferme l'appli tout de suite, sans perte ;
// - à la fin du compte à rebours, WorkOS ferme l'appli et te retire de l'XP (animation dans l'alerte).
// Seulement quand WorkOS est ouvert (pas en arrière-plan), dans la version installée, hors mode verrouillé (qui ferme
// déjà ces programmes). Réglage « antiProcrastination » (Réglages → Concentration), activé par défaut.
// Ton choix par appli (clic droit dans le menu Démarrer) est gardé dans « procrastinationChoix ».

import { app, BrowserWindow, screen } from 'electron'
import { execFile } from 'child_process'
import { join } from 'path'
import { modules } from './modules'
import { reglages } from './reglages'
import { gerer } from './ipc'
import { kvEcrire, kvLire, evenement } from './db'
import { jourLocal } from './logique/score'
import { fenetreCourante, estWorkOS } from './surveillance'
import { fermerFenetre, listerFenetres, InfoFenetre } from './helper'
import { kiosqueActif } from './kiosque'
import { retirerXp } from './stats'
import { estProcrastination, XP_PENALITE_APPLI, cleAppli } from './logique/procrastination'
import { estExeNavigateur } from './logique/navigateurs'

const SECONDES = 10
let permis = false
let enArriere = false
let alerte: { f: InfoFenetre; nom: string; raison: string; fin: number; w: BrowserWindow; fini: boolean } | null = null
const graces = new Map<number, number>() // pid → pas d'alerte avant (juste après une fermeture)

export const choixProcrastination = () => kvLire<Record<string, boolean>>('procrastinationChoix', {})

function nomAffiche(f: InfoFenetre) {
  const t = (f.titre || '').trim()
  return t && t.length < 40 ? t : (f.exe || 'cette appli').replace(/\.exe$/i, '')
}

function fermerAppli(f: InfoFenetre) {
  graces.set(f.pid, Date.now() + 15_000)
  fermerFenetre(f.hwnd).catch(() => {})
  // un jeu ignore souvent la fermeture polie : on insiste
  setTimeout(() => execFile('taskkill', ['/PID', String(f.pid), '/T', '/F'], { windowsHide: true }, () => {}), 2500)
}

function ouvrirAlerte(f: InfoFenetre, raison: string) {
  const ecran = screen.getPrimaryDisplay().bounds
  const w = new BrowserWindow({
    x: ecran.x,
    y: ecran.y,
    width: ecran.width,
    height: ecran.height,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, sandbox: false }
  })
  w.setAlwaysOnTop(true, 'screen-saver', 3)
  const nom = nomAffiche(f)
  const q = `nom=${encodeURIComponent(nom)}&raison=${encodeURIComponent(raison)}&s=${SECONDES}&xp=${XP_PENALITE_APPLI}`
  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) w.loadURL(`${url}#/alerte-appli?${q}`)
  else w.loadFile(join(__dirname, '../renderer/index.html'), { hash: `/alerte-appli?${q}` })
  w.once('ready-to-show', () => (w.show(), w.focus()))
  w.on('closed', () => alerte?.w === w && (alerte = null))
  alerte = { f, nom, raison, fin: Date.now() + SECONDES * 1000, w, fini: false }
  evenement(jourLocal(), 'appli-alerte', { exe: f.exe, raison })
}

function terminer(penalite: boolean) {
  const a = alerte
  if (!a || a.fini) return
  a.fini = true
  fermerAppli(a.f)
  const perdue = penalite ? retirerXp(XP_PENALITE_APPLI, `Distraction : ${a.nom}`) : 0
  evenement(jourLocal(), penalite ? 'appli-penalite' : 'appli-retour', { exe: a.f.exe, xp: perdue })
  if (!a.w.isDestroyed()) a.w.webContents.send('alerte-appli:fin', { penalite, xp: perdue })
  // l'animation se joue, puis l'alerte disparaît
  setTimeout(() => !a.w.isDestroyed() && a.w.destroy(), penalite ? 3200 : 1400)
}

async function verifier() {
  const f = fenetreCourante()
  if (!f?.pid || !f.exe || estWorkOS(f) || f.pid === process.pid || estExeNavigateur(f.exe, f.chemin)) return
  if ((graces.get(f.pid) ?? 0) > Date.now()) return
  const raison = estProcrastination({ exe: f.exe, chemin: f.chemin, titre: f.titre }, choixProcrastination())
  if (!raison) return
  // Fortnite lancé par UEFN pour tester une île : c'est du travail
  if (/^fortniteclient/i.test(f.exe) && (await listerFenetres()).some((w) => /^UnrealEditorFortnite/i.test(w.exe || ''))) return
  ouvrirAlerte(f, raison)
}

modules.push({
  nom: 'antiProcrastination',
  demarrer({ kiosque }) {
    permis = !kiosque && ((app.isPackaged && !process.env.WORKOS_CAPTURE) || !!process.env.WORKOS_TEST_PROCRASTINATION)
    gerer('alerte-appli:retour', () => terminer(false))
    gerer('procrastination:choisir', (cle: string, valeur: boolean | null) => {
      const c = { ...choixProcrastination() }
      const k = String(cle || '').toLowerCase().trim()
      if (!k) return c
      if (valeur === null) delete c[k]
      else c[k] = !!valeur
      kvEcrire('procrastinationChoix', c)
      return c
    })
  },
  seconde() {
    if (alerte) {
      if (!alerte.fini && Date.now() >= alerte.fin) terminer(true)
      return
    }
    if (!permis || enArriere || kiosqueActif() || reglages().antiProcrastination === false) return
    verifier().catch(() => {})
  },
  arrierePlan(actif) {
    enArriere = actif
  }
})

export { cleAppli }
