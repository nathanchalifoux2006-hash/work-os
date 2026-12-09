// Phase 5 : statistiques, score Focus, XP et niveaux, défi du jour, séries, badges, récap de session, export CSV.

import { BrowserWindow, Notification, dialog } from 'electron'
import { writeFileSync } from 'fs'
import { bd, kvLire, kvEcrire, evenement } from './db'
import { etatCartes } from './cartes'
import { carte as carteElan, NB_CARTES } from '../shared/cartes'
import { bus, diffuser, etatPartage } from './etat'
import { reglages } from './reglages'
import { gerer } from './ipc'
import { modules } from './modules'
import { resultatScan } from './detection'
import { vider, fermerSegment } from './suivi'
import { lireConfig } from './config'
import { scoreFocus, couleurScore, niveauDepuisXp, calculerSerie, jourLocal, jourPrecedent, XP } from './logique/score'
import type { Badge, Defi, Stats, RecapSession, Session } from '../shared/types'
import { projectionVie, anneesRestantes, estDistraction } from './logique/ecran'

const q = <T = any>(sql: string, ...a: any[]) => bd().prepare(sql).all(...a) as T[]
const q1 = <T = any>(sql: string, ...a: any[]) => bd().prepare(sql).get(...a) as T

function secondes(jour: string, type: string, cle?: string): number {
  return cle
    ? (q1<{ s: number }>('SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE jour = ? AND type = ? AND cle = ?', jour, type, cle)?.s ?? 0)
    : (q1<{ s: number }>('SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE jour = ? AND type = ?', jour, type)?.s ?? 0)
}

function pomodorosJour(jour: string, sansDistraction = false) {
  return q1<{ n: number }>(`SELECT COUNT(*) n FROM pomodoros WHERE jour = ? ${sansDistraction ? 'AND sans_distraction = 1' : ''}`, jour).n
}

function totalXp(depuis?: number) {
  return depuis ? q1<{ s: number }>('SELECT COALESCE(SUM(montant),0) s FROM xp WHERE ts >= ?', depuis).s : q1<{ s: number }>('SELECT COALESCE(SUM(montant),0) s FROM xp').s
}

export function score(jour = jourLocal()) {
  const r = reglages().scoreFocus ?? {}
  return scoreFocus(secondes(jour, 'creation'), secondes(jour, 'session'), pomodorosJour(jour), { bonusParPomodoro: r.bonusParPomodoro ?? 2, bonusMax: r.bonusMax ?? 10 })
}

function joursCreation(): Record<string, number> {
  const o: Record<string, number> = {}
  for (const r of q<{ jour: string; s: number }>("SELECT jour, SUM(secondes) s FROM suivi WHERE type = 'creation' GROUP BY jour")) o[r.jour] = r.s
  return o
}

function seuilSerie() {
  return (reglages().serieSeuilMinutes ?? 60) * 60
}

export function serie() {
  vider()
  const jours = joursCreation()
  // jours protégés par un gel de série : comptés comme validés
  for (const j of kvLire<string[]>('gelsUtilises', [])) jours[j] = Math.max(jours[j] ?? 0, seuilSerie())
  return calculerSerie(jours, jourLocal(), seuilSerie())
}

/** Rappel ou bonne nouvelle : capsule dans WorkOS, et notification Windows si WorkOS est derrière un logiciel. */
function notifier(d: { titre: string; texte: string }) {
  diffuser('notification', d)
  const principale = BrowserWindow.getAllWindows().find((w) => w.getTitle() === 'WorkOS' && !w.isDestroyed())
  if (!principale?.isFocused())
    try {
      new Notification({ title: d.titre, body: d.texte, silent: false }).show()
    } catch {
      /* ignore */
    }
}

// ---------------- Gels de série (comme Duolingo) ----------------
// Un jour manqué ne casse plus tout : chaque série de 7 jours rapporte un gel (2 au maximum), utilisé
// automatiquement si tu rates un jour. La recherche de Duolingo montre que cette souplesse fait revenir.
export function gelsDisponibles() {
  return kvLire<number>('gelsDispo', 0)
}

function majGels() {
  const jour = jourLocal()
  if (kvLire<string>('gelsVerifie', '') === jour) return
  kvEcrire('gelsVerifie', jour)
  const hier = jourPrecedent(jour)
  const avantHier = jourPrecedent(hier)
  const jours = joursCreation()
  const gels = kvLire<string[]>('gelsUtilises', [])
  const valide = (j: string) => (jours[j] ?? 0) >= seuilSerie() || gels.includes(j)
  // hier raté alors que la série tenait avant-hier : on utilise un gel
  if (!valide(hier) && valide(avantHier) && gelsDisponibles() > 0) {
    kvEcrire('gelsUtilises', [...gels, hier].slice(-30))
    kvEcrire('gelsDispo', gelsDisponibles() - 1)
    evenement(jour, 'gel-utilise', { jour: hier })
    setTimeout(() => notifier({ titre: 'Gel de série utilisé ❄️', texte: 'Tu as manqué hier, mais ta série est sauvée. Reprends aujourd’hui !' }), 6000)
  }
}

function gagnerGel() {
  const s = serie().serie
  const palier = Math.floor(s / 7)
  if (palier > kvLire<number>('gelsPalier', 0)) {
    kvEcrire('gelsPalier', palier)
    if (gelsDisponibles() < 2) {
      kvEcrire('gelsDispo', gelsDisponibles() + 1)
      notifier({ titre: 'Gel de série gagné ❄️', texte: `${s} jours d’affilée ! Si tu rates un jour, ta série sera protégée.` })
    }
  } else if (s === 0) kvEcrire('gelsPalier', 0)
}

// ---------------- Rappel du soir ----------------
let rappelFait = ''
function rappelSerie() {
  const r = reglages()
  if (r.rappelSerie === false) return
  const [h, m] = String(r.rappelSerieHeure ?? '19:00').split(':').map(Number)
  const d = new Date()
  const jour = jourLocal()
  if (rappelFait === jour || d.getHours() * 60 + d.getMinutes() < h * 60 + (m || 0)) return
  rappelFait = jour
  const reste = Math.ceil((seuilSerie() - secondes(jour, 'creation')) / 60)
  if (reste <= 0) return
  const s = serie().serie
  notifier({ titre: s > 0 ? `Ta série de ${s} jour${s > 1 ? 's' : ''} t’attend 🔥` : 'Lance ta série aujourd’hui 🔥', texte: `Encore ${reste} min de création pour valider ta journée.` })
}

