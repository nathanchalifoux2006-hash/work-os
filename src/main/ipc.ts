// Canaux de communication entre l'interface (React) et le processus principal.

import { noterMusique } from './journalMusique'
import os from 'os'
import { app, dialog, ipcMain, BrowserWindow, shell } from 'electron'
import { basename, join } from 'path'
import { readdirSync } from 'fs'
import { dossierSons, dossierConfig, dossierRessources } from './chemins'
import { lireConfig, ecrireConfig } from './config'
import { kvLire, kvEcrire } from './db'
import { scanner, resultatScan, detecterMusique, logoLocal, logoCouleur } from './detection'
import { lancerLogiciel, lancerFichier, fenetresOuvertes, revenirA } from './lanceur'
import { reglages, modifierReglages } from './reglages'
import {
  etatPartage,
  majEtat,
  demarrerSession,
  modifierObjectif,
  terminerSession,
  pomodoroDemarrer,
  pomodoroPause,
  pomodoroPasser,
  pomodoroReinitialiser,
  definirProjetActif,
  diffuser
} from './etat'
import { toucheMedia, morceauEnCours } from './helper'
import {
  infosMotDePasse,
  definirMotDePasse,
  verifierMotDePasse,
  reinitialiserAvecCode,
  changerMotDePasse,
  exigerJeton,
  verifierCodeSecours
} from './securite'
import { fenetrePrincipale, montrerAccueil } from './fenetres'
import type { LogicielCatalogue } from '../shared/types'

type Gestionnaire = (...args: any[]) => any
const handlers: Record<string, Gestionnaire> = {}

export function gerer(canal: string, f: Gestionnaire) {
  handlers[canal] = f
  ipcMain.handle(canal, async (_e, ...args) => {
    try {
      return { ok: true, v: await f(...args) }
    } catch (e) {
      return { ok: false, erreur: (e as Error).message }
    }
  })
}

// Réglages modifiables sans mot de passe (confort, pas de contournement possible).
const REGLAGES_LIBRES = new Set(['sons', 'animationsReduites', 'fondAnime', 'theme', 'nuit', 'prenom', 'palette', 'panneaux', 'conversations', 'appsFondAFermer', 'fondEcranWorkOS', 'videoFlottante', 'navigateurExterne', 'barreFixe', 'toucheWindows', 'accueilWidgets'])
// Réglages de sécurité : ils protègent le verrouillage contre les décisions sur un coup de tête
const REGLAGES_PROTEGES = new Set(['antiImpulsionSecondes', 'tentativesAvantDelai'])

