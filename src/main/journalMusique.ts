// Journal de la musique (data/musique.log) : pour comprendre une musique qui se coupe ou des morceaux sautés.
// On y note ce que fait le lecteur (lecture, pause, erreur, morceau), le panneau Musique (ouvert, caché),
// les touches média envoyées et le logiciel au premier plan. Rien n'est envoyé ailleurs : le fichier reste sur ton PC.

import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'fs'
import { join } from 'path'
import { ipcMain, type WebContents } from 'electron'
import { dossierData } from './chemins'

function fichier() {
  return join(dossierData(), 'musique.log')
}

export function noterMusique(ligne: string) {
  try {
    const f = fichier()
    // on garde les 2 000 dernières lignes environ
    if (existsSync(f) && statSync(f).size > 400_000) writeFileSync(f, readFileSync(f, 'utf8').split('\n').slice(-2000).join('\n'))
    appendFileSync(f, `${new Date().toLocaleString('fr-CA')} ${ligne}\n`)
  } catch {
    /* ignore */
  }
}

/** Le lecteur de la page (Spotify, Deezer…) : ses événements, ses erreurs de console, son arrêt éventuel. */
export function suivreLecteur(wc: WebContents) {
  wc.on('media-started-playing', () => noterMusique('page : le son démarre'))
  wc.on('media-paused', () => noterMusique('page : le son s’arrête'))
  wc.on('render-process-gone', (_e, d) => noterMusique(`page : processus arrêté (${d.reason})`))
  wc.on('console-message', (e: any, niveau?: number, message?: string) => {
    const m = message ?? e?.message ?? ''
    const n = niveau ?? (e?.level === 'error' ? 3 : e?.level === 'warning' ? 2 : 0)
    if (n >= 2 && /eme|drm|widevine|playback|play\(|audio|media|license|decod|error/i.test(m)) noterMusique(`console : ${String(m).slice(0, 220)}`)
  })
}

ipcMain.on('journal-musique', (_e, ligne: string) => noterMusique('lecteur : ' + String(ligne).slice(0, 300)))