// ---------------- XP et niveaux ----------------
export function ajouterXp(montant: number, raison: string) {
  if (montant <= 0) return
  const avant = niveauDepuisXp(totalXp())
  bd().prepare('INSERT INTO xp (ts, jour, montant, raison) VALUES (?, ?, ?, ?)').run(Date.now(), jourLocal(), montant, raison)
  const apres = niveauDepuisXp(totalXp())
  diffuser('xp', { montant, raison })
  if (apres.niveau > avant.niveau) {
    evenement(jourLocal(), 'niveau', apres)
    diffuser('niveau', apres)
  }
}

/** Retire de l'XP (appli de distraction gardée malgré l'alerte). Jamais en dessous de zéro au total. */
export function retirerXp(montant: number, raison: string) {
  const m = Math.min(Math.max(0, Math.round(montant)), totalXp())
  if (!m) return 0
  bd().prepare('INSERT INTO xp (ts, jour, montant, raison) VALUES (?, ?, ?, ?)').run(Date.now(), jourLocal(), -m, raison)
  diffuser('xp-perdue', { montant: m, raison })
  return m
}

// ---------------- Défis du jour ----------------
// 1 défi général + jusqu'à 2 défis tirés de TES projets (tâches à cocher, section à finir, échéance proche…).
interface ModeleDefi {
  id: string
  texte: (o: number) => string
  xp: number
  objectif: (moyenne: number) => number
  mesure: (jour: string) => number
}

const DEFIS: ModeleDefi[] = [
  { id: 'pomodoros-calmes', texte: (o) => `${o} pomodoros sans distraction`, xp: 150, objectif: (m) => (m > 7200 ? 4 : 3), mesure: (j) => pomodorosJour(j, true) },
  { id: 'creation', texte: (o) => `${Math.round(o / 360) / 10} h de création`, xp: 120, objectif: (m) => Math.min(4 * 3600, Math.max(1800, Math.round((m * 1.15) / 900) * 900 || 3600)), mesure: (j) => secondes(j, 'creation') },
  { id: 'taches', texte: (o) => `Cocher ${o} tâches de tes projets`, xp: 100, objectif: () => 3, mesure: (j) => q1<{ n: number }>('SELECT COUNT(*) n FROM taches WHERE fait = 1 AND fait_ts >= ?', debutJour(j)).n },
  { id: 'pomodoros', texte: (o) => `Terminer ${o} pomodoros`, xp: 130, objectif: (m) => (m > 3 * 3600 ? 5 : 4), mesure: (j) => pomodorosJour(j) },
  { id: 'focus', texte: () => `Score Focus de 75 % avec au moins 1 h de création`, xp: 150, objectif: () => 100, mesure: (j) => Math.round(Math.min(1, score(j) / 75) * Math.min(1, secondes(j, 'creation') / 3600) * 100) }
]

interface DefiChoisi {
  id: string
  texte: string
  xp: number
  objectif: number
  type: string
  projetId?: number
  sectionId?: number
  tacheId?: number
  depart?: number
}

function debutJour(j: string) {
  const [a, m, d] = j.split('-').map(Number)
  return new Date(a, m - 1, d).getTime()
}

function moyenneCreation7j() {
  let total = 0
  let j = jourLocal()
  for (let i = 0; i < 7; i++) {
    j = jourPrecedent(j)
    total += secondes(j, 'creation')
  }
  return total / 7
}

/** Défis adaptés aux projets en cours (projets récemment lancés ou choisis en premier). */
function defisProjets(jour: string, graine: number): DefiChoisi[] {
  const projets = q<{ id: number; nom: string }>(
    "SELECT p.id, p.nom FROM projets p LEFT JOIN (SELECT CAST(json_extract(detail, '$.id') AS INTEGER) pid, MAX(ts) ts FROM evenements WHERE type = 'projet-lance' GROUP BY pid) l ON l.pid = p.id WHERE p.archive = 0 ORDER BY COALESCE(l.ts, p.cree) DESC LIMIT 4"
  )
  const options: DefiChoisi[] = []
  for (const p of projets) {
    const restantes = q<{ id: number; texte: string; echeance: string | null; section: number; snom: string }>(
      'SELECT t.id, t.texte, t.echeance, s.id section, s.nom snom FROM taches t JOIN sections s ON s.id = t.section_id WHERE s.projet_id = ? AND t.fait = 0 ORDER BY t.echeance IS NULL, t.echeance, t.ordre',
      p.id
    )
    if (restantes.length >= 2) options.push({ id: `projet-taches-${p.id}`, type: 'projet-taches', projetId: p.id, objectif: 2, xp: 120, texte: `Cocher 2 tâches de « ${p.nom} »` })
    const proche = restantes.find((t) => t.echeance && new Date(t.echeance + 'T23:59').getTime() - Date.now() < 7 * 86400_000)
    if (proche) options.push({ id: `tache-${proche.id}`, type: 'tache', tacheId: proche.id, objectif: 1, xp: 150, texte: `Avancer « ${proche.texte} » (pour le ${new Date(proche.echeance + 'T12:00').toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })})` })
    const parSection = new Map<number, { nom: string; n: number }>()
    for (const t of restantes) parSection.set(t.section, { nom: t.snom, n: (parSection.get(t.section)?.n ?? 0) + 1 })
    for (const [sid, sec] of parSection)
      if (sec.n >= 1 && sec.n <= 3) {
        const total = q1<{ n: number }>('SELECT COUNT(*) n FROM taches WHERE section_id = ?', sid).n
        if (total >= 2) options.push({ id: `section-${sid}`, type: 'section', sectionId: sid, objectif: total, xp: 200, texte: `Terminer la section « ${sec.nom} » de « ${p.nom} »` })
      }
    options.push({ id: `projet-temps-${p.id}`, type: 'projet-temps', projetId: p.id, objectif: 45 * 60, xp: 100, texte: `Passer 45 min sur « ${p.nom} »` })
    if (restantes.length < 3) options.push({ id: `projet-planifier-${p.id}`, type: 'projet-planifier', projetId: p.id, objectif: 3, xp: 60, texte: `Ajouter 3 nouvelles tâches à « ${p.nom} » pour préparer la suite` })
  }
  // tirage stable dans la journée, sans deux défis du même type
  const choisis: DefiChoisi[] = []
  const melange = options.map((o, i) => ({ o, k: ((graine * 9301 + i * 49297) % 233280) / 233280 })).sort((a, b) => a.k - b.k)
  for (const { o } of melange) if (choisis.length < 2 && !choisis.some((c) => c.type === o.type || c.projetId === o.projetId && o.projetId !== undefined)) choisis.push(o)
  return choisis
}

