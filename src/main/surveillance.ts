// Lit la fenêtre au premier plan chaque seconde et la partage (suivi du temps, mini-barre, filtre de nuit…).

import { powerMonitor } from 'electron'
import { fenetreActive, InfoFenetre } from './helper'
import { bus } from './etat'

let derniere: InfoFenetre | null = null
let enCours = false
let ecranVerrouille = false

export function fenetreCourante() {
  return derniere
}

export function inactifDepuis(): number {
  return powerMonitor.getSystemIdleTime()
}

export function estWorkOS(f: InfoFenetre | null) {
  if (!f) return false
  return f.pid === process.pid || /^(workos|electron)\.exe$/i.test(f.exe || '') || /WorkOS/.test(f.titre || '') && /electron|workos/i.test(f.chemin || '')
}

export async function sonderFenetre() {
  if (enCours || ecranVerrouille) return
  enCours = true
  try {
    const f = await fenetreActive()
    if (f && !(f as any).erreur) {
      const change = !derniere || derniere.hwnd !== f.hwnd || derniere.titre !== f.titre || derniere.pleinEcran !== f.pleinEcran
      derniere = f
      if (change) bus.emit('fenetre-active', f)
    }
  } finally {
    enCours = false
  }
}

export function definirEcranVerrouille(v: boolean) {
  ecranVerrouille = v
  if (v) derniere = null
}
