// Quand on lance un logiciel depuis WorkOS, sa fenêtre doit passer DEVANT WorkOS.
// Windows empêche souvent une nouvelle fenêtre de voler le premier plan à une fenêtre plein écran :
// on attend donc que la fenêtre du logiciel apparaisse, on la ramène devant et on réduit WorkOS.

import { listerFenetres, focusFenetre } from './helper'
import { exeVersLogiciel } from './detection'
import { fenetrePrincipale } from './fenetres'

let attente: NodeJS.Timeout | null = null

function fenetresDe(logicielId: string, liste: Awaited<ReturnType<typeof listerFenetres>>) {
  return liste.filter((f) => f?.exe && exeVersLogiciel(f.exe, f.chemin)?.id === logicielId)
}

/** Réduit WorkOS (il reste joignable par la barre WorkOS, la mini-barre et Ctrl+Maj+Espace). */
export function seRetirer() {
  const w = fenetrePrincipale
  if (!w || w.isDestroyed()) return
  if (w.isFullScreen() || w.isKiosk()) {
    // une fenêtre plein écran/kiosque ne se réduit pas toujours proprement : on la cache
    w.hide()
  } else w.minimize()
}

/**
 * Attend (jusqu'à 60 s) une fenêtre du logiciel : une nouvelle fenêtre, ou celle d'une instance déjà ouverte
 * (Photoshop, Spotify… n'ouvrent pas de 2e fenêtre). Puis la met au premier plan et réduit WorkOS.
 */
export async function mettreDevantQuandPret(logicielId: string | undefined) {
  if (!logicielId) return
  if (attente) clearInterval(attente)
  const avant = new Set(fenetresDe(logicielId, await listerFenetres()).map((f) => f.hwnd))
  const debut = Date.now()
  let deja = false
  attente = setInterval(async () => {
    if (deja) return
    const liste = fenetresDe(logicielId, await listerFenetres())
    const nouvelle = liste.find((f) => !avant.has(f.hwnd))
    // instance déjà ouverte : au bout de 2,5 s sans nouvelle fenêtre, on prend l'existante
    const cible = nouvelle ?? (Date.now() - debut > 2500 ? liste[0] : undefined)
    if (cible) {
      deja = true
      clearInterval(attente!)
      attente = null
      seRetirer()
      await new Promise((r) => setTimeout(r, 150))
      await focusFenetre(cible.hwnd)
      return
    }
    if (Date.now() - debut > 60_000) {
      clearInterval(attente!)
      attente = null
    }
  }, 700)
}

/** Revenir à une fenêtre déjà ouverte (rangée « Ouverts en ce moment », barre WorkOS). */
export async function allerA(hwnd: number) {
  seRetirer()
  await new Promise((r) => setTimeout(r, 120))
  return focusFenetre(hwnd)
}