function mesurer(d: DefiChoisi, jour: string): number {
  const debut = debutJour(jour)
  switch (d.type) {
    case 'general':
      return DEFIS.find((x) => x.id === d.id)?.mesure(jour) ?? 0
    case 'projet-taches':
      return q1<{ n: number }>('SELECT COUNT(*) n FROM taches t JOIN sections s ON s.id = t.section_id WHERE s.projet_id = ? AND t.fait = 1 AND t.fait_ts >= ?', d.projetId, debut).n
    case 'tache':
      return q1<{ f: number }>('SELECT fait f FROM taches WHERE id = ?', d.tacheId)?.f ?? 0
    case 'section':
      return q1<{ n: number }>('SELECT COUNT(*) n FROM taches WHERE section_id = ? AND fait = 1', d.sectionId).n
    case 'projet-temps':
      return secondes(jour, 'projet', String(d.projetId))
    case 'projet-planifier':
      return q1<{ n: number }>('SELECT COUNT(*) n FROM taches t JOIN sections s ON s.id = t.section_id WHERE s.projet_id = ? AND t.cree_ts >= ?', d.projetId, debut).n
  }
  return 0
}

function defisChoisis(jour: string): DefiChoisi[] {
  let c = kvLire<{ jour: string; liste: DefiChoisi[] } | null>('defis', null)
  if (!c || c.jour !== jour) {
    const n = Number(jour.replace(/-/g, ''))
    const m = DEFIS[(n * 7 + 3) % DEFIS.length]
    const general: DefiChoisi = { id: m.id, type: 'general', objectif: m.objectif(moyenneCreation7j()), xp: m.xp, texte: '' }
    general.texte = m.texte(general.objectif)
    c = { jour, liste: [general, ...defisProjets(jour, n)] }
    kvEcrire('defis', c)
  } else if (c.liste.length === 1) {
    // pas encore de défi de projet aujourd'hui (aucun projet au démarrage) : on en ajoute si possible
    const ajout = defisProjets(jour, Number(jour.replace(/-/g, '')))
    if (ajout.length) {
      c = { jour, liste: [...c.liste, ...ajout] }
      kvEcrire('defis', c)
    }
  }
  return c.liste
}

export function defisDuJour(jour = jourLocal()): Defi[] {
  const reussis = new Set(kvLire<string[]>('defisReussisIds', []))
  return defisChoisis(jour).map((d) => {
    const p = mesurer(d, jour)
    return { id: d.id, texte: d.texte, xp: d.xp, progression: Math.min(p, d.objectif), objectif: d.objectif, reussi: reussis.has(`${jour}:${d.id}`), projet: d.type !== 'general' }
  })
}

export function defiDuJour(jour = jourLocal()): Defi {
  return defisDuJour(jour)[0]
}

function nbDefisReussis() {
  return kvLire<string[]>('defisReussisIds', []).length + kvLire<string[]>('defisReussis', []).length
}

function verifierDefi() {
  const jour = jourLocal()
  const ids = kvLire<string[]>('defisReussisIds', [])
  for (const d of defisDuJour(jour)) {
    if (d.reussi || d.progression < d.objectif) continue
    ids.push(`${jour}:${d.id}`)
    kvEcrire('defisReussisIds', ids)
    ajouterXp(d.xp, 'Défi du jour : ' + d.texte)
    evenement(jour, 'defi-reussi', d)
    diffuser('defi-reussi', { ...d, reussi: true })
  }
}

// ---------------- Trophées ----------------
// Rareté : commun, rare, épique, légendaire. Les trophées « secrets » ne disent pas comment les obtenir.
type Rarete = 'commun' | 'rare' | 'epique' | 'legendaire'
interface ModeleTrophee {
  id: string
  nom: string
  description: string
  icone: string
  rarete: Rarete
  secret?: boolean
  /** progression de 0 à 1 (1 = obtenu) */
  test: () => number
}

const XP_RARETE: Record<Rarete, number> = { commun: 50, rare: 120, epique: 300, legendaire: 800 }
const r = (v: number, but: number) => Math.min(1, v / but)
const appSecondes = (id: string) => q1<{ s: number }>("SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE type = 'app' AND cle = ?", id).s
const creationTotale = () => q1<{ s: number }>("SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE type = 'creation'").s
const pomosTotal = () => q1<{ n: number }>('SELECT COUNT(*) n FROM pomodoros').n
const pomosMaxJour = () => q1<{ m: number }>('SELECT COALESCE(MAX(n),0) m FROM (SELECT COUNT(*) n FROM pomodoros GROUP BY jour)').m
const tachesFaites = () => q1<{ n: number }>('SELECT COUNT(*) n FROM taches WHERE fait = 1').n
const objectifsAtteints = () => q1<{ n: number }>("SELECT COUNT(*) n FROM sessions WHERE resultat = 'oui'").n
const tutosSec = () => q1<{ s: number }>('SELECT COALESCE(SUM(secondes),0) s FROM tutos').s
const creationMaxJour = () => q1<{ m: number }>("SELECT COALESCE(MAX(s),0) m FROM (SELECT SUM(secondes) s FROM suivi WHERE type = 'creation' GROUP BY jour)").m
const appsDistinctesJour = () => q1<{ m: number }>("SELECT COALESCE(MAX(n),0) m FROM (SELECT COUNT(DISTINCT cle) n FROM suivi WHERE type = 'app' AND secondes >= 300 GROUP BY jour)").m
const appsDistinctes = () => q1<{ n: number }>("SELECT COUNT(*) n FROM (SELECT cle FROM suivi WHERE type = 'app' GROUP BY cle HAVING SUM(secondes) >= 300)").n
const categoriesDistinctes = () => q1<{ n: number }>("SELECT COUNT(*) n FROM (SELECT cle FROM suivi WHERE type = 'categorie' GROUP BY cle HAVING SUM(secondes) >= 1800)").n
const niveauActuel = () => niveauDepuisXp(totalXp()).niveau
const cartesPossedees = () => Object.keys(etatCartes().collection).map(Number).filter((n) => etatCartes().collection[n] > 0)
const cartesDifferentes = () => cartesPossedees().length
const nbTrophees = () => q1<{ n: number }>('SELECT COUNT(*) n FROM badges').n

