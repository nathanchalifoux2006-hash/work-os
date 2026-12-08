// Quand on lance un logiciel depuis WorkOS, sa fenêtre doit passer DEVANT WorkOS.
// WorkOS ne se cache plus : il reste le fond de l'écran (comme un vrai bureau), on ne voit donc jamais le bureau Windows.
// Windows empêche souvent une nouvelle fenêtre de voler le premier plan : on attend la fenêtre du logiciel
// et on la ramène devant. Les logiciels avec écran de démarrage (Photoshop, Unreal…) ouvrent d'abord un petit
// écran puis la vraie fenêtre : on suit les nouvelles fenêtres pendant 25 s pour ramener la vraie devant aussi.

import { listerFenetres, focusFenetre } from './helper'
import { exeVersLogiciel } from './detection'
import { diffuser } from './etat'

let attente: NodeJS.Timeout | null = null

function fenetresDe(logicielId: string, liste: Awaited<ReturnType<typeof listerFenetres>>) {
  return liste.filter((f) => f?.exe && exeVersLogiciel(f.exe, f.chemin, f.titre)?.id === logicielId)
}

/** Ancien comportement (réduire WorkOS) : gardé seulement pour la fenêtre IA détachée. */
export function seRetirer() {}

export async function mettreDevantQuandPret(logicielId: string | undefined) {
  if (!logicielId) return
  if (attente) clearInterval(attente)
  diffuser('lancement', { id: logicielId, etat: 'attente' })
  const existantes = fenetresDe(logicielId, await listerFenetres())
  const avant = new Set(existantes.map((f) => f.hwnd))
  const debut = Date.now()
  const misDevant = new Set<number>()
  let pret = false
  // Déjà ouvert (ex. la Calculatrice) : on le ramène devant tout de suite, sans écran « Ouverture de… ».
  // Si le logiciel ouvre quand même une nouvelle fenêtre, elle sera ramenée devant à son arrivée.
  if (existantes.length) {
    await focusFenetre(existantes[existantes.length - 1].hwnd)
    pret = true
    diffuser('lancement', { id: logicielId, etat: 'pret' })
  }
  attente = setInterval(async () => {
    const liste = fenetresDe(logicielId, await listerFenetres())
    const nouvelles = liste.filter((f) => !avant.has(f.hwnd) && !misDevant.has(f.hwnd))
    // instance déjà ouverte (Photoshop, Spotify… n'ouvrent pas de 2e fenêtre) : au bout de 2,5 s on prend l'existante
    const cible = nouvelles[nouvelles.length - 1] ?? (!pret && Date.now() - debut > 2500 ? liste[0] : undefined)
    if (cible) {
      misDevant.add(cible.hwnd)
      await focusFenetre(cible.hwnd)
      if (!pret) {
        pret = true
        diffuser('lancement', { id: logicielId, etat: 'pret' })
      }
    }
    const limite = pret ? (existantes.length ? 8_000 : 25_000) : 90_000
    if (Date.now() - debut > limite) {
      clearInterval(attente!)
      attente = null
      if (!pret) diffuser('lancement', { id: logicielId, etat: 'lent' })
    }
  }, 600)
}

/** Revenir à une fenêtre déjà ouverte (rangée « Ouverts en ce moment », barre WorkOS). */
export async function allerA(hwnd: number) {
  return focusFenetre(hwnd)
}
