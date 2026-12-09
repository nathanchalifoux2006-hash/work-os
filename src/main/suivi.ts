// Phase 5 : suivi du temps. Chaque seconde : quelle fenêtre est au premier plan ? quel logiciel, quel projet, quel site ?
// Le compteur s'arrête après 5 min sans souris ni clavier (réglable). Tout reste dans data/suivi.db.

import { bd, ajouterTemps } from './db'
import { bus, etatPartage, noterDistraction } from './etat'
import { reglages } from './reglages'
import { fenetreCourante, inactifDepuis, estWorkOS } from './surveillance'
import { exeVersLogiciel } from './detection'
import { gerer } from './ipc'
import { modules } from './modules'
import { jourLocal } from './logique/score'
import { hoteDe } from './logique/domaines'
import { verdictConnu } from './analyseSites'
import { urlNavigateur } from './helper'
import { lireConfig } from './config'
import { classerVideo, estUrlVideo } from './logique/youtube'

// ---------- Sites visités dans n'importe quel navigateur (Chrome, Edge, Brave, Firefox…), même WorkOS quitté ----------
// L'adresse est lue dans la barre du navigateur (une seule fois par page : quand le titre de l'onglet change).
const NAVIGATEURS = /^(chrome|msedge|brave|firefox|opera|vivaldi)\.exe$/i
const adresses = new Map<string, string>() // « fenêtre|titre » → adresse
const enLecture = new Set<string>()

function siteDuNavigateur(f: { hwnd: number; titre: string }): { domaine: string; url: string } | null {
  const k = f.hwnd + '|' + f.titre
  const u = adresses.get(k)
  if (u === undefined && !enLecture.has(k)) {
    enLecture.add(k)
    urlNavigateur(f.hwnd)
      .then((v) => adresses.set(k, v || ''))
      .catch(() => adresses.set(k, ''))
      .finally(() => {
        enLecture.delete(k)
        if (adresses.size > 400) adresses.delete(adresses.keys().next().value!)
      })
  }
  if (!u || /\s/.test(u.trim())) return null
  const url = /^https?:/i.test(u) ? u : 'https://' + u
  const domaine = hoteDe(url)
  return domaine ? { domaine, url } : null
}

/** Travail ou divertissement ? (vidéo YouTube : tuto ou non, d'après son titre) */
function usageSite(domaine: string, url: string, titre: string): { categorie: string; creation: boolean } {
  if (estUrlVideo(url)) {
    const v = classerVideo({ url, titre: titre.replace(/\s[-–]\s(YouTube|Google Chrome|Microsoft.*Edge|Brave|Mozilla Firefox).*$/i, ''), description: '', categorie: '', chaine: '' }, lireConfig<any>('youtube'))
    if (v === 'tuto') return { categorie: 'tutos', creation: true }
    if (v === 'divertissement') return { categorie: 'divertissement', creation: false }
  }
  const u = verdictConnu(url)?.usage
  if (u === 'travail') return { categorie: 'web', creation: true }
  if (u === 'divertissement') return { categorie: 'divertissement', creation: false }
  return { categorie: /(^|\.)youtube\.com$/.test(domaine) ? 'divertissement' : 'web', creation: false }
}

let tampon = new Map<string, number>() // "type|cle" → secondes (écrit en base toutes les 15 s)
let jourTampon = jourLocal()
let siteActif: { domaine: string; ts: number } | null = null
let segment: { debut: number; fin: number; cle: string; categorie: string; creation: boolean } | null = null
let ecranVerrouille = false
let compteur = 0
export let secondesCreationJour = 0

function ajouter(type: string, cle: string, s = 1) {
  const k = type + '|' + cle
  tampon.set(k, (tampon.get(k) ?? 0) + s)
}

export function vider() {
  if (tampon.size === 0) return
  const entrees = [...tampon.entries()].map(([k, s]) => {
    const [type, ...rest] = k.split('|')
    return [type, rest.join('|'), s] as [string, string, number]
  })
  ajouterTemps(jourTampon, entrees)
  const sess = etatPartage().session
  const total = tampon.get('session|total') ?? 0
  if (sess && total) bd().prepare('UPDATE sessions SET secondes = secondes + ? WHERE id = ?').run(total, sess.id)
  tampon = new Map()
  jourTampon = jourLocal()
}