/** Semaine parfaite : 7 jours d'affilée avec au moins 2 h de création et un score Focus de 80 %. */
function semaineParfaite(): number {
  const jours = q<{ jour: string }>("SELECT jour FROM suivi WHERE type = 'creation' GROUP BY jour HAVING SUM(secondes) >= 7200 ORDER BY jour").map((x) => x.jour)
  let meilleur = 0
  let suite = 0
  let prec: string | null = null
  for (const j of jours) {
    const ok = score(j) >= 80
    suite = ok && prec && jourPrecedent(j) === prec ? suite + 1 : ok ? 1 : 0
    meilleur = Math.max(meilleur, suite)
    prec = j
  }
  return r(meilleur, 7)
}

/** Résilience : atteindre son objectif le jour même d'une pénalité YouTube. */
function resilience(): number {
  return q1<{ n: number }>("SELECT COUNT(*) n FROM sessions s WHERE s.resultat = 'oui' AND EXISTS (SELECT 1 FROM evenements e WHERE e.type = 'youtube-penalite' AND e.ts BETWEEN s.debut - 43200000 AND COALESCE(s.fin, s.debut))").n > 0 ? 1 : 0
}

const TROPHEES: ModeleTrophee[] = [
  // --- Communs ---
  { id: 'premiere-session', nom: 'Premier pas', description: 'Commencer ta première session', icone: 'cible', rarete: 'commun', test: () => r(q1('SELECT COUNT(*) n FROM sessions').n, 1) },
  { id: 'premier-pomodoro', nom: 'Tomate', description: 'Terminer ton premier pomodoro', icone: 'horloge', rarete: 'commun', test: () => r(pomosTotal(), 1) },
  { id: 'premier-projet', nom: 'Chef de projet', description: 'Créer ton premier projet', icone: 'dossier', rarete: 'commun', test: () => r(q1('SELECT COUNT(*) n FROM projets').n, 1) },
  { id: 'premiere-tache', nom: 'Première coche', description: 'Cocher ta première tâche', icone: 'coche', rarete: 'commun', test: () => r(tachesFaites(), 1) },
  { id: 'premiere-heure', nom: 'Échauffement', description: '1 h de création au total', icone: 'eclair', rarete: 'commun', test: () => r(creationTotale(), 3600) },
  { id: 'premier-tuto', nom: 'Curieux', description: '10 min de tutos regardés', icone: 'youtube', rarete: 'commun', test: () => r(tutosSec(), 600) },
  { id: 'serie-3', nom: 'Lancé', description: 'Série de 3 jours', icone: 'flamme', rarete: 'commun', test: () => r(serieCache.record, 3) },
  { id: 'objectif-atteint', nom: 'Dans le mille', description: 'Atteindre l’objectif d’une session', icone: 'cible', rarete: 'commun', test: () => r(objectifsAtteints(), 1) },
  { id: 'premier-defi', nom: 'Défi relevé', description: 'Réussir un défi du jour', icone: 'etincelle', rarete: 'commun', test: () => r(nbDefisReussis(), 1) },
  { id: 'pomodoros-5', nom: 'Petit potager', description: '5 pomodoros au total', icone: 'horloge', rarete: 'commun', test: () => r(pomosTotal(), 5) },
  { id: 'explorateur', nom: 'Explorateur', description: 'Utiliser 3 logiciels différents', icone: 'calques', rarete: 'commun', test: () => r(appsDistinctes(), 3) },
  { id: 'heures-10', nom: 'Apprenti assidu', description: '10 h de création', icone: 'trophee', rarete: 'commun', test: () => r(creationTotale(), 36000) },
  { id: 'niveau-3', nom: 'Bricoleur', description: 'Atteindre le niveau 3', icone: 'etincelle', rarete: 'commun', test: () => r(niveauActuel(), 3) },
  { id: 'musique-1h', nom: 'Première face', description: '1 h de musique en créant', icone: 'note', rarete: 'commun', test: () => r(kvLire<number>('musiqueSecondes', 0), 3600) },
  { id: 'musique-2h', nom: 'Étiquette colorée', description: '2 h de musique : ton vinyle prend des couleurs', icone: 'note', rarete: 'commun', test: () => r(kvLire<number>('musiqueSecondes', 0), 2 * 3600) },
  // --- Rares ---
  { id: 'heure-unreal', nom: 'Architecte irréel', description: '1 h sur Unreal Engine', icone: 'manette', rarete: 'rare', test: () => r(appSecondes('unreal'), 3600) },
  { id: 'heure-uefn', nom: 'Bâtisseur d’îles', description: '1 h sur UEFN', icone: 'manette', rarete: 'rare', test: () => r(appSecondes('uefn'), 3600) },
  { id: 'heure-blender', nom: 'Sculpteur', description: '1 h sur Blender', icone: 'cube', rarete: 'rare', test: () => r(appSecondes('blender'), 3600) },
  { id: 'heure-photoshop', nom: 'Retoucheur', description: '1 h sur Photoshop', icone: 'plume', rarete: 'rare', test: () => r(appSecondes('photoshop'), 3600) },
  { id: 'heure-montage', nom: 'Monteur', description: '1 h sur DaVinci Resolve ou Premiere Pro', icone: 'video', rarete: 'rare', test: () => r(appSecondes('resolve') + appSecondes('premiere'), 3600) },
  { id: 'pomodoros-10-jour', nom: 'Marathon', description: '10 pomodoros dans une journée', icone: 'eclair', rarete: 'rare', test: () => r(pomosMaxJour(), 10) },
  { id: 'serie-7', nom: 'Semaine en feu', description: 'Série de 7 jours', icone: 'flamme', rarete: 'rare', test: () => r(serieCache.record, 7) },
  { id: 'taches-50', nom: 'Coche-tout', description: 'Cocher 50 tâches', icone: 'coche', rarete: 'rare', test: () => r(tachesFaites(), 50) },
  { id: 'projet-termine', nom: 'Mission accomplie', description: 'Finir un projet à 100 %', icone: 'coche', rarete: 'rare', test: () => r(kvLire<number[]>('projetsTermines', []).length, 1) },
  { id: 'tutos-5h', nom: 'Élève studieux', description: '5 h de tutos regardés', icone: 'youtube', rarete: 'rare', test: () => r(tutosSec(), 5 * 3600) },
  { id: 'touche-a-tout', nom: 'Touche-à-tout', description: '5 logiciels différents dans une journée', icone: 'calques', rarete: 'rare', test: () => r(appsDistinctesJour(), 5) },
  { id: 'leve-tot', nom: 'Lève-tôt', description: '30 min de création avant 8 h', icone: 'soleil', rarete: 'rare', test: () => r(q1("SELECT COALESCE(MAX(secondes),0) m FROM suivi WHERE type = 'moment' AND cle = 'matin'").m, 1800) },
  { id: 'defis-10', nom: 'Chasseur de défis', description: 'Réussir 10 défis du jour', icone: 'etincelle', rarete: 'rare', test: () => r(nbDefisReussis(), 10) },
  { id: 'objectifs-10', nom: 'Tireur d’élite', description: 'Atteindre 10 objectifs de session', icone: 'cible', rarete: 'rare', test: () => r(objectifsAtteints(), 10) },
  { id: 'heures-50', nom: 'Artisan', description: '50 h de création', icone: 'trophee', rarete: 'rare', test: () => r(creationTotale(), 50 * 3600) },
  { id: 'niveau-6', nom: 'Créateur', description: 'Atteindre le niveau 6', icone: 'etincelle', rarete: 'rare', test: () => r(niveauActuel(), 6) },
  { id: 'musique-10h', nom: 'Vinyle translucide', description: '10 h de musique écoutée', icone: 'note', rarete: 'rare', test: () => r(kvLire<number>('musiqueSecondes', 0), 10 * 3600) },
  // --- Épiques ---
  { id: 'serie-30', nom: 'Inarrêtable', description: 'Série de 30 jours', icone: 'flamme', rarete: 'epique', test: () => r(serieCache.record, 30) },
  { id: 'heures-100', nom: 'Centurion', description: '100 h de création', icone: 'trophee', rarete: 'epique', test: () => r(creationTotale(), 100 * 3600) },
  { id: 'pomodoros-100', nom: 'Potager géant', description: '100 pomodoros au total', icone: 'horloge', rarete: 'epique', test: () => r(pomosTotal(), 100) },
  { id: 'taches-250', nom: 'Machine à cocher', description: 'Cocher 250 tâches', icone: 'coche', rarete: 'epique', test: () => r(tachesFaites(), 250) },
  { id: 'projets-5', nom: 'Producteur', description: 'Finir 5 projets à 100 %', icone: 'dossier', rarete: 'epique', test: () => r(kvLire<number[]>('projetsTermines', []).length, 5) },
  { id: 'unreal-50h', nom: 'Maître de l’irréel', description: '50 h sur Unreal Engine', icone: 'manette', rarete: 'epique', test: () => r(appSecondes('unreal'), 50 * 3600) },
  { id: 'uefn-50h', nom: 'Seigneur des îles', description: '50 h sur UEFN', icone: 'manette', rarete: 'epique', test: () => r(appSecondes('uefn'), 50 * 3600) },
  { id: 'blender-50h', nom: 'Maître sculpteur', description: '50 h sur Blender', icone: 'cube', rarete: 'epique', test: () => r(appSecondes('blender'), 50 * 3600) },
  { id: 'defis-30', nom: 'Collectionneur de défis', description: 'Réussir 30 défis du jour', icone: 'etincelle', rarete: 'epique', test: () => r(nbDefisReussis(), 30) },
  { id: 'focus-90', nom: 'Laser', description: 'Score Focus de 90 % sur une journée d’au moins 2 h', icone: 'eclair', rarete: 'epique', test: () => r(focusMax, 90) },
  { id: 'journee-6h', nom: 'Journée marathon', description: '6 h de création en une journée', icone: 'soleil', rarete: 'epique', test: () => r(creationMaxJour(), 6 * 3600) },
  { id: 'niveau-10', nom: 'Maître artisan', description: 'Atteindre le niveau 10', icone: 'trophee', rarete: 'epique', test: () => r(niveauActuel(), 10) },
  { id: 'tutos-50h', nom: 'Bibliothèque vivante', description: '50 h de tutos regardés', icone: 'youtube', rarete: 'epique', test: () => r(tutosSec(), 50 * 3600) },
  { id: 'musique-30h', nom: 'Disque d’or', description: '30 h de musique : ton vinyle devient or', icone: 'note', rarete: 'epique', test: () => r(kvLire<number>('musiqueSecondes', 0), 30 * 3600) },
  { id: 'musique-75h', nom: 'Holographique', description: '75 h de musique écoutée', icone: 'note', rarete: 'epique', test: () => r(kvLire<number>('musiqueSecondes', 0), 75 * 3600) },
  // --- Légendaires ---
  { id: 'heures-500', nom: 'Légende de l’atelier', description: '500 h de création', icone: 'trophee', rarete: 'legendaire', test: () => r(creationTotale(), 500 * 3600) },
  { id: 'serie-100', nom: 'Centenaire', description: 'Série de 100 jours', icone: 'flamme', rarete: 'legendaire', test: () => r(serieCache.record, 100) },
  { id: 'pomodoros-500', nom: 'Empire de la tomate', description: '500 pomodoros', icone: 'horloge', rarete: 'legendaire', test: () => r(pomosTotal(), 500) },
  { id: 'niveau-20', nom: 'Légende', description: 'Atteindre le niveau 20', icone: 'etincelle', rarete: 'legendaire', test: () => r(niveauActuel(), 20) },
  { id: 'musique-150h', nom: 'Disque en feu', description: '150 h de musique : ton vinyle prend feu', icone: 'note', rarete: 'legendaire', test: () => r(kvLire<number>('musiqueSecondes', 0), 150 * 3600) },
  // --- Cartes Élan ---
  { id: 'cartes-premier', nom: 'Premier booster', description: 'Ouvrir ton premier booster de cartes', icone: 'etincelle', rarete: 'commun', test: () => r(etatCartes().ouverts, 1) },
  { id: 'cartes-25', nom: 'Collectionneur', description: '25 cartes différentes', icone: 'calques', rarete: 'commun', test: () => r(cartesDifferentes(), 25) },
  { id: 'cartes-60', nom: 'Archiviste', description: '60 cartes différentes', icone: 'calques', rarete: 'rare', test: () => r(cartesDifferentes(), 60) },
  { id: 'cartes-eclat', nom: 'Éclat', description: 'Ouvrir un booster brillant', icone: 'etincelle', rarete: 'rare', test: () => r(etatCartes().brillantsOuverts, 1) },
  { id: 'cartes-100', nom: 'Conservateur', description: '100 cartes différentes', icone: 'calques', rarete: 'epique', test: () => r(cartesDifferentes(), 100) },
  { id: 'cartes-mythique', nom: 'Première Mythique', description: 'Trouver une carte Mythique', icone: 'etincelle', rarete: 'epique', test: () => (cartesPossedees().some((n) => carteElan(n)?.r === 'M') ? 1 : 0) },
  { id: 'cartes-couronne', nom: 'Couronné', description: 'Trouver une carte Couronne', icone: 'trophee', rarete: 'legendaire', secret: true, test: () => (cartesPossedees().some((n) => carteElan(n)?.r === 'K') ? 1 : 0) },
  { id: 'cartes-toutes', nom: 'Grand maître', description: `Les ${NB_CARTES} cartes Élan`, icone: 'trophee', rarete: 'legendaire', test: () => r(cartesDifferentes(), NB_CARTES) },
  // --- Secrets (la condition n'est jamais affichée avant de les obtenir) ---
  { id: 'semaine-parfaite', nom: 'Semaine parfaite', description: '7 jours d’affilée avec 2 h de création et 80 % de focus', icone: 'etincelle', rarete: 'legendaire', secret: true, test: semaineParfaite },
  { id: 'polymathe', nom: 'Polymathe', description: '30 min dans 10 catégories de logiciels différentes', icone: 'calques', rarete: 'legendaire', secret: true, test: () => r(categoriesDistinctes(), 10) },
  { id: 'resilience', nom: 'Phénix', description: 'Atteindre ton objectif le jour même d’une pénalité YouTube', icone: 'flamme', rarete: 'epique', secret: true, test: resilience },
  { id: 'mille-heures', nom: 'Au-delà du temps', description: '1000 h de création', icone: 'horloge', rarete: 'legendaire', secret: true, test: () => r(creationTotale(), 1000 * 3600) },
  { id: 'collectionneur', nom: 'Vitrine pleine', description: 'Obtenir 40 trophées', icone: 'trophee', rarete: 'legendaire', secret: true, test: () => r(nbTrophees(), 40) },
  { id: 'curieux', nom: 'Curiosité légendaire', description: 'Cliquer 20 fois de suite sur le logo WorkOS', icone: 'etincelle', rarete: 'legendaire', secret: true, test: () => r(kvLire<number>('logoClics', 0), 20) }
]

