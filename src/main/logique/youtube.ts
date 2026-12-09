// Classe une vidéo YouTube en « tuto », « musique » (écouter en travaillant : jamais bloqué) ou « divertissement ».
// Règle : la catégorie officielle d'abord, puis les mots-clés forts du titre et de la description.
// En cas de doute, on renvoie « incertain » : l'app avertit sans punir.

import type { VerdictVideo, VideoYoutube } from '../../shared/types'

export interface ReglesYoutube {
  categoriesTutos: string[]
  categoriesDivertissement: string[]
  motsClesForts: string[]
  motsClesDivertissement: string[]
  motsClesMusique?: string[]
}

/** Mots d'une vidéo pour écouter de la musique (playlist, lofi…), si config/youtube.json n'en donne pas. */
const MOTS_MUSIQUE = ['playlist', 'lofi', 'lo-fi', 'beats', 'music', 'musique', 'mix', 'phonk', 'ost', 'soundtrack', 'instrumental', 'songs', 'chansons', 'album', 'full album', 'remix', 'lock in', 'to study', 'to work', 'focus music', 'ambient', 'jazz', 'piano', 'synthwave', 'official audio', 'audio officiel', 'lyrics', 'paroles', 'clip officiel', 'official video', 'official music video']
/** Pas de la musique, même avec ces mots (« reaction to my playlist », « music gameplay »…). */
const PAS_MUSIQUE = ['reaction', 'réaction', 'prank', 'gameplay', "let's play", 'funny', 'drôle', 'meme', 'fails', 'vlog', 'trailer', 'highlights', 'speedrun', 'stream']

export function sansAccents(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

function contientMot(texte: string, mot: string): boolean {
  const t = ' ' + sansAccents(texte).replace(/[^a-z0-9+#]+/g, ' ') + ' '
  const m = ' ' + sansAccents(mot).replace(/[^a-z0-9+#]+/g, ' ').trim() + ' '
  return t.includes(m)
}

export function compterMots(texte: string, mots: string[]): number {
  return mots.filter((m) => contientMot(texte, m)).length
}

export function classerVideo(v: VideoYoutube, r: ReglesYoutube): VerdictVideo {
  const cat = (v.categorie || '').trim().toLowerCase()
  const estTutoCat = r.categoriesTutos.some((c) => c.toLowerCase() === cat)
  const estDivCat = r.categoriesDivertissement.some((c) => c.toLowerCase() === cat)
  const fortsTitre = compterMots(v.titre, r.motsClesForts)
  const fortsDesc = compterMots(v.description.slice(0, 1500), r.motsClesForts)
  const divTitre = compterMots(v.titre, r.motsClesDivertissement)
  // Musique : catégorie « Music », ou un titre de playlist / mix sans indice de divertissement
  const musiqueTitre = compterMots(v.titre, r.motsClesMusique ?? MOTS_MUSIQUE)
  const pasMusique = compterMots(v.titre, PAS_MUSIQUE)
  if (cat === 'music' && pasMusique === 0) return 'musique'
  if (musiqueTitre >= 1 && pasMusique === 0 && fortsTitre === 0) return 'musique'

  if (estTutoCat) {
    // Catégorie éducative : tuto, sauf si le titre crie le divertissement sans aucun mot de tuto.
    if (divTitre >= 2 && fortsTitre === 0) return 'incertain'
    return 'tuto'
  }
  if (estDivCat) {
    // Exception : titre ou description avec des mots-clés de tuto forts.
    if (fortsTitre >= 1 && divTitre === 0) return 'tuto'
    if (fortsDesc >= 3 && divTitre === 0) return 'tuto'
    if (fortsTitre >= 1 || fortsDesc >= 2) return 'incertain'
    return 'divertissement'
  }
  // Catégorie inconnue (métadonnées pas encore chargées) : on regarde les mots.
  if (fortsTitre >= 1 && divTitre === 0) return 'tuto'
  if (divTitre >= 1 && fortsTitre === 0) return 'divertissement'
  return 'incertain'
}

/** Décode une chaîne JSON capturée telle quelle dans le HTML (\\u0026, \\n, \\"…). */
function chaineJson(brut: string | undefined): string {
  if (!brut) return ''
  try {
    return JSON.parse(`"${brut.replace(/\\$/, '')}"`)
  } catch {
    return brut
  }
}

/** Lit titre, description, catégorie et chaîne d'une vidéo dans le HTML de sa page /watch (navigateur supervisé). */
export function lireVideoHtml(html: string, url: string): VideoYoutube {
  return {
    url,
    titre: chaineJson(/"title":\{"simpleText":"((?:[^"\\]|\\.)*)"/.exec(html)?.[1]) || chaineJson(/<meta name="title" content="([^"]*)"/.exec(html)?.[1]),
    description: chaineJson((/"shortDescription":"((?:[^"\\]|\\.)*)"/.exec(html)?.[1] ?? '').slice(0, 3000)),
    categorie: /"category":"([^"]+)"/.exec(html)?.[1] ?? '',
    chaine: chaineJson(/"ownerChannelName":"((?:[^"\\]|\\.)*)"/.exec(html)?.[1])
  }
}

/** Durée de pénalité : 30 min la première fois, 60 min dès la deuxième dans la journée. */
export function dureePenalite(nbDejaAujourdhui: number, premiere: number, recidive: number): number {
  return (nbDejaAujourdhui >= 1 ? recidive : premiere) * 60_000
}

export function estUrlVideo(url: string): boolean {
  try {
    const u = new URL(url)
    return /(^|\.)youtube\.com$/.test(u.hostname) && u.pathname === '/watch' && !!u.searchParams.get('v')
  } catch {
    return false
  }
}

/** Short YouTube : son identifiant (il sera ouvert comme une vidéo normale, donc vérifié), sinon null. */
export function idShort(url: string): string | null {
  try {
    const u = new URL(url)
    if (!/(^|\.)youtube\.com$/.test(u.hostname) || /^music\./.test(u.hostname)) return null
    return /^\/shorts\/([\w-]+)/.exec(u.pathname)?.[1] ?? null
  } catch {
    return null
  }
}

export function estYoutube(url: string): boolean {
  try {
    const h = new URL(url).hostname
    return /(^|\.)youtube\.com$/.test(h) && !/^music\./.test(h)
  } catch {
    return false
  }
}
