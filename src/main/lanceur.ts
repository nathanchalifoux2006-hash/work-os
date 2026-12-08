// Lance les logiciels et les fichiers de projet.

import { spawn } from 'child_process'
import { dirname, extname } from 'path'
import { existsSync } from 'fs'
import { shell } from 'electron'
import { resultatScan, exeVersLogiciel } from './detection'
import { listerFenetres } from './helper'
import { mettreDevantQuandPret, allerA } from './premierPlan'
import { evenement } from './db'
import { jourLocal } from './logique/score'
import { diffuser } from './etat'
import type { FenetreOuverte, LogicielDetecte } from '../shared/types'

export type ResultatLancement = { ok: true; web?: string; interne?: string } | { ok: false; raison: string }

let ouvrirWeb: (url: string) => void = () => {}
export function surOuvrirWeb(f: (url: string) => void) {
  ouvrirWeb = f
}

function lancerExe(exe: string, args: string[] = []): ResultatLancement {
  if (!existsSync(exe)) return { ok: false, raison: 'Fichier introuvable : ' + exe }
  try {
    const p = spawn(exe, args, { cwd: dirname(exe), detached: true, stdio: 'ignore', windowsHide: false })
    p.on('error', (e) => console.error('[lanceur]', exe, e.message))
    p.unref()
    return { ok: true }
  } catch (e) {
    return { ok: false, raison: (e as Error).message }
  }
}

function lancerAppx(appId: string): ResultatLancement {
  try {
    const p = spawn('explorer.exe', [`shell:AppsFolder\\${appId}`], { detached: true, stdio: 'ignore' })
    p.unref()
    return { ok: true }
  } catch (e) {
    return { ok: false, raison: (e as Error).message }
  }
}

export function trouverLogiciel(id: string): LogicielDetecte | undefined {
  return resultatScan()?.logiciels.find((l) => l.id === id)
}

export async function lancerLogiciel(id: string, version?: string): Promise<ResultatLancement> {
  const l = trouverLogiciel(id)
  if (!l) return { ok: false, raison: 'Logiciel inconnu' }
  if (!l.cible) return { ok: false, raison: 'Pas installé' }
  evenement(jourLocal(), 'lancement', { id, version })
  if (l.typeCible === 'web' && l.cible.startsWith('workos:')) return { ok: true, interne: l.cible.slice(7) } as ResultatLancement
  if (l.id === 'parametres') {
    shell.openExternal('ms-settings:')
    mettreDevantQuandPret('parametres')
    return { ok: true }
  }
  if (l.typeCible === 'web') {
    ouvrirWeb(l.cible)
    return { ok: true, web: l.cible }
  }
  // Déjà ouvert (comme le dock du Mac) : on ramène sa fenêtre au lieu d'en lancer un deuxième.
  // Sauf l'Explorateur et le Bloc-notes (une nouvelle fenêtre est souvent voulue) et quand une version précise est demandée.
  if (!version && !['explorateur', 'blocnotes'].includes(l.id)) {
    const deja = (await fenetresOuvertes().catch(() => [] as FenetreOuverte[])).filter((f) => f.logicielId === (l.aliasDe ?? l.id))
    if (deja.length) {
      await allerA(deja[deja.length - 1].hwnd)
      diffuser('lancement', { id: l.aliasDe ?? l.id, etat: 'pret' })
      return { ok: true }
    }
  }
  const r = l.typeCible === 'appx' ? lancerAppx(l.cible) : lancerExe(version && l.versions ? (l.versions.find((v) => v.version === version)?.exe ?? l.cible) : l.cible)
  if (r.ok) mettreDevantQuandPret(l.aliasDe ?? l.id)
  return r
}

/** Ouvre un fichier de projet (.uproject, .blend, dossier…) dans le bon logiciel. */
export function lancerFichier(fichier: string, logicielId?: string | null, versionUnreal?: string | null): ResultatLancement {
  if (!existsSync(fichier)) return { ok: false, raison: 'Fichier introuvable : ' + fichier }
  const ext = extname(fichier).toLowerCase()
  const l = logicielId ? trouverLogiciel(logicielId) : undefined

  const devant = (r: ResultatLancement, id?: string) => {
    if (r.ok) mettreDevantQuandPret(id)
    return r
  }
  if (ext === '.uproject') {
    const ue = trouverLogiciel('unreal')
    const versions = ue?.versions ?? []
    const v = (versionUnreal && versions.find((x) => x.version === versionUnreal)) || versions[0]
    if (v) return devant(lancerExe(v.exe, [fichier]), 'unreal')
  }
  if (ext === '.uefnproject') {
    const u = trouverLogiciel('uefn')
    if (u?.cible) return devant(lancerExe(u.cible, [fichier]), 'uefn')
  }
  if (l?.installe && l.typeCible === 'exe' && l.cible) return devant(lancerExe(l.cible, [fichier]), l.id)
  // sinon : programme associé par Windows
  shell.openPath(fichier).then((err) => err && console.error('[lanceur] openPath', err))
  return { ok: true }
}

/** Fenêtres ouvertes des logiciels du catalogue (rangée « Ouverts en ce moment »). */
export async function fenetresOuvertes(): Promise<FenetreOuverte[]> {
  const liste = await listerFenetres()
  const res: FenetreOuverte[] = []
  for (const f of liste) {
    if (!f || !f.exe) continue
    if (/^(workos|electron)\.exe$/i.test(f.exe)) continue
    const l = exeVersLogiciel(f.exe, f.chemin, f.titre)
    if (l) res.push({ hwnd: f.hwnd, pid: f.pid, exe: f.exe, titre: f.titre, logicielId: l.id })
  }
  return res
}

export async function revenirA(hwnd: number) {
  return allerA(hwnd)
}