let serieCache = { serie: 0, record: 0 }
let focusMax = 0

export function verifierBadges() {
  serieCache = serie()
  const jour = jourLocal()
  if (secondes(jour, 'creation') >= 7200) focusMax = Math.max(focusMax, score(jour))
  const obtenus = new Set(q<{ id: string }>('SELECT id FROM badges').map((b) => b.id))
  for (const b of TROPHEES) {
    if (obtenus.has(b.id)) continue
    let p = 0
    try {
      p = b.test()
    } catch {
      p = 0
    }
    if (p >= 1) {
      bd().prepare('INSERT OR IGNORE INTO badges (id, ts) VALUES (?, ?)').run(b.id, Date.now())
      evenement(jour, 'badge', { id: b.id })
      ajouterXp(XP_RARETE[b.rarete], `Trophée ${b.rarete} : ${b.nom}`)
      diffuser('badge', { id: b.id, nom: b.nom, description: b.description, icone: b.icone, rarete: b.rarete, secret: !!b.secret })
    }
  }
}

function listeBadges(): Badge[] {
  const obtenus = new Map(q<{ id: string; ts: number }>('SELECT id, ts FROM badges').map((b) => [b.id, b.ts]))
  return TROPHEES.map((b) => {
    const obtenu = obtenus.get(b.id) ?? null
    let progression = obtenu ? 1 : 0
    if (!obtenu && !b.secret)
      try {
        progression = b.test()
      } catch {
        progression = 0
      }
    const cache = b.secret && !obtenu
    return { id: b.id, nom: cache ? '???' : b.nom, description: cache ? 'Trophée secret : à toi de le découvrir' : b.description, icone: cache ? 'cadenas' : b.icone, obtenu, rarete: b.rarete, secret: !!b.secret, progression }
  })
}


