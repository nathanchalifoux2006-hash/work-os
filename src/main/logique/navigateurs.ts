// Tous les navigateurs connus (Chrome, Edge, Brave, Firefox, Opera, Vivaldi, Arc, Tor, Yandex…).
// Ouverts tels quels, ils échapperaient aux restrictions de WorkOS : seul son navigateur supervisé (profil « WorkOS »)
// ou son app Internet filtrent les sites. Fonctions pures, testées dans tests/logique.test.ts.

/** Nom du programme (sans .exe) → nom affiché. Les navigateurs basés sur Firefox (Tor, Mullvad) utilisent firefox.exe. */
const NOMS: Record<string, string> = {
  chrome: 'Chrome',
  chromium: 'Chromium',
  msedge: 'Edge',
  brave: 'Brave',
  vivaldi: 'Vivaldi',
  opera: 'Opera',
  arc: 'Arc',
  thorium: 'Thorium',
  whale: 'Naver Whale',
  slimjet: 'Slimjet',
  iridium: 'Iridium',
  maxthon: 'Maxthon',
  avastbrowser: 'Avast Secure Browser',
  avgbrowser: 'AVG Secure Browser',
  ccleanerbrowser: 'CCleaner Browser',
  nortonbrowser: 'Norton Secure Browser',
  comet: 'Comet',
  wavebox: 'Wavebox',
  duckduckgo: 'DuckDuckGo',
  '360chrome': '360 Browser',
  '360se': '360 Browser',
  qqbrowser: 'QQ Browser',
  sogouexplorer: 'Sogou Explorer',
  ucbrowser: 'UC Browser',
  firefox: 'Firefox',
  waterfox: 'Waterfox',
  librewolf: 'LibreWolf',
  floorp: 'Floorp',
  zen: 'Zen',
  palemoon: 'Pale Moon',
  basilisk: 'Basilisk',
  seamonkey: 'SeaMonkey',
  'k-meleon': 'K-Meleon',
  iexplore: 'Internet Explorer',
  midori: 'Midori',
  falkon: 'Falkon',
  'otter-browser': 'Otter Browser'
}

/** Navigateurs dont le programme a un nom trop courant : reconnus seulement dans leur dossier d'installation. */
const PAR_DOSSIER: { dossier: RegExp; exe: RegExp; nom: string }[] = [
  { dossier: /\\opera[^\\]*\\/i, exe: /^(launcher|opera)\.exe$/i, nom: 'Opera' },
  { dossier: /\\yandex\\yandexbrowser\\/i, exe: /^browser\.exe$/i, nom: 'Yandex' },
  { dossier: /\\comodo\\dragon\\/i, exe: /^dragon\.exe$/i, nom: 'Comodo Dragon' },
  { dossier: /\\epic privacy browser\\/i, exe: /^epic\.exe$/i, nom: 'Epic Privacy Browser' }
]

/** Lanceurs d'applis web installées depuis un navigateur (raccourcis du menu Démarrer). */
const PROXYS = /^(chrome|msedge|brave|vivaldi|opera)_proxy\.exe$/i

const sansExe = (exe: string) => exe.trim().toLowerCase().replace(/\.exe$/, '')
const nomFichier = (chemin: string) => chemin.trim().replace(/\//g, '\\').split('\\').pop() ?? ''

/** Nom affiché du navigateur, ou null si ce programme n'en est pas un. */
export function nomNavigateur(exe: string | undefined, chemin = ''): string | null {
  if (!exe) return null
  const n = NOMS[sansExe(exe)]
  if (n) return n
  const c = chemin.replace(/\//g, '\\')
  return PAR_DOSSIER.find((p) => p.exe.test(exe.trim()) && p.dossier.test(c))?.nom ?? null
}

/** Fenêtre (programme + chemin) d'un navigateur ? */
export function estExeNavigateur(exe: string | undefined, chemin = ''): boolean {
  return nomNavigateur(exe, chemin) !== null
}

/** Cible d'un raccourci qui ouvrirait un navigateur ou une appli web installée depuis l'un d'eux ? */
export function estCibleNavigateur(cible: string): boolean {
  const exe = nomFichier(cible)
  return !!exe && (PROXYS.test(exe) || estExeNavigateur(exe, cible))
}

/** Le processus a-t-il été lancé avec un profil « WorkOS » (navigateur supervisé) ? */
export function estProfilWorkOS(ligneDeCommande: string, dossierProfils: string): boolean {
  const norm = (t: string) => t.toLowerCase().replace(/\//g, '\\').replace(/\\+$/, '')
  return norm(ligneDeCommande).includes(norm(dossierProfils) + '\\')
}

/** Texte de la barre d'adresse → adresse à rouvrir (null : page interne, recherche en cours de saisie, vide). */
export function adresseDeBarre(brut: unknown): string | null {
  if (typeof brut !== 'string') return null
  const u = brut.trim()
  if (!u || /\s/.test(u)) return null
  // pages internes : chrome://, about:, edge://, file:…
  if (/^(chrome|edge|brave|opera|vivaldi|about|file|view-source|chrome-extension|moz-extension|extension|data|blob|javascript):/i.test(u)) return null
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(u)
  const url = /^https?:\/\//i.test(u) ? u : (local ? 'http://' : 'https://') + u
  try {
    const h = new URL(url).hostname
    return h.includes('.') || h === 'localhost' ? url : null
  } catch {
    return null
  }
}
