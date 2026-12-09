// Petit magasin d'état global de l'interface (sans bibliothèque externe).

import { useSyncExternalStore } from 'react'
import type { EtatPartage, InfoMotDePasse, ResultatScan, Reglages, FenetreOuverte, ObjectifSession } from '../../../shared/types'

export type Onglet = 'accueil' | 'projets' | 'stats' | 'tutos' | 'navigateur' | 'reglages' | 'fichiers' | 'moniteur'

export interface EtatUI {
  pret: boolean
  etat: EtatPartage | null
  scan: ResultatScan | null
  reglages: Reglages
  theme: any
  mdp: InfoMotDePasse
  modeDev: boolean
  verrouillage: boolean
  onglet: Onglet
  recherche: string
  categorie: string
  ouverts: FenetreOuverte[]
  sombre: boolean
  urlNavigateur: string | null
  iaOuvert: boolean
  dernierObjectif: ObjectifSession | null
  toast: { id: number; texte: string; type?: 'info' | 'succes' | 'erreur' } | null
  demandeMdp: { raison: string; resoudre: (jeton: string | null) => void } | null
  projetOuvert: number | null
  installations: Record<string, { ligne?: string; pourcent?: number; fini?: boolean; ok?: boolean; installe?: boolean }>
  aInstaller: string | null
  panneau: 'musique' | 'messages' | null
  ongletPanneau: Record<string, string>
  /** demande d'ouvrir le choix des applis d'un panneau (depuis les Réglages) */
  choisirApps?: 'musique' | 'messages' | null
  /** fenêtre « au début d'un Pomodoro » : demandée au 1er Pomodoro ('demarrer') ou depuis les Réglages */
  choixPomodoro?: 'demarrer' | 'reglages' | null
}

let etat: EtatUI = {
  pret: false,
  etat: null,
  scan: null,
  reglages: {},
  theme: {},
  mdp: { defini: false, bloqueJusqua: 0, tentatives: 0 },
  modeDev: true,
  verrouillage: false,
  onglet: 'accueil',
  recherche: '',
  categorie: '3d',
  ouverts: [],
  sombre: false,
  urlNavigateur: null,
  iaOuvert: false,
  dernierObjectif: null,
  toast: null,
  demandeMdp: null,
  projetOuvert: null,
  installations: {},
  aInstaller: null,
  panneau: null,
  ongletPanneau: {}
}

const abonnes = new Set<() => void>()

/** Tableau vide stable : un sélecteur ne doit jamais renvoyer un nouveau [] à chaque appel (boucle de rendu). */
export const VIDE: any[] = Object.freeze([]) as any
/** Objet vide stable pour les sélecteurs (un {} neuf à chaque lecture ferait boucler React) */
export const VIDE_OBJ: Record<string, any> = Object.freeze({}) as any

export function lire() {
  return etat
}

export function maj(p: Partial<EtatUI> | ((e: EtatUI) => Partial<EtatUI>)) {
  const partiel = typeof p === 'function' ? p(etat) : p
  etat = { ...etat, ...partiel }
  abonnes.forEach((f) => f())
}

export function useMagasin<T>(sel: (e: EtatUI) => T): T {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f)
      return () => abonnes.delete(f)
    },
    () => sel(etat)
  )
}

let idToast = 0
export function toast(texte: string, type: 'info' | 'succes' | 'erreur' = 'info') {
  const id = ++idToast
  maj({ toast: { id, texte, type } })
  setTimeout(() => {
    if (lire().toast?.id === id) maj({ toast: null })
  }, 3200)
}

/**
 * Demande le mot de passe et renvoie un jeton valable 3 minutes (null si annulé).
 * Si aucun mot de passe n'est encore défini, renvoie directement un jeton.
 */
let jetonCache: { j: string; exp: number } | null = null
export function demanderJeton(raison: string, frais = false): Promise<string | null> {
  if (!lire().mdp.defini) return Promise.resolve('libre')
  if (!frais && jetonCache && Date.now() < jetonCache.exp) return Promise.resolve(jetonCache.j)
  return new Promise((ok) =>
    maj({
      demandeMdp: {
        raison,
        resoudre: (j) => {
          if (j) jetonCache = { j, exp: Date.now() + 150_000 }
          maj({ demandeMdp: null })
          ok(j)
        }
      }
    })
  )
}

export function oublierJeton() {
  jetonCache = null
}

/** Ouvre le panneau Musique ou Messages, éventuellement sur un service précis. */
export function ouvrirPanneau(p: 'musique' | 'messages', service?: string) {
  // Une seule copie de Musique et Messages : la fenêtre flottante (par-dessus tout, même hors de WorkOS)
  window.workos.appeler('flottant:panneau', p, service).catch(() => maj((e) => ({ panneau: p, ongletPanneau: service ? { ...e.ongletPanneau, [p]: service } : e.ongletPanneau })))
}

export function ouvrirNavigateur(url: string) {
  // Navigateur externe choisi (Chrome, Edge, Brave), supervisé par WorkOS : tes mots de passe y sont gardés
  if ((etat.reglages as any)?.navigateurExterne) {
    window.workos.appeler('navexterne:ouvrir', url).catch(() => maj({ onglet: 'navigateur', urlNavigateur: url }))
    return
  }
  // L'app Internet de WorkOS : une vraie fenêtre à part (dans WorkOS en mode kiosque)
  window.workos.appeler('internet:ouvrir', url || undefined).catch(() => maj({ onglet: 'navigateur', urlNavigateur: url }))
}
