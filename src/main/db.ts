// Base de données locale SQLite (data/suivi.db). Rien n'est envoyé en ligne.

import Database from 'better-sqlite3'
import { join } from 'path'
import { existsSync, mkdirSync, readdirSync, unlinkSync } from 'fs'
import { app } from 'electron'
import { dossierData } from './chemins'

let db: Database.Database

export function ouvrirDb(fichier?: string): Database.Database {
  db = new Database(fichier ?? join(dossierData(), 'suivi.db'))
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(`
    CREATE TABLE IF NOT EXISTS kv (cle TEXT PRIMARY KEY, valeur TEXT);

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      debut INTEGER NOT NULL,
      fin INTEGER,
      objectif TEXT,
      duree_visee INTEGER,
      categorie TEXT,
      projet_id INTEGER,
      resultat TEXT,
      secondes INTEGER DEFAULT 0
    );

    -- Temps cumulé par jour : type = app | categorie | projet | site | session | creation | tuto
    CREATE TABLE IF NOT EXISTS suivi (
      jour TEXT NOT NULL,
      type TEXT NOT NULL,
      cle TEXT NOT NULL,
      secondes INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (jour, type, cle)
    );

    CREATE TABLE IF NOT EXISTS pomodoros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ts INTEGER NOT NULL,
      jour TEXT NOT NULL,
      minutes INTEGER NOT NULL,
      projet_id INTEGER,
      sans_distraction INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS xp (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ts INTEGER NOT NULL,
      jour TEXT NOT NULL,
      montant INTEGER NOT NULL,
      raison TEXT
    );

    CREATE TABLE IF NOT EXISTS badges (id TEXT PRIMARY KEY, ts INTEGER NOT NULL);

    CREATE TABLE IF NOT EXISTS projets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom TEXT NOT NULL,
      couverture TEXT,
      couleur TEXT NOT NULL DEFAULT '#2F6BFF',
      logiciel TEXT,
      fichiers TEXT NOT NULL DEFAULT '[]',
      version_unreal TEXT,
      archive INTEGER NOT NULL DEFAULT 0,
      cree INTEGER NOT NULL,
      ordre INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projet_id INTEGER NOT NULL REFERENCES projets(id) ON DELETE CASCADE,
      nom TEXT NOT NULL,
      ordre INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS taches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
      texte TEXT NOT NULL,
      fait INTEGER NOT NULL DEFAULT 0,
      ordre INTEGER NOT NULL DEFAULT 0,
      echeance TEXT,
      fait_ts INTEGER
    );

    CREATE TABLE IF NOT EXISTS tutos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ts INTEGER NOT NULL,
      jour TEXT NOT NULL,
      url TEXT NOT NULL,
      titre TEXT,
      projet_id INTEGER,
      secondes INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS evenements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ts INTEGER NOT NULL,
      jour TEXT NOT NULL,
      type TEXT NOT NULL,
      detail TEXT
    );
  `)
  // Migrations (bases créées par une version précédente)
  const colonnes = (db.prepare("PRAGMA table_info(taches)").all() as { name: string }[]).map((c) => c.name)
  if (!colonnes.includes('cree_ts')) db.exec('ALTER TABLE taches ADD COLUMN cree_ts INTEGER')
  return db
}

export function bd(): Database.Database {
  if (!db) ouvrirDb()
  return db
}

// ---------- Clé / valeur ----------
export function kvLire<T = any>(cle: string, defaut: T): T {
  const r = bd().prepare('SELECT valeur FROM kv WHERE cle = ?').get(cle) as { valeur: string } | undefined
  if (!r) return defaut
  try {
    return JSON.parse(r.valeur)
  } catch {
    return defaut
  }
}

export function kvEcrire(cle: string, valeur: any) {
  bd().prepare('INSERT INTO kv (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur').run(cle, JSON.stringify(valeur))
}

// ---------- Suivi du temps ----------
const ajoutStmt = () =>
  bd().prepare('INSERT INTO suivi (jour, type, cle, secondes) VALUES (?, ?, ?, ?) ON CONFLICT(jour, type, cle) DO UPDATE SET secondes = secondes + excluded.secondes')

export function ajouterTemps(jour: string, entrees: [string, string, number][]) {
  const st = ajoutStmt()
  bd().transaction(() => {
    for (const [type, cle, s] of entrees) if (s > 0) st.run(jour, type, cle, s)
  })()
}

export function evenement(jour: string, type: string, detail?: any) {
  bd().prepare('INSERT INTO evenements (ts, jour, type, detail) VALUES (?, ?, ?, ?)').run(Date.now(), jour, type, detail === undefined ? null : JSON.stringify(detail))
}

/**
 * Avant chaque nouvelle version de WorkOS : copie de sécurité de tes données (stats, série, projets, trophées)
 * dans data/sauvegardes. Les 5 dernières sont gardées. Tes données ne dépendent pas de la version installée,
 * mais si une mise à jour tournait mal, rien ne serait perdu.
 */
export async function sauvegarderSiNouvelleVersion() {
  const version = app.getVersion()
  const derniere = kvLire<string>('derniereVersion', '')
  if (derniere === version) return
  if (derniere) {
    try {
      const dossier = join(dossierData(), 'sauvegardes')
      mkdirSync(dossier, { recursive: true })
      const nom = `suivi-avant-${version}-${new Date().toISOString().slice(0, 10)}.db`
      if (!existsSync(join(dossier, nom))) await bd().backup(join(dossier, nom))
      const anciennes = readdirSync(dossier).filter((f) => f.endsWith('.db')).sort()
      for (const f of anciennes.slice(0, Math.max(0, anciennes.length - 5))) unlinkSync(join(dossier, f))
    } catch (e) {
      console.error('[sauvegarde]', (e as Error).message)
    }
  }
  kvEcrire('derniereVersion', version)
}
