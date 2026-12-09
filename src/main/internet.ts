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
import { ouvrirDansNavigateurExterne } from './navigateurExterne'

const EXE_NAVIGATEURS: Record<string, RegExp> = { chrome: /^chrome\.exe$/i, edge: /^msedge\.exe$/i, brave: /^brave\.exe$/i }
const TOUS_NAVIGATEURS = /^(chrome|msedge|brave|firefox|opera)\.exe$/i

let dernierTravail = 0 // dernière fenêtre de travail (ni navigateur, ni WorkOS)

function estNavigateur(exe?: string) {
  return !!exe && TOUS_NAVIGATEURS.test(exe)
}

async function retourAuTravail() {
  const fenetres = await listerFenetres().catch(() => [])
  if (dernierTravail && fenetres.some((f: any) => f.hwnd === dernierTravail)) return allerA(dernierTravail)
  diffuser('ouvrir-onglet', 'accueil')
  montrerAccueil()
}

export async function basculerInternet(url?: string) {
  const f = fenetreCourante()
  const externe = reglages().navigateurExterne as string | undefined
  if (externe) {
    // déjà dans le navigateur (et rien de précis à ouvrir) : on retourne travailler
    if (!url && estNavigateur(f?.exe)) return retourAuTravail()
    const fenetres = await listerFenetres().catch(() => [])
    const nav = fenetres.find((w: any) => EXE_NAVIGATEURS[externe]?.test(w.exe ?? ''))
    if (nav && !url) return allerA(nav.hwnd)
    return ouvrirDansNavigateurExterne(url || 'https://www.google.com')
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
    if (f?.hwnd && !estWorkOS(f) && !estNavigateur(f.exe)) dernierTravail = f.hwnd
  }
})
