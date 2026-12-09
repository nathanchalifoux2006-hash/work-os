// Internet ↔ travail en un geste : bouton globe de la barre, « Internet » dans le menu Démarrer, Ctrl+Alt+Espace.
// - Tu es dans ton logiciel : ton navigateur passe devant (Chrome / Edge / Brave supervisé, sinon l'app « Internet »
//   de WorkOS, une vraie fenêtre à part). S'il n'est pas ouvert, il s'ouvre.
// - Tu es déjà sur Internet : retour au dernier logiciel où tu travaillais.
// Les sites restent analysés (travail ou divertissement) comme d'habitude.

import { globalShortcut } from 'electron'
import { gerer } from './ipc'
import { modules } from './modules'
import { reglages } from './reglages'
import { diffuser } from './etat'
import { montrerAccueil } from './fenetres'
import { fenetreInternet, ouvrirFenetreInternet, coteACote } from './fenetreInternet'
import { fenetreCourante, estWorkOS } from './surveillance'
import { listerFenetres } from './helper'
import { allerA } from './premierPlan'
import { ouvrirDansNavigateurExterne, pidNavigateurSupervise } from './navigateurExterne'
import { estExeNavigateur } from './logique/navigateurs'

let dernierTravail = 0 // dernière fenêtre de travail (ni navigateur, ni WorkOS)

function estNavigateur(exe?: string, chemin?: string) {
  return estExeNavigateur(exe, chemin)
}

async function retourAuTravail() {
  const fenetres = await listerFenetres().catch(() => [])
  if (dernierTravail && fenetres.some((f: any) => f.hwnd === dernierTravail)) return allerA(dernierTravail)
  diffuser('ouvrir-onglet', 'accueil')
  montrerAccueil()
}

/**
 * Ouvre Internet avec les restrictions : un navigateur supervisé (celui demandé, ou celui choisi dans les Réglages,
 * au profil « WorkOS »),
 * sinon l'app Internet de WorkOS. Jamais un Chrome ordinaire : s'il y en a un d'ouvert, on ne le ramène pas.
 */
export async function ouvrirInternet(url?: string, navigateur?: string) {
  if (!navigateur && !reglages().navigateurExterne) return ouvrirFenetreInternet(url)
  if (!url) {
    // déjà ouvert : on ramène sa fenêtre (seulement celle du profil WorkOS)
    const pid = await pidNavigateurSupervise(navigateur)
    const nav = pid ? (await listerFenetres().catch(() => [])).find((w) => w.pid === pid) : undefined
    if (nav) return allerA(nav.hwnd)
  }
  try {
    return ouvrirDansNavigateurExterne(url || 'https://www.google.com', navigateur)
  } catch {
    return ouvrirFenetreInternet(url) // navigateur choisi désinstallé : l'app Internet de WorkOS
  }
}

export async function basculerInternet(url?: string) {
  const f = fenetreCourante()
  if (reglages().navigateurExterne) {
    // déjà dans le navigateur supervisé (et rien de précis à ouvrir) : on retourne travailler
    if (!url && estNavigateur(f?.exe, f?.chemin) && f!.pid === (await pidNavigateurSupervise())) return retourAuTravail()
    return ouvrirInternet(url)
  }
  // app Internet de WorkOS
  if (!url && fenetreInternet()?.isFocused()) return retourAuTravail()
  ouvrirFenetreInternet(url)
}

modules.push({
  nom: 'internet',
  demarrer() {
    gerer('dock:internet', (url?: string) => basculerInternet(url))
    gerer('internet:cote-a-cote', () => coteACote(dernierTravail))
    gerer('internet:retour', () => retourAuTravail())
    const r = reglages().raccourcis?.internet ?? 'Ctrl+Alt+Space'
    if (!globalShortcut.register(r.replace('Ctrl', 'CommandOrControl'), () => void basculerInternet())) console.warn('Raccourci Internet déjà pris :', r)
  },
  seconde() {
    const f = fenetreCourante()
    if (f?.hwnd && !estWorkOS(f) && !estNavigateur(f.exe, f.chemin)) dernierTravail = f.hwnd
  }
})