function fermerSegment() {
  if (!segment) return
  if (segment.fin - segment.debut >= 5000)
    bd().prepare('INSERT INTO segments (debut, fin, jour, cle, categorie, creation) VALUES (?, ?, ?, ?, ?, ?)').run(segment.debut, segment.fin, jourLocal(segment.debut), segment.cle, segment.categorie, segment.creation ? 1 : 0)
  segment = null
}

function noterSegment(cle: string, categorie: string, creation: boolean) {
  const t = Date.now()
  if (segment && segment.cle === cle && t - segment.fin < 5000) {
    segment.fin = t
    return
  }
  fermerSegment()
  segment = { debut: t - 1000, fin: t, cle, categorie, creation }
}

function tick() {
  if (ecranVerrouille) return
  if (jourLocal() !== jourTampon) {
    vider()
    secondesCreationJour = 0
  }
  const seuil = (reglages().inactiviteMinutes ?? 5) * 60
  if (inactifDepuis() >= seuil) {
    fermerSegment()
    return
  }
  const f = fenetreCourante()
  if (!f) return
  ajouter('session', 'total')
  let creation = false
  let cle = 'autre'
  let categorie = 'autre'

  if (estWorkOS(f)) {
    // Dans WorkOS : temps compté par site si le navigateur intégré est affiché (signalé toutes les 5 s)
    if (siteActif && Date.now() - siteActif.ts < 8000 && siteActif.domaine) {
      ajouter('site', siteActif.domaine)
      cle = 'site:' + siteActif.domaine
      // Un site classé divertissement ne compte pas comme du temps de création
      const divertissement = verdictConnu('https://' + siteActif.domaine)?.usage === 'divertissement'
      creation = !divertissement
      categorie = divertissement ? 'divertissement' : /youtube\.com$/.test(siteActif.domaine) ? 'tutos' : 'web'
    } else {
      cle = 'workos'
      categorie = 'workos'
    }
  } else if (NAVIGATEURS.test(f.exe || '') && siteDuNavigateur(f)) {
    // Navigateur hors de WorkOS : temps compté par site, classé travail ou divertissement
    const s = siteDuNavigateur(f)!
    ajouter('site', s.domaine)
    cle = 'site:' + s.domaine
    ;({ categorie, creation } = usageSite(s.domaine, s.url, f.titre || ''))
  } else {
    const l = exeVersLogiciel(f.exe, f.chemin, f.titre)
    if (l) {
      creation = true
      cle = l.id
      categorie = l.categories[0]
      ajouter('app', l.id)
      ajouter('categorie', l.categories[0])
    } else {
      cle = 'exe:' + (f.exe || '?').toLowerCase()
      ajouter('autre', (f.exe || '?').toLowerCase())
    }
  }

  if (creation) {
    ajouter('creation', 'total')
    secondesCreationJour++
    const p = etatPartage().projetActifId
    if (p) ajouter('projet', String(p))
    const h = new Date().getHours()
    if (h < 8) ajouter('moment', 'matin')
    if (secondesCreationJour % 60 === 0) bus.emit('minute-creation')
  } else {
    noterDistraction()
  }
  noterSegment(cle, categorie, creation)
}

export function enregistrerIpcSuivi() {
  gerer('navigateur:actif', (domaine: string) => {
    siteActif = { domaine: hoteDe('https://' + domaine) ?? domaine, ts: Date.now() }
  })
}

modules.push({
  nom: 'suivi',
  demarrer() {
    bd().exec(`CREATE TABLE IF NOT EXISTS segments (
      id INTEGER PRIMARY KEY AUTOINCREMENT, debut INTEGER NOT NULL, fin INTEGER NOT NULL, jour TEXT NOT NULL,
      cle TEXT NOT NULL, categorie TEXT NOT NULL, creation INTEGER NOT NULL DEFAULT 0
    ); CREATE INDEX IF NOT EXISTS idx_segments_jour ON segments(jour);`)
    const r = bd().prepare("SELECT COALESCE(SUM(secondes), 0) s FROM suivi WHERE jour = ? AND type = 'creation'").get(jourLocal()) as { s: number }
    secondesCreationJour = r.s
    enregistrerIpcSuivi()
  },
  seconde() {
    tick()
    if (++compteur % 15 === 0) vider()
  },
  verrouEcran(v) {
    ecranVerrouille = v
    if (v) {
      fermerSegment()
      vider()
    }
  },
  arreter() {
    fermerSegment()
    vider()
  }
})

export { fermerSegment }
