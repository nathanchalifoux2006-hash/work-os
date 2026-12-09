// Applis pour procrastiner : jeux, vidéo à la demande, réseaux sociaux. Fonctions pures, testées.
// Les outils de création (Unreal, UEFN, Epic Games Launcher pour UEFN…) ne sont jamais concernés ; la messagerie
// (Discord, WhatsApp…) non plus. Tu peux changer le verdict d'une appli (clic droit dans le menu Démarrer).

const sansAccents = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Mots du nom de l'appli, du programme ou du titre de sa fenêtre. */
const MOTS: [RegExp, string][] = [
  [/\bsteam\b|steamwebhelper/, 'jeux (Steam)'],
  [/riot client|league ?of ?legends|leagueclient|valorant|teamfight tactics|legends of runeterra/, 'jeu (Riot)'],
  [/battle\.?net|overwatch|diablo|hearthstone|world of warcraft|starcraft|call of duty|warzone/, 'jeu'],
  [/minecraft|roblox|fortnite|apex legends|rocket ?league|grand theft auto|\bgta ?v\b|the sims|les sims|genshin|honkai|clash (royale|of clans)|brawl stars|among us|fall guys|counter-strike|\bcs2\b|dota|pubg|rainbow six|fifa|ea sports fc|forza|\bhalo\b|sea of thieves|destiny 2|marvel rivals|osu!?/, 'jeu'],
  [/solitaire|candy crush|mahjong|bubble witch|microsoft (jigsaw|minesweeper)|demineur/, 'jeu'],
  [/\bxbox\b|gamepass|game pass|ea app|eadesktop|ubisoft connect|\bupc\b|gog galaxy|galaxyclient|playnite|heroic games/, 'plateforme de jeux'],
  [/netflix|disney\+|disney plus|prime video|crunchyroll|\bhulu\b|max\b.*hbo|hbo max|apple tv|twitch|\bkick\b|plex|stremio|popcorn time/, 'vidéo à la demande'],
  [/tiktok|instagram|facebook|snapchat|\btwitter\b|\breddit\b/, 'réseau social']
]

/** Dossiers de jeux installés (Steam, Epic, Riot, Xbox, Ubisoft, EA…). */
const DOSSIERS: RegExp[] = [/\\steamapps\\common\\/, /\\riot games\\/, /\\xboxgames\\/, /\\ubisoft game launcher\\games\\/, /\\ea games\\/, /\\roblox\\/, /\\battle\.net\\/, /\\minecraft/]

/** Jamais de la procrastination : outils de création, lanceurs utiles au travail. */
const TOUJOURS_PERMIS = /unreal|uefn|\bue_?\d|epic ?games ?launcher|epicgameslauncher|quixel|bridge|twinmotion|realityscan|metahuman|blender|godot|unity|substance|photoshop|premiere|after effects|davinci|obs|audition|fl studio|ableton|reaper/

export interface Appli {
  nom?: string
  exe?: string
  chemin?: string
  titre?: string
}

/** Pourquoi c'est de la procrastination (null : ce n'en est pas). */
export function raisonProcrastination(a: Appli): string | null {
  const nom = sansAccents([a.nom, a.exe, a.titre].filter(Boolean).join(' '))
  const chemin = sansAccents(a.chemin ?? '').replace(/\//g, '\\')
  if (TOUJOURS_PERMIS.test(nom) || /\\epic games\\(ue_|unreal|launcher)/.test(chemin)) return null
  for (const [m, raison] of MOTS) if (m.test(nom)) return raison
  if (DOSSIERS.some((d) => d.test(chemin))) return 'jeu'
  // jeu installé par Epic (pas Unreal, pas le lanceur)
  if (/\\epic games\\(?!ue_|unreal|launcher|directxredist)[^\\]+\\/.test(chemin)) return 'jeu (Epic)'
  return null
}

/** Clé d'une appli pour retenir ton choix (programme, sinon nom). */
export const cleAppli = (a: Appli) => sansAccents(a.exe || a.nom || '').trim()

/** Verdict final : ton choix d'abord, sinon la règle. */
export function estProcrastination(a: Appli, choix: Record<string, boolean>): string | null {
  const c = choix[cleAppli(a)] ?? (a.nom ? choix[sansAccents(a.nom)] : undefined)
  if (c === false) return null
  if (c === true) return 'tu l’as classée comme distraction'
  return raisonProcrastination(a)
}

/** XP retirée quand tu restes dans une appli de distraction malgré l'alerte. */
export const XP_PENALITE_APPLI = 50
