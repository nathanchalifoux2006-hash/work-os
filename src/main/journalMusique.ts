// Journal de la musique (data/musique.log) : pour comprendre une musique qui se coupe ou des morceaux sautés.
// On y note ce que fait le lecteur (lecture, pause, erreur, morceau), le panneau Musique (ouvert, caché),
// les touches média envoyées et le logiciel au premier plan. Rien n'est envoyé ailleurs : le fichier reste sur ton PC.

import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'fs'
import { join } from 'path'
import { execFile } from 'child_process'
import { ipcMain, Notification, type WebContents } from 'electron'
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

const hote = (u: string) => {
  try {
    return new URL(u).hostname
  } catch {
    return ''
  }
}

/**
 * L'appli Spotify de Windows (souvent lancée au démarrage, cachée près de l'horloge) et le panneau Musique sont
 * deux « appareils » du même compte : ils se disputent la lecture (Spotify Connect). Résultat : 5 morceaux sautés
 * d'affilée, puis le son part vers l'appli (le panneau joue en silence). Quand le panneau joue Spotify, on ferme l'appli.
 */
let dernierConflit = 0
let avisConflit = false
function eviterConflitSpotify() {
  if (Date.now() - dernierConflit < 15_000) return
  dernierConflit = Date.now()
  execFile('tasklist', ['/FI', 'IMAGENAME eq Spotify.exe', '/NH', '/FO', 'CSV'], { windowsHide: true }, (_e, sortie) => {
    if (!/"Spotify\.exe"/i.test(String(sortie ?? ''))) return
    noterMusique('l’appli Spotify tournait aussi : fermée (elle se disputait la lecture avec le panneau)')
    execFile('taskkill', ['/IM', 'Spotify.exe', '/T', '/F'], { windowsHide: true }, () => {})
    if (!avisConflit) {
      avisConflit = true
      new Notification({
        title: 'Appli Spotify fermée',
        body: 'Elle tournait en arrière-plan et se disputait la musique avec le panneau Musique de WorkOS (morceaux sautés, son coupé).',
        silent: true
      }).show()
    }
  })
}

/** Le lecteur de la page (Spotify, Deezer…) : ses événements, ses erreurs de console, son arrêt éventuel. */
export function suivreLecteur(wc: WebContents) {
  wc.on('media-started-playing', () => {
    noterMusique('page : le son démarre')
    if (/(^|\.)spotify\.com$/i.test(hote(wc.getURL()))) eviterConflitSpotify()
  })
  wc.on('media-paused', () => noterMusique('page : le son s’arrête'))
  wc.on('render-process-gone', (_e, d) => noterMusique(`page : processus arrêté (${d.reason})`))
  wc.on('console-message', (e: any, niveau?: number, message?: string) => {
    const m = message ?? e?.message ?? ''
    const n = niveau ?? (e?.level === 'error' ? 3 : e?.level === 'warning' ? 2 : 0)
    if (n >= 2 && /eme|drm|widevine|playback|play\(|audio|media|license|decod|error/i.test(m)) noterMusique(`console : ${String(m).slice(0, 220)}`)
  })
}

ipcMain.on('journal-musique', (_e, ligne: string) => noterMusique('lecteur : ' + String(ligne).slice(0, 300)))