// ---------------- Statistiques ----------------
function nomDe(type: string, cle: string): { nom: string; couleur: string } {
  const scan = resultatScan()
  const theme = lireConfig<any>('theme')
  if (type === 'app') {
    const l = scan?.logiciels.find((x) => x.id === cle)
    return { nom: l?.nom ?? cle, couleur: theme.categories?.[l?.categories[0] ?? ''] ?? '#5B6478' }
  }
  if (type === 'categorie') return { nom: scan?.categories.find((c) => c.id === cle)?.nom ?? cle, couleur: theme.categories?.[cle] ?? '#5B6478' }
  if (type === 'projet') {
    const p = q1<{ nom: string; couleur: string }>('SELECT nom, couleur FROM projets WHERE id = ?', Number(cle))
    return { nom: p?.nom ?? 'Projet supprimé', couleur: p?.couleur ?? '#5B6478' }
  }
  return { nom: cle, couleur: /youtube/.test(cle) ? '#FF0000' : '#2F6BFF' }
}

function repartition(type: string, depuis: string) {
  return q<{ cle: string; s: number }>('SELECT cle, SUM(secondes) s FROM suivi WHERE type = ? AND jour >= ? GROUP BY cle ORDER BY s DESC LIMIT 12', type, depuis).map((r) => ({ cle: r.cle, secondes: r.s, ...nomDe(type, r.cle) }))
}

