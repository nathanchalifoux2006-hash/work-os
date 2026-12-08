// Où se trouvent les fichiers de WorkOS.
// En développement : dans le dossier du projet.
// Une fois installé : config/ et data/ dans %APPDATA%\WorkOS (modifiables sans droits admin),
// copiés depuis l'installation au premier lancement.

import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, readdirSync, copyFileSync, statSync } from 'fs'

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
  }
  mkdirSync(_config, { recursive: true })
  return _config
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
