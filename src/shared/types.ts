// Types partagés entre le processus principal (Electron) et l'interface (React).

export interface Categorie {
  id: string
  nom: string
  titresFenetre?: string[] // applis « modernes » de Windows (fenêtre ApplicationFrameHost) : reconnues par le titre
  icone: string
  couleur: string
}

export interface LogicielCatalogue {
  id: string
  nom: string
  nomLong?: string
  /** Applis « modernes » de Windows (fenêtre ApplicationFrameHost.exe) : reconnues par le titre de leur fenêtre */
  titresFenetre?: string[]
  categories: string[]
  exe: string[]
  motsCles: string[]
  exclure?: string[]
  chemins: string[]
  logo: string
  steam?: string
  web?: string
  webEcole?: string
  special?: 'unreal' | 'uefn' | 'interne'
  aliasDe?: string
  manuel?: boolean
  /** Outil d'intelligence artificielle (badge « IA ») */
  ia?: boolean
}

export interface VersionUnreal {
  version: string
  exe: string
}

export interface LogicielDetecte extends LogicielCatalogue {
  installe: boolean
  /** Chemin de l'exécutable, identifiant d'app Windows (shell:AppsFolder\...) ou adresse web */
  cible?: string
  typeCible?: 'exe' | 'appx' | 'web'
  versions?: VersionUnreal[]
  icone?: string // data URL de l'icône extraite de l'exe
  logoFichier?: string // data URL du logo local monochrome (svg)
  logoCouleur?: string // data URL du logo en couleur
  masque?: boolean
  favori?: boolean
}

export interface ResultatScan {
  logiciels: LogicielDetecte[]
  categories: Categorie[]
  date: number
  dureeMs: number
}

export interface FenetreOuverte {
  hwnd: number
  pid: number
  exe: string
  titre: string
  logicielId?: string
}

export interface EtatPomodoro {
  phase: 'travail' | 'pause' | 'longuePause'
  enCours: boolean
  restant: number // secondes
  total: number // secondes
  numero: number // session en cours (1..n)
  sur: number // sessions avant longue pause
  terminesAujourdhui: number
  distraction?: number // secondes passées hors création pendant ce pomodoro (la plante fane au-delà de 60 s)
}

export interface ObjectifSession {
  texte: string
  dureeVisee?: number // minutes
  categorie?: string
  projetId?: number
  tacheIds?: number[]
}

export interface Session {
  id: number
  debut: number
  objectif: ObjectifSession | null
}

export interface MorceauEnCours {
  titre: string
  artiste: string
  app: string
  lecture: boolean
}

export interface EtatPartage {
  session: Session | null
  pomodoro: EtatPomodoro
  morceau: MorceauEnCours | null
  /** temps d'écoute de musique total (secondes), pour le vinyle du widget Musique */
  musiqueSecondes?: number
  logicielActif: string | null
  projetActifId: number | null
  verrouillage: boolean
  modeDev: boolean
  youtubeBloqueJusqua: number
  sitesTemporaires: Record<string, number>
  nuitActive: boolean
}

export interface Projet {
  id: number
  nom: string
  couverture: string | null
  couleur: string
  logiciel: string | null
  fichiers: string[]
  archive: boolean
  cree: number
  versionUnreal?: string | null
  sections: Section[]
  tachesTotal: number
  tachesFaites: number
  secondes: number
}

export interface Section {
  id: number
  projetId: number
  nom: string
  ordre: number
  taches: Tache[]
}

export interface Tache {
  id: number
  sectionId: number
  texte: string
  fait: boolean
  ordre: number
  echeance: string | null
}

export interface ProjetRecent {
  chemin: string
  nom: string
  logiciel: string
  modifie: number
}

export type Rarete = 'commun' | 'rare' | 'epique' | 'legendaire'

export interface Badge {
  id: string
  nom: string
  description: string
  icone: string
  obtenu: number | null
  rarete: Rarete
  secret: boolean
  progression: number
}

export interface Niveau {
  niveau: number
  titre: string
  xp: number
  xpNiveau: number // xp au début du niveau
  xpSuivant: number // xp pour le niveau suivant
}

export interface Defi {
  id: string
  texte: string
  xp: number
  progression: number
  objectif: number
  reussi: boolean
  projet?: boolean
}

export interface ResumeJour {
  jour: string
  secondesCreation: number
  secondesSession: number
  score: number
  pomodoros: number
  xp: number
}

export interface Stats {
  aujourdhui: ResumeJour
  semaine: number
  mois: number
  parLogiciel: { cle: string; nom: string; secondes: number; couleur: string }[]
  parCategorie: { cle: string; nom: string; secondes: number; couleur: string }[]
  parProjet: { cle: string; nom: string; secondes: number; couleur: string }[]
  parSite: { cle: string; nom: string; secondes: number; couleur: string }[]
  semaineJours: { jour: string; secondes: number }[]
  calendrier: { jour: string; secondes: number }[]
  serie: number
  record: number
  niveau: Niveau
  badges: Badge[]
  historique: {
    id: number
    debut: number
    fin: number | null
    objectif: string
    resultat: string | null
    duree: number
  }[]
  defi: Defi
  defis: Defi[]
}

export interface RecapSession {
  duree: number
  logiciels: { nom: string; secondes: number }[]
  pomodoros: number
  score: number
  xp: number
  defiReussi: boolean
}

export interface ServiceMusique {
  id: string
  nom: string
  couleur: string
  logo: string
  exe: string[]
  motsCles: string[]
  web: string
  drm: boolean
  installe?: boolean
  cible?: string
  typeCible?: 'exe' | 'appx' | 'web'
  logoFichier?: string
  logoCouleur?: string
}

export interface Assistant {
  id: string
  nom: string
  url: string
  couleur: string
  logo: string
  logoFichier?: string
}

export type Reglages = Record<string, any>

export interface InfoMotDePasse {
  defini: boolean
  bloqueJusqua: number
  tentatives: number
}

export interface VideoYoutube {
  url: string
  titre: string
  description: string
  categorie: string
  chaine: string
}

export type VerdictVideo = 'tuto' | 'musique' | 'divertissement' | 'incertain'
