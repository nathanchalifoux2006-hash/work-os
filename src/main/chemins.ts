// Où se trouvent les fichiers de WorkOS.
// En développement : dans le dossier du projet.
// Une fois installé : config/ et data/ dans %APPDATA%\WorkOS (modifiables sans droits admin),
// copiés depuis l'installation au premier lancement.

import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, readdirSync, copyFileSync, statSync, readFileSync, writeFileSync } from 'fs'

export const estInstalle = () => app.isPackaged

export function racineProjet(): string {
  return app.isPackaged ? process.resourcesPath : app.getAppPath()
}

export function dossierRessources(...p: string[]): string {
  return join(racineProjet(), ...p)
}

function copierSiAbsent(src: string, dst: string) {
  if (!existsSync(src)) return
  if (!existsSync(dst)) mkdirSync(dst, { recursive: true })
  for (const f of readdirSync(src)) {
    const s = join(src, f)
    const d = join(dst, f)
    if (statSync(s).isDirectory()) copierSiAbsent(s, d)
    else if (!existsSync(d)) copyFileSync(s, d)
  }
}

let _config: string | null = null
export function dossierConfig(): string {
  if (_config) return _config
  if (process.env.WORKOS_CONFIG) _config = process.env.WORKOS_CONFIG
  else if (!app.isPackaged) _config = join(app.getAppPath(), 'config')
  else {
    _config = join(app.getPath('userData'), 'config')
    copierSiAbsent(dossierRessources('config'), _config)
    mettreAJourConfig(dossierRessources('config'), _config)
  }
  mkdirSync(_config, { recursive: true })
  return _config
}

/**
 * Après une mise à jour de WorkOS : chaque fichier de config que tu n'as PAS modifié est remplacé par la nouvelle version.
 * Un fichier que tu as modifié est gardé, et reçoit seulement les nouveaux réglages qui n'existaient pas.
 * (config/.origine garde la version d'origine de chaque fichier pour savoir s'il a été modifié.)
 */
function mettreAJourConfig(src: string, dst: string) {
  const origine = join(dst, '.origine')
  mkdirSync(origine, { recursive: true })
  for (const f of readdirSync(src)) {
    if (!f.endsWith('.json')) continue
    const neuf = readFileSync(join(src, f), 'utf8')
    const fUtil = join(dst, f)
    const fOrig = join(origine, f)
    const orig = existsSync(fOrig) ? readFileSync(fOrig, 'utf8') : null
    if (orig === neuf) continue
    const util = existsSync(fUtil) ? readFileSync(fUtil, 'utf8') : null
    // sites.json et ecole.json sont modifiés par l'app elle-même (Réglages) : on ne les écrase jamais.
    const modifieParLApp = f === 'sites.json' || f === 'ecole.json'
    if (util === null || util === orig || (orig === null && !modifieParLApp)) {
      // jamais modifié par toi : nouvelle version
      writeFileSync(fUtil, neuf)
    } else {
      try {
        const a = JSON.parse(neuf)
        const b = JSON.parse(util)
        for (const k of Object.keys(a)) if (!(k in b)) b[k] = a[k]
        writeFileSync(fUtil, JSON.stringify(b, null, 2) + '\n')
      } catch {
        /* fichier modifié illisible : on n'y touche pas */
      }
    }
    writeFileSync(fOrig, neuf)
  }
}

let _data: string | null = null
export function dossierData(): string {
  if (_data) return _data
  _data = process.env.WORKOS_DATA || (app.isPackaged ? join(app.getPath('userData'), 'data') : join(app.getAppPath(), 'data'))
  mkdirSync(_data, { recursive: true })
  return _data
}

/** Dossier des sons : sons de l'utilisateur dans %APPDATA%\WorkOS\sons une fois installé. */
let _sons: string | null = null
export function dossierSons(): string {
  if (_sons) return _sons
  if (!app.isPackaged) _sons = join(app.getAppPath(), 'sons')
  else {
    _sons = join(app.getPath('userData'), 'sons')
    copierSiAbsent(dossierRessources('sons'), _sons)
  }
  mkdirSync(join(_sons, 'ui'), { recursive: true })
  mkdirSync(join(_sons, 'ambiance'), { recursive: true })
  return _sons
}

export const dossierScripts = () => dossierRessources('scripts')
export const dossierLogos = () => dossierRessources('assets', 'logos')