function decalerJours(jour: string, n: number) {
  let j = jour
  for (let i = 0; i < n; i++) j = jourPrecedent(j)
  return j
}

export function statsCompletes(periode: 'jour' | 'semaine' | 'mois' = 'semaine'): Stats {
  vider()
  const jour = jourLocal()
  const depuis = periode === 'jour' ? jour : decalerJours(jour, periode === 'semaine' ? 6 : 29)
  const s = serie()
  const semaineJours = Array.from({ length: 7 }, (_, i) => decalerJours(jour, 6 - i)).map((j) => ({ jour: j, secondes: secondes(j, 'creation') }))
  const debutCal = decalerJours(jour, 7 * 26 - 1)
  const parJour = joursCreation()
  const calendrier = Array.from({ length: 7 * 26 }, (_, i) => decalerJours(jour, 7 * 26 - 1 - i)).map((j) => ({ jour: j, secondes: parJour[j] ?? 0 }))
  void debutCal
  return {
    aujourdhui: { jour, secondesCreation: secondes(jour, 'creation'), secondesSession: secondes(jour, 'session'), score: score(jour), pomodoros: pomodorosJour(jour), xp: q1('SELECT COALESCE(SUM(montant),0) s FROM xp WHERE jour = ?', jour).s },
    semaine: q1("SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE type = 'creation' AND jour >= ?", decalerJours(jour, 6)).s,
    mois: q1("SELECT COALESCE(SUM(secondes),0) s FROM suivi WHERE type = 'creation' AND jour >= ?", decalerJours(jour, 29)).s,
    parLogiciel: repartition('app', depuis),
    parCategorie: repartition('categorie', depuis),
    parProjet: repartition('projet', depuis),
    parSite: repartition('site', depuis),
    semaineJours,
    calendrier,
    serie: s.serie,
    record: s.record,
    niveau: niveauDepuisXp(totalXp()),
    badges: listeBadges(),
    historique: q('SELECT id, debut, fin, objectif, resultat, secondes duree FROM sessions ORDER BY debut DESC LIMIT 30'),
    defi: defiDuJour(),
    defis: defisDuJour()
  }
}

/** Temps d'écran (WorkOS ouvert ou en arrière-plan) : création, distraction, reste ; projection sur une vie. */
export function tempsEcran(periode: 'jour' | 'semaine' | 'mois' = 'semaine') {
  vider()
  fermerSegment()
  const jour = jourLocal()
  const depuis = periode === 'jour' ? jour : decalerJours(jour, periode === 'semaine' ? 6 : 29)
  const segs = q<{ cle: string; categorie: string; creation: number; s: number }>('SELECT cle, categorie, creation, SUM(fin - debut) / 1000 s FROM segments WHERE jour >= ? GROUP BY cle, categorie, creation', depuis)
  const navigateurs = /^(chrome|firefox|msedge|opera|brave|vivaldi)\.exe$/i
  const loisir = new Set<string>(((lireConfig<any>('catalogue').processusInterdits?.liste ?? []) as string[]).filter((e) => !navigateurs.test(e)).map((e) => e.toLowerCase()))
  let total = 0
  let creation = 0
  let distraction = 0
  const sources = new Map<string, number>()
  const scan = resultatScan()
  const nom = (cle: string) => (cle.startsWith('site:') ? cle.slice(5) : cle.startsWith('exe:') ? cle.slice(4).replace(/\.exe$/i, '') : scan?.logiciels.find((l) => l.id === cle)?.nom ?? cle)
  for (const g of segs) {
    total += g.s
    if (g.creation) creation += g.s
    else if (estDistraction(g, loisir)) {
      distraction += g.s
      sources.set(nom(g.cle), (sources.get(nom(g.cle)) ?? 0) + g.s)
    }
  }
  const jours = Math.max(1, q1<{ n: number }>('SELECT COUNT(DISTINCT jour) n FROM segments WHERE jour >= ?', depuis).n)
  const age = Number(reglages().age) || undefined
  const restantes = anneesRestantes(age)
  return {
    total: Math.round(total),
    creation: Math.round(creation),
    distraction: Math.round(distraction),
    autre: Math.round(Math.max(0, total - creation - distraction)),
    jours,
    distractionParJour: Math.round(distraction / jours),
    creationParJour: Math.round(creation / jours),
    sources: [...sources.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nom, secondes]) => ({ nom, secondes: Math.round(secondes) })),
    age: age ?? null,
    anneesRestantes: restantes,
    vie: projectionVie(distraction / jours, restantes),
    vieCreation: projectionVie(creation / jours, restantes),
    arrierePlan: reglages().suiviArrierePlan !== false
  }
}

export function resume() {
  vider()
  const jour = jourLocal()
  const r = reglages().scoreFocus ?? {}
  const sc = score(jour)
  const s = serie()
  const visee = etatPartage().session?.objectif?.dureeVisee
  return { score: sc, couleurScore: couleurScore(sc, r.seuilVert ?? 67, r.seuilJaune ?? 34), secondesCreation: secondes(jour, 'creation'), serie: s.serie, record: s.record, objectifMinutes: visee ?? 240, seuilSerie: (reglages().serieSeuilMinutes ?? 60) * 60, gels: gelsDisponibles() }
}

