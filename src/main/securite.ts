// Mot de passe de WorkOS.
// - Stocké uniquement sous forme de hash bcrypt (jamais en clair).
// - Code de secours généré au premier lancement, affiché une seule fois.
// - Après 5 erreurs : délai d'attente qui double à chaque nouvelle erreur (max 30 min).
// - Un bon mot de passe donne un « jeton » valable 3 minutes pour les actions protégées.

import bcrypt from 'bcryptjs'
import { randomBytes, randomInt } from 'crypto'
import { kvLire, kvEcrire, evenement } from './db'
import { reglages } from './reglages'
import { jourLocal } from './logique/score'
import type { InfoMotDePasse } from '../shared/types'

const COUT = 12
const DUREE_JETON = 3 * 60_000
const jetons = new Map<string, number>()

interface Stock {
  hash: string | null
  hashSecours: string | null
  tentatives: number
  bloqueJusqua: number
}

function stock(): Stock {
  return kvLire<Stock>('motDePasse', { hash: null, hashSecours: null, tentatives: 0, bloqueJusqua: 0 })
}
function sauver(s: Stock) {
  kvEcrire('motDePasse', s)
}

export function infosMotDePasse(): InfoMotDePasse {
  const s = stock()
  return { defini: !!s.hash, bloqueJusqua: s.bloqueJusqua, tentatives: s.tentatives }
}

export function genererCodeSecours(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // sans 0/O, 1/I
  const groupes: string[] = []
  for (let g = 0; g < 4; g++) {
    let s = ''
    for (let i = 0; i < 4; i++) s += alphabet[randomInt(alphabet.length)]
    groupes.push(s)
  }
  return groupes.join('-')
}

function normaliserCode(c: string) {
  return c.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function validerNouveauMotDePasse(mdp: string): string | null {
  if (typeof mdp !== 'string' || mdp.length < 6) return 'Au moins 6 caractères.'
  if (mdp.length > 72) return '72 caractères maximum.'
  return null
}

/** Premier lancement : choisir le mot de passe. Renvoie le code de secours (à noter sur papier). */
export function definirMotDePasse(mdp: string): { ok: boolean; codeSecours?: string; erreur?: string } {
  const s = stock()
  if (s.hash) return { ok: false, erreur: 'Un mot de passe existe déjà.' }
  const err = validerNouveauMotDePasse(mdp)
  if (err) return { ok: false, erreur: err }
  const code = genererCodeSecours()
  sauver({ hash: bcrypt.hashSync(mdp, COUT), hashSecours: bcrypt.hashSync(normaliserCode(code), COUT), tentatives: 0, bloqueJusqua: 0 })
  evenement(jourLocal(), 'mot-de-passe-defini')
  return { ok: true, codeSecours: code }
}

function delaiApresErreurs(tentatives: number): number {
  const seuil = reglages().tentativesAvantDelai ?? 5
  if (tentatives < seuil) return 0
  return Math.min(30 * 60_000, 30_000 * 2 ** (tentatives - seuil))
}

export function verifierMotDePasse(mdp: string): { ok: boolean; jeton?: string; bloqueJusqua: number; tentatives: number } {
  const s = stock()
  if (!s.hash) return { ok: true, jeton: creerJeton(), bloqueJusqua: 0, tentatives: 0 }
  if (Date.now() < s.bloqueJusqua) return { ok: false, bloqueJusqua: s.bloqueJusqua, tentatives: s.tentatives }
  if (typeof mdp === 'string' && bcrypt.compareSync(mdp, s.hash)) {
    sauver({ ...s, tentatives: 0, bloqueJusqua: 0 })
    return { ok: true, jeton: creerJeton(), bloqueJusqua: 0, tentatives: 0 }
  }
  const tentatives = s.tentatives + 1
  const delai = delaiApresErreurs(tentatives)
  const bloqueJusqua = delai ? Date.now() + delai : 0
  sauver({ ...s, tentatives, bloqueJusqua })
  evenement(jourLocal(), 'mot-de-passe-erreur', { tentatives })
  return { ok: false, bloqueJusqua, tentatives }
}

/** Réinitialisation avec le code de secours. Renvoie un nouveau code de secours. */
export function reinitialiserAvecCode(code: string, nouveau: string): { ok: boolean; codeSecours?: string; erreur?: string } {
  const s = stock()
  if (!s.hashSecours) return { ok: false, erreur: 'Aucun code de secours enregistré.' }
  if (Date.now() < s.bloqueJusqua) return { ok: false, erreur: 'Trop d’essais. Patiente un peu.' }
  if (!bcrypt.compareSync(normaliserCode(code || ''), s.hashSecours)) {
    const tentatives = s.tentatives + 1
    const delai = delaiApresErreurs(tentatives)
    sauver({ ...s, tentatives, bloqueJusqua: delai ? Date.now() + delai : 0 })
    return { ok: false, erreur: 'Code de secours incorrect.' }
  }
  const err = validerNouveauMotDePasse(nouveau)
  if (err) return { ok: false, erreur: err }
  const nouveauCode = genererCodeSecours()
  sauver({ hash: bcrypt.hashSync(nouveau, COUT), hashSecours: bcrypt.hashSync(normaliserCode(nouveauCode), COUT), tentatives: 0, bloqueJusqua: 0 })
  evenement(jourLocal(), 'mot-de-passe-reinitialise')
  return { ok: true, codeSecours: nouveauCode }
}

export function changerMotDePasse(jeton: string, nouveau: string): { ok: boolean; erreur?: string } {
  if (!jetonValide(jeton)) return { ok: false, erreur: 'Mot de passe requis.' }
  const err = validerNouveauMotDePasse(nouveau)
  if (err) return { ok: false, erreur: err }
  const s = stock()
  sauver({ ...s, hash: bcrypt.hashSync(nouveau, COUT) })
  return { ok: true }
}

function creerJeton(): string {
  const j = randomBytes(24).toString('hex')
  jetons.set(j, Date.now() + DUREE_JETON)
  return j
}

export function jetonValide(j: string | undefined | null): boolean {
  if (!stock().hash) return true // pas encore de mot de passe (premier lancement / développement)
  if (!j) return false
  const exp = jetons.get(j)
  if (!exp) return false
  if (Date.now() > exp) {
    jetons.delete(j)
    return false
  }
  return true
}

export function exigerJeton(j: string | undefined | null) {
  if (!jetonValide(j)) throw new Error('MOT_DE_PASSE_REQUIS')
}

/** Vérifie le code de secours sans le changer (sert à lever un verrou de session en cas d'urgence). */
export function verifierCodeSecours(code: string): boolean {
  const s = stock()
  if (!s.hashSecours || Date.now() < s.bloqueJusqua) return false
  const ok = bcrypt.compareSync(normaliserCode(code || ''), s.hashSecours)
  if (!ok) {
    const tentatives = s.tentatives + 1
    const delai = delaiApresErreurs(tentatives)
    sauver({ ...s, tentatives, bloqueJusqua: delai ? Date.now() + delai : 0 })
  }
  return ok
}