export function enregistrerIpcBase(opts: { modeDev: boolean; verrouillage: boolean; quitter: () => void }) {
  gerer('init', () => ({
    etat: etatPartage(),
    reglages: reglages(),
    theme: lireConfig('theme'),
    mdp: infosMotDePasse(),
    modeDev: opts.modeDev,
    verrouillage: opts.verrouillage,
    version: app.getVersion(),
    scan: resultatScan(),
    dernierObjectif: kvLire('dernierObjectif', null)
  }))

  // Réglages → À propos : version de WorkOS et de Windows
  gerer('systeme:versions', () => {
    const build = Number(os.release().split('.')[2] ?? 0)
    const nom = os.version().replace(/^Windows 10/, build >= 22000 ? 'Windows 11' : 'Windows 10')
    return { workos: app.getVersion(), windows: nom, build: os.release(), electron: process.versions.electron, chrome: process.versions.chrome }
  })

  // --- Logiciels ---
  gerer('scan', async (forcer?: boolean) => (forcer || !resultatScan() ? scanner() : resultatScan()))
  gerer('lancer', (id: string, version?: string) => lancerLogiciel(id, version))
  gerer('lancer-fichier', (f: string, logicielId?: string, v?: string) => lancerFichier(f, logicielId, v))
  gerer('ouverts', () => fenetresOuvertes())
  gerer('revenir', (hwnd: number) => revenirA(hwnd))
  gerer('favori', (id: string, oui: boolean) => {
    const f = new Set(kvLire<string[]>('favoris', []))
    oui ? f.add(id) : f.delete(id)
    kvEcrire('favoris', [...f])
    const l = resultatScan()?.logiciels.find((x) => x.id === id)
    if (l) l.favori = oui
    return [...f]
  })
  gerer('masquer', (id: string, oui: boolean) => {
    const m = new Set(kvLire<string[]>('logicielsMasques', []))
    oui ? m.add(id) : m.delete(id)
    kvEcrire('logicielsMasques', [...m])
    const l = resultatScan()?.logiciels.find((x) => x.id === id)
    if (l) l.masque = oui
    return [...m]
  })
  gerer('ajouter-logiciel', async (d: { nom: string; exe: string; categorie: string }) => {
    if (!d?.exe?.toLowerCase().endsWith('.exe')) throw new Error('Choisis un fichier .exe')
    const liste = kvLire<LogicielCatalogue[]>('logicielsManuels', [])
    const id = 'manuel-' + Date.now().toString(36)
    liste.push({ id, nom: d.nom || basename(d.exe, '.exe'), categories: [d.categorie], exe: [basename(d.exe)], motsCles: [], chemins: [d.exe], logo: '' })
    kvEcrire('logicielsManuels', liste)
    return scanner()
  })
  gerer('retirer-logiciel', async (id: string) => {
    kvEcrire('logicielsManuels', kvLire<LogicielCatalogue[]>('logicielsManuels', []).filter((l) => l.id !== id))
    return scanner()
  })
  gerer('choisir-fichier', async (o: { titre?: string; filtres?: { name: string; extensions: string[] }[]; dossier?: boolean; multiple?: boolean }) => {
    const w = BrowserWindow.getFocusedWindow() ?? fenetrePrincipale!
    const props: any[] = [o?.dossier ? 'openDirectory' : 'openFile']
    if (o?.multiple) props.push('multiSelections')
    const r = await dialog.showOpenDialog(w, { title: o?.titre, filters: o?.filtres, properties: props })
    return r.canceled ? [] : r.filePaths
  })
  gerer('musique:services', () => detecterMusique())
  gerer('sons:liste', () => {
    const lister = (d: string) => {
      try {
        return readdirSync(join(dossierSons(), d)).filter((f) => /\.(mp3|wav|ogg|flac|m4a)$/i.test(f))
      } catch {
        return []
      }
    }
    let pack: string[] = []
    try {
      pack = readdirSync(dossierRessources('assets', 'sons-ui')).filter((f) => /.(wav|mp3|ogg)$/i.test(f))
    } catch {
      /* pas de pack */
    }
    return { ui: lister('ui'), ambiance: lister('ambiance'), pack }
  })
  gerer('logo', (nom: string) => logoLocal(nom))
  gerer('logo:couleur', (id: string) => logoCouleur(id))
  gerer('config', (nom: string) => {
    if (!['theme', 'catalogue', 'sites', 'ecole', 'ia', 'youtube', 'musique', 'reglages', 'installation', 'messages'].includes(nom)) throw new Error('Config inconnue')
    return lireConfig(nom)
  })

  // --- Réglages ---
  gerer('reglages', () => reglages())
  gerer('reglages:modifier', (partiel: Record<string, any>, jeton?: string) => {
    // Réglages modifiables sans mot de passe (ta demande) ; seuls les réglages de sécurité le demandent encore
    if (Object.keys(partiel).some((k) => REGLAGES_PROTEGES.has(k))) exigerJeton(jeton)
    const r = modifierReglages(partiel)
    // mode nuit choisi à la main : appliqué tout de suite, sans attendre l'accueil (caché quand tu es dans Photoshop…)
    if (partiel.nuitManuelle && typeof partiel.nuitManuelle.valeur === 'boolean') majEtat({ nuitActive: partiel.nuitManuelle.valeur })
    for (const w of BrowserWindow.getAllWindows()) w.webContents.send('reglages', r)
    return r
  })

  gerer('ecole:modifier', (outils: { id: string; nom: string; url: string }[]) => {
    const propres = outils.filter((o) => /^https:\/\/[^\s]+$/.test(o.url))
    ecrireConfig('ecole', { ...lireConfig('ecole'), outils: propres })
    return propres
  })
  gerer('config:dossier', () => {
    return shell.openPath(dossierConfig())
  })
  gerer('logiciels:masques', () => {
    const m = new Set(kvLire<string[]>('logicielsMasques', []))
    return (resultatScan()?.logiciels ?? []).filter((l) => m.has(l.id)).map((l) => ({ id: l.id, nom: l.nom }))
  })

  // --- Mot de passe ---
  gerer('mdp:infos', () => infosMotDePasse())
  gerer('mdp:definir', (mdp: string) => definirMotDePasse(mdp))
  gerer('mdp:verifier', (mdp: string) => verifierMotDePasse(mdp))
  gerer('mdp:reinitialiser', (code: string, nouveau: string) => reinitialiserAvecCode(code, nouveau))
  gerer('mdp:changer', (jeton: string, nouveau: string) => changerMotDePasse(jeton, nouveau))

  // --- Session et Pomodoro ---
  gerer('etat', () => etatPartage())
  gerer('session:demarrer', (o) => demarrerSession(o))
  gerer('session:objectif', (o) => modifierObjectif(o))
  gerer('session:terminer', (resultat: string | null) => terminerSession(resultat))
  gerer('projet:actif', (id: number | null) => definirProjetActif(id))
  // Démarrer un Pomodoro : la première fois, on demande ce qui doit se lancer avec (musique, ambiance, son, rien)
  gerer('pomo:demarrer', () => {
    const p = etatPartage().pomodoro
    const nouveau = !!p && !p.enCours && p.phase === 'travail' && p.restant >= p.total
    const choix = reglages().pomodoroDemarrage as { mode: 'musique' | 'ambiance' | 'son' | 'rien'; ambiance?: string } | undefined
    if (nouveau && !choix) {
      montrerAccueil()
      diffuser('pomodoro:question')
      return false
    }
    pomodoroDemarrer()
    if (nouveau && choix) {
      if (choix.mode === 'musique') {
        // reprend ta musique (Spotify, Apple Music… via les touches média) ; rien ne joue : le panneau Musique s'ouvre
        // on revérifie juste avant : l'état connu peut avoir 3 s de retard, et la touche lecture/pause
        // mettrait en pause une musique qui vient de démarrer
        morceauEnCours()
          .then((m: any) => !(m && !m.erreur && m.lecture) && (noterMusique('touche média « play » (démarrage du Pomodoro)'), toucheMedia('play')))
          .catch(() => {})
        setTimeout(() => !etatPartage().morceau && diffuser('ouvrir-panneau', 'musique'), 2500)
      } else if (choix.mode === 'ambiance') diffuser('pomodoro:ambiance', choix.ambiance ?? 'pluie')
      else if (choix.mode === 'son') diffuser('pomodoro:son')
    }
    return true
  })
  gerer('pomo:pause', () => pomodoroPause())
  gerer('pomo:passer', () => pomodoroPasser())
  gerer('pomo:reinitialiser', () => pomodoroReinitialiser())

  // --- Fenêtres ---
  gerer('accueil', () => montrerAccueil())
  // Verrou de session (comme Cold Turkey) : impossible de quitter avant l'heure choisie, sauf code de secours.
  gerer('verrou:etat', () => {
    const j = kvLire<number>('verrouJusqua', 0)
    return j > Date.now() ? j : 0
  })
  gerer('verrou:poser', (minutes: number) => {
    const m = Math.max(5, Math.min(12 * 60, Math.round(minutes)))
    const j = Date.now() + m * 60_000
    kvEcrire('verrouJusqua', j)
    return j
  })
  gerer('verrou:lever', (code: string) => {
    if (!verifierCodeSecours(code)) throw new Error('Code de secours incorrect.')
    kvEcrire('verrouJusqua', 0)
    return true
  })
  gerer('quitter', (jeton: string) => {
    if (kvLire<number>('verrouJusqua', 0) > Date.now()) throw new Error('VERROU_ACTIF')
    exigerJeton(jeton)
    setTimeout(opts.quitter, 50)
    return true
  })
  gerer('reduire', () => fenetrePrincipale?.minimize())
  gerer('nuit:etat', (actif: boolean) => {
    if (etatPartage().nuitActive !== !!actif) majEtat({ nuitActive: !!actif })
  })
}