/** Récap d'une session : temps, logiciels utilisés (segments), pomodoros, score, XP. */
export function recapSession(s: Session): RecapSession {
  vider()
  const fin = Date.now()
  const segs = q<{ cle: string; s: number }>('SELECT cle, SUM(fin - debut) / 1000 s FROM segments WHERE debut >= ? AND creation = 1 GROUP BY cle ORDER BY s DESC LIMIT 8', s.debut)
  const scan = resultatScan()
  const logiciels = segs.map((x) => ({ nom: scan?.logiciels.find((l) => l.id === x.cle)?.nom ?? x.cle.replace(/^site:/, ''), secondes: Math.round(x.s) }))
  const total = q1<{ s: number }>('SELECT COALESCE(SUM(fin - debut),0) / 1000 s FROM segments WHERE debut >= ?', s.debut).s
  const creation = logiciels.reduce((a, b) => a + b.secondes, 0)
  const pomodoros = q1<{ n: number }>('SELECT COUNT(*) n FROM pomodoros WHERE ts >= ?', s.debut).n
  const r = reglages().scoreFocus ?? {}
  return {
    duree: Math.round((fin - s.debut) / 1000),
    logiciels,
    pomodoros,
    score: scoreFocus(creation, Math.max(total, creation), pomodoros, { bonusParPomodoro: r.bonusParPomodoro ?? 2, bonusMax: r.bonusMax ?? 10 }),
    xp: totalXp(s.debut),
    defiReussi: defisDuJour().some((d) => d.reussi)
  }
}

function exporterCsv() {
  vider()
  const w = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  const f = dialog.showSaveDialogSync(w, { title: 'Exporter le suivi du temps', defaultPath: `workos-suivi-${jourLocal()}.csv`, filters: [{ name: 'CSV', extensions: ['csv'] }] })
  if (!f) return null
  const lignes = q<{ jour: string; type: string; cle: string; secondes: number }>('SELECT jour, type, cle, secondes FROM suivi ORDER BY jour, type, cle')
  const esc = (v: any) => `"${String(v).replace(/"/g, '""')}"`
  const csv = ['jour;type;element;nom;minutes', ...lignes.map((l) => [l.jour, l.type, l.cle, nomDe(l.type, l.cle).nom, (l.secondes / 60).toFixed(1)].map(esc).join(';'))].join('\r\n')
  writeFileSync(f, '﻿' + csv, 'utf8')
  return f
}

export function enregistrerIpcStats() {
  gerer('stats:resume', () => resume())
  gerer('stats:completes', (p?: 'jour' | 'semaine' | 'mois') => statsCompletes(p))
  gerer('stats:ecran', (p?: 'jour' | 'semaine' | 'mois') => tempsEcran(p))
  // Tests automatiques seulement (base de test) : journées d'exemple pour vérifier le temps d'écran
  if (process.env.WORKOS_CAPTURE)
    gerer('debug:segments', (lignes: { jour: string; cle: string; categorie: string; creation: number; secondes: number }[]) => {
      const ins = bd().prepare('INSERT INTO segments (debut, fin, jour, cle, categorie, creation) VALUES (?, ?, ?, ?, ?, ?)')
      for (const l of lignes) ins.run(0, l.secondes * 1000, l.jour, l.cle, l.categorie, l.creation)
      return lignes.length
    })
  gerer('stats:defi', () => defiDuJour())
  gerer('stats:defis', () => defisDuJour())
  // Trophée secret : 20 clics d'affilée sur le logo (moins de 1,5 s entre deux clics)
  let dernierClic = 0
  gerer('trophee:logo', () => {
    const maintenant = Date.now()
    const n = maintenant - dernierClic < 1500 ? kvLire<number>('logoClicsSuite', 0) + 1 : 1
    dernierClic = maintenant
    kvEcrire('logoClicsSuite', n)
    if (n >= 20 && kvLire<number>('logoClics', 0) < 20) {
      kvEcrire('logoClics', 20)
      verifierBadges()
    }
    return n
  })
  gerer('stats:jardin', () => q<{ jour: string; pousses: number; fanees: number }>(
    'SELECT jour, SUM(sans_distraction) pousses, SUM(1 - sans_distraction) fanees FROM pomodoros GROUP BY jour ORDER BY jour DESC LIMIT 30'
  ))
  gerer('stats:niveau', () => niveauDepuisXp(totalXp()))
  gerer('stats:journee', () => {
    fermerSegment() // inclut le morceau de temps en cours
    vider()
    const jour = jourLocal()
    return q('SELECT debut, fin, cle, categorie, creation FROM segments WHERE jour = ? ORDER BY debut', jour).map((s: any) => ({ ...s, nom: s.cle.startsWith('site:') ? s.cle.slice(5) : resultatScan()?.logiciels.find((l) => l.id === s.cle)?.nom ?? s.cle }))
  })
  gerer('stats:bilan', () => {
    const st = statsCompletes('jour')
    return { ...st.aujourdhui, defi: st.defi, serie: st.serie, niveau: st.niveau }
  })
  gerer('stats:export', () => exporterCsv())
  gerer('session:recap', () => {
    const s = etatPartage().session
    return s ? recapSession(s) : null
  })
}

modules.push({
  nom: 'stats',
  demarrer() {
    enregistrerIpcStats()
    bus.on('minute-creation', () => {
      ajouterXp(XP.parMinuteCreation, 'Création')
      if (Math.random() < 0.2) verifierDefi()
    })
    bus.on('pomodoro-termine', () => {
      ajouterXp(XP.parPomodoro, 'Pomodoro terminé')
      verifierDefi()
      verifierBadges()
    })
    bus.on('tache-cochee', () => {
      ajouterXp(XP.parTache, 'Tâche cochée')
      verifierDefi()
    })
    bus.on('projet-termine', () => {
      ajouterXp(XP.projetTermine, 'Projet terminé !')
      verifierBadges()
    })
    bus.on('session-terminee', () => verifierBadges())
    setTimeout(verifierBadges, 8000)
    setTimeout(majGels, 5000)
    gerer('serie:gels', () => gelsDisponibles())
  },
  seconde() {
    if (++tic % 120 === 0) {
      verifierBadges()
      verifierDefi()
      majGels()
      gagnerGel()
      rappelSerie()
    }
  }
})

let tic = 0
