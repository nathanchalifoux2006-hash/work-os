// Forcer la fermeture d'un logiciel bloqué (« Ne répond pas ») depuis la barre du bas : sa fenêtre ignore
// la fermeture normale, on arrête donc son processus (comme « Fin de tâche » du Gestionnaire des tâches).

import { execFile } from 'child_process'
import { fenetresDock } from './dock'
import { fermerFenetre } from './helper'

// jamais : WorkOS lui-même, l'Explorateur (toute l'interface de Windows) ni les processus du système
const INTOUCHABLES = /^(explorer|workos|electron|dwm|csrss|winlogon|lsass|svchost|services|smss|wininit|sihost|ctfmon|textinputhost|searchhost|startmenuexperiencehost|shellexperiencehost)\.exe$/i

export function peutForcer(hwnd: number) {
  const f = fenetresDock().find((x) => x.hwnd === hwnd)
  return !!f && f.pid > 0 && f.pid !== process.pid && !INTOUCHABLES.test(f.exe || '')
}

export async function forcerFermeture(hwnd: number) {
  const f = fenetresDock().find((x) => x.hwnd === hwnd)
  if (!f || !peutForcer(hwnd)) {
    // l'Explorateur et compagnie : seulement la fermeture normale de la fenêtre
    await fermerFenetre(hwnd).catch(() => {})
    return false
  }
  return new Promise<boolean>((ok) =>
    execFile('taskkill', ['/PID', String(f.pid), '/T', '/F'], { windowsHide: true }, (err) => ok(!err))
  )
}
