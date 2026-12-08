// Fonctions pures pour reconnaître les logiciels installés.

import type { LogicielCatalogue } from '../../shared/types'

/** Correspondance simple avec * (n'importe quels caractères), insensible à la casse. */
export function correspondJoker(nom: string, motif: string): boolean {
  const re = new RegExp('^' + motif.split('*').map(echapper).join('.*') + '$', 'i')
  return re.test(nom)
}

function echapper(s: string): string {
  return s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
}

export function nomFichier(chemin: string): string {
  return chemin.split(/[\\/]/).pop() || chemin
}

/** Le nom d'un programme installé (registre, menu Démarrer) correspond-il à ce logiciel ? */
export function nomCorrespond(nomInstalle: string, l: LogicielCatalogue): boolean {
  const n = ' ' + nomInstalle.toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim() + ' '
  if (l.exclure?.some((e) => n.includes(' ' + e.toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim()))) return false
  return l.motsCles.some((m) => {
    const mm = m.toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim()
    if (!mm) return false
    // le mot-clé doit apparaître comme mot(s) entier(s) au début d'un mot
    return n.includes(' ' + mm + ' ') || n.includes(' ' + mm)
  })
}

export function exeCorrespond(chemin: string, l: LogicielCatalogue): boolean {
  const f = nomFichier(chemin)
  return l.exe.some((e) => correspondJoker(f, e))
}

/** Remplace %VARIABLE% par sa valeur. */
export function developperVariables(chemin: string, env: Record<string, string | undefined>): string {
  return chemin.replace(/%([^%]+)%/g, (_, v) => {
    const cle = Object.keys(env).find((k) => k.toLowerCase() === String(v).toLowerCase())
    return (cle && env[cle]) || `%${v}%`
  })
}

/** Lit les dossiers de bibliothèques Steam dans libraryfolders.vdf. */
export function lireBibliothequesSteam(vdf: string): string[] {
  const res: string[] = []
  const re = /"path"\s+"([^"]+)"/g
  let m: RegExpExecArray | null
  while ((m = re.exec(vdf))) res.push(m[1].replace(/\\\\/g, '\\'))
  return res
}

/** Extrait le numéro de version Unreal d'un nom comme « UE_5.4 ». */
export function versionUnreal(nomApp: string, dossier: string): string | null {
  const m = /UE_?(\d+\.\d+)/i.exec(nomApp) || /UE_(\d+\.\d+)/i.exec(dossier)
  return m ? m[1] : null
}

/** Initiales pour une tuile sans logo : « DaVinci Resolve » → « DR », « Blender » → « Bl ». */
export function initiales(nom: string): string {
  const w = nom.replace(/[()]/g, '').split(/[\s/]+/).filter(Boolean)
  if (w.length === 0) return '?'
  if (/^[A-Z0-9]{2,4}$/.test(w[0])) return w[0]
  if (w.length > 1) return (w[0][0] + w[1][0]).toUpperCase()
  return w[0][0].toUpperCase() + (w[0][1] || '').toLowerCase()
}

/** Couleur stable générée à partir d'un nom (pour les tuiles sans logo). */
export function couleurDepuisNom(nom: string): string {
  let h = 0
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) % 360
  return `hsl(${h}, 62%, 52%)`
}
