// Analyse des sites : travail ou divertissement ?
// 1. Le domaine est-il connu ? (banques d'images, documentation, cours… ou streaming, jeux, réseaux sociaux)
// 2. Sinon, on lit la page : nom du site, titre, description, mots-clés, gros titres, et on compte les indices.
// En cas de doute, on renvoie « incertain » : WorkOS te demande, sans bloquer.

import { sansAccents } from './youtube'

export type Usage = 'travail' | 'divertissement' | 'incertain'

export interface InfosPage {
  url: string
  titre?: string
  description?: string
  motsCles?: string
  type?: string
  site?: string
  titres?: string
}

export interface Verdict {
  usage: Usage
  raison: string
}

/** Domaines de travail connus, rangés par sorte (la sorte sert de raison affichée). */
export const DOMAINES_TRAVAIL: Record<string, string[]> = {
  'Banque d’images et de vidéos': ['unsplash.com', 'pexels.com', 'pixabay.com', 'freepik.com', 'shutterstock.com', 'istockphoto.com', 'gettyimages.com', 'gettyimages.ca', 'stock.adobe.com', 'depositphotos.com', '123rf.com', 'dreamstime.com', 'alamy.com', 'storyblocks.com', 'pond5.com', 'videvo.net', 'coverr.co', 'stocksy.com', 'rawpixel.com', 'burst.shopify.com', 'kaboompics.com', 'vecteezy.com'],
  'Banque de sons et de musiques': ['freesound.org', 'zapsplat.com', 'mixkit.co', 'epidemicsound.com', 'artlist.io', 'uppbeat.io', 'soundsnap.com', 'bbcrewind.co.uk', 'musicbed.com', 'audiojungle.net', 'soundly.com', 'splice.com'],
  'Ressources 3D et textures': ['polyhaven.com', 'ambientcg.com', 'textures.com', 'sketchfab.com', 'cgtrader.com', 'turbosquid.com', 'fab.com', 'quixel.com', 'kitbash3d.com', 'blenderkit.com', 'mixamo.com', 'itch.io/game-assets', 'kenney.nl', 'opengameart.org', 'envato.com', 'creativemarket.com'],
  'Polices et icônes': ['fonts.google.com', 'dafont.com', 'fontsquirrel.com', 'flaticon.com', 'thenounproject.com', 'iconify.design', 'fontawesome.com', 'icons8.com'],
  'Inspiration et portfolio': ['artstation.com', 'behance.net', 'dribbble.com', 'pinterest.com', 'cara.app'],
  'Documentation et code': ['github.com', 'gitlab.com', 'stackoverflow.com', 'stackexchange.com', 'developer.mozilla.org', 'learn.microsoft.com', 'dev.epicgames.com', 'docs.unrealengine.com', 'docs.unity.com', 'docs.unity3d.com', 'docs.godotengine.org', 'docs.blender.org', 'npmjs.com', 'pypi.org', 'readthedocs.io', 'w3schools.com', 'devdocs.io', 'forums.unrealengine.com', 'blenderartists.org', 'polycount.com'],
  'Cours et formation': ['udemy.com', 'coursera.org', 'skillshare.com', 'domestika.org', 'cgcookie.com', 'schoolism.com', 'khanacademy.org', 'openclassrooms.com', 'freecodecamp.org', 'linkedin.com/learning', 'pluralsight.com', 'edx.org', 'gumroad.com', 'patreon.com', 'cgboost.com', 'learn.unity.com'],
  'Outils de création': ['figma.com', 'canva.com', 'photopea.com', 'miro.com', 'notion.so', 'trello.com', 'adobe.com', 'docs.google.com', 'drive.google.com', 'onedrive.live.com', 'dropbox.com', 'wetransfer.com', 'remove.bg', 'coolors.co', 'colorhunt.co', 'excalidraw.com', 'shadertoy.com'],
  'Assistant IA': ['chatgpt.com', 'claude.ai', 'gemini.google.com', 'perplexity.ai', 'copilot.microsoft.com', 'notebooklm.google.com', 'github.com/copilot'],
  'Création avec l’IA': ['midjourney.com', 'firefly.adobe.com', 'leonardo.ai', 'ideogram.ai', 'krea.ai', 'runwayml.com', 'sora.chatgpt.com', 'labs.google', 'klingai.com', 'pika.art', 'suno.com', 'udio.com', 'elevenlabs.io', 'meshy.ai', 'tripo3d.ai', 'lumalabs.ai'],
  'Référence': ['wikipedia.org', 'wiktionary.org', 'larousse.fr', 'deepl.com', 'translate.google.com', 'wordreference.com']
}

/** Domaines de divertissement connus. */
export const DOMAINES_DIVERTISSEMENT: Record<string, string[]> = {
  'Streaming vidéo': ['netflix.com', 'primevideo.com', 'disneyplus.com', 'crunchyroll.com', 'crave.ca', 'tou.tv', 'ici.tou.tv', 'hulu.com', 'max.com', 'paramountplus.com', 'appletv.apple.com', 'twitch.tv', 'kick.com', 'dailymotion.com', 'animesama.fr', 'voiranime.com', 'anime-sama.fr', 'wakanim.tv'],
  'Réseau social': ['facebook.com', 'instagram.com', 'tiktok.com', 'twitter.com', 'x.com', 'snapchat.com', 'threads.net', 'tumblr.com', '9gag.com', 'bsky.app'],
  'Jeu en ligne': ['roblox.com', 'poki.com', 'crazygames.com', 'miniclip.com', 'y8.com', 'chess.com', 'lichess.org', 'agar.io', 'slither.io', 'store.steampowered.com', 'steamcommunity.com', 'epicgames.com/store', 'friv.com', 'geoguessr.com'],
  'Magasinage': ['aliexpress.com', 'temu.com', 'shein.com', 'wish.com', 'ebay.com', 'ebay.ca'],
  'Paris et casino': ['bet365.com', 'pokerstars.com', 'stake.com', 'miseojeu.lotoquebec.com', 'casino.com'],
  'Mèmes et potins': ['knowyourmeme.com', 'buzzfeed.com', 'tmz.com', 'ifunny.co', 'imgur.com']
}

const MOTS_TRAVAIL = [
  'tutorial', 'tuto', 'tutoriel', 'documentation', 'docs', 'api', 'reference', 'manual', 'manuel', 'guide', 'how to', 'learn', 'apprendre', 'cours', 'course', 'formation', 'lesson', 'workshop', 'masterclass',
  'stock photo', 'stock photos', 'stock video', 'royalty free', 'royalty-free', 'libre de droits', 'free download', 'telechargement gratuit', 'license', 'licence', 'creative commons', 'cc0', 'attribution',
  'asset', 'assets', 'texture', 'textures', 'hdri', 'pbr', 'material', 'materials', 'model', 'models', '3d model', 'mesh', 'brush', 'brushes', 'preset', 'presets', 'plugin', 'addon', 'add-on', 'template', 'templates', 'mockup',
  'vector', 'vectors', 'illustration', 'icons', 'icon', 'font', 'fonts', 'typeface', 'sound effects', 'sound effect', 'sfx', 'bruitage', 'bruitages', 'foley', 'samples', 'loops', 'music library',
  'portfolio', 'concept art', 'reference images', 'references', 'moodboard', 'palette',
  'unreal', 'unreal engine', 'blender', 'unity', 'godot', 'photoshop', 'illustrator', 'after effects', 'premiere', 'davinci', 'resolve', 'substance', 'zbrush', 'maya', 'houdini', 'krita', 'figma', 'audition', 'reaper', 'fl studio', 'ableton',
  'shader', 'rigging', 'animation', 'modeling', 'modelisation', 'sculpting', 'level design', 'game dev', 'gamedev', 'developer', 'developpeur', 'programming', 'programmation', 'code', 'github', 'open source', 'forum', 'support',
  'school', 'ecole', 'college', 'cegep', 'universite', 'university', 'devoir', 'homework', 'research', 'recherche'
]

const MOTS_DIVERTISSEMENT = [
  'watch free', 'watch online', 'regarder en ligne', 'streaming gratuit', 'stream free', 'episode', 'episodes', 'saison', 'season', 'film complet', 'full movie', 'movies', 'films', 'series', 'serie tv', 'tv shows', 'anime', 'animes', 'manga', 'mangas', 'scan', 'webtoon', 'vostfr', 'vf',
  'play free', 'play now', 'jouer gratuitement', 'jeux gratuits', 'free games', 'online games', 'jeux en ligne', 'jeu en ligne', 'io games', 'multiplayer game', 'high score', 'leaderboard', 'skins', 'battle pass',
  'casino', 'poker', 'slots', 'bet', 'betting', 'paris sportifs', 'jackpot', 'bonus de bienvenue',
  'meme', 'memes', 'funny', 'drole', 'lol', 'fails', 'prank', 'gossip', 'potins', 'celebrity', 'celebrites', 'horoscope', 'quiz', 'buzz',
  'live stream', 'en direct', 'streamer', 'clips', 'highlights', 'best moments', 'reaction',
  'flash sale', 'soldes', 'deals', 'promo', 'livraison gratuite', 'free shipping', 'coupon'
]

/** Mots dans le nom de domaine lui-même (ex. « stockphotos », « freegames »). */
const RACINES_TRAVAIL = ['stock', 'docs', 'doc', 'learn', 'academy', 'tuto', 'tutorial', 'asset', 'font', 'icon', 'texture', 'sound', 'sfx', 'audio', 'vector', 'design', 'dev', 'code', 'wiki', 'school', 'ecole', 'course', 'cours', 'forum']
const RACINES_DIVERTISSEMENT = ['game', 'games', 'jeux', 'jeu', 'play', 'stream', 'tv', 'anime', 'manga', 'movie', 'film', 'serie', 'casino', 'bet', 'poker', 'meme', 'fun', 'lol', 'porn', 'xxx', 'sex']

function hote(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** Un domaine de la liste (« fab.com » ou avec chemin « itch.io/game-assets ») correspond-il à l'adresse ? */
function correspond(url: string, entree: string): boolean {
  const h = hote(url)
  const [d, ...chemin] = entree.split('/')
  if (!(h === d || h.endsWith('.' + d))) return false
  if (!chemin.length) return true
  try {
    return new URL(url).pathname.startsWith('/' + chemin.join('/'))
  } catch {
    return false
  }
}

/** Verdict à partir de l'adresse seule (listes connues). null = inconnu, il faut lire la page. */
export function classerDomaine(url: string): Verdict | null {
  // Un chemin précis (ex. epicgames.com/store) l'emporte sur le domaine nu : on teste les entrées avec chemin d'abord.
  const toutes: [string, string, Usage][] = []
  for (const [sorte, liste] of Object.entries(DOMAINES_DIVERTISSEMENT)) for (const d of liste) toutes.push([d, sorte, 'divertissement'])
  for (const [sorte, liste] of Object.entries(DOMAINES_TRAVAIL)) for (const d of liste) toutes.push([d, sorte, 'travail'])
  toutes.sort((a, b) => Number(b[0].includes('/')) - Number(a[0].includes('/')) || b[0].length - a[0].length)
  for (const [d, sorte, usage] of toutes) if (correspond(url, d)) return { usage, raison: sorte }
  return null
}

function normaliser(t: string) {
  return ' ' + sansAccents(t).replace(/[^a-z0-9+#]+/g, ' ').trim() + ' '
}

function trouver(texte: string, mots: string[]): string[] {
  const t = normaliser(texte)
  return mots.filter((m) => t.includes(normaliser(m)))
}

function racines(h: string, liste: string[]): string[] {
  const nom = h.split('.').slice(0, -1).join(' ').replace(/[-_]/g, ' ')
  const mots = nom.split(/[^a-z0-9]+/).filter(Boolean)
  // Racine courte (« tv », « bet », « doc ») : mot entier seulement (sinon « alphabet » contiendrait « bet »).
  // Racine longue : aussi dans un nom collé (« freegames » contient « games », « stockphotos » contient « stock »).
  return liste.filter((r) => mots.includes(r) || (r.length >= 5 && mots.some((m) => m.includes(r))))
}

/** Verdict à partir du contenu de la page. */
export function classerPage(p: InfosPage): Verdict {
  const connu = classerDomaine(p.url)
  if (connu) return connu
  const h = hote(p.url)
  const principal = [p.titre, p.site, p.description, p.motsCles].filter(Boolean).join(' ')
  const secondaire = p.titres ?? ''
  const tP = trouver(principal, MOTS_TRAVAIL)
  const dP = trouver(principal, MOTS_DIVERTISSEMENT)
  const tS = trouver(secondaire, MOTS_TRAVAIL).filter((m) => !tP.includes(m))
  const dS = trouver(secondaire, MOTS_DIVERTISSEMENT).filter((m) => !dP.includes(m))
  const tR = racines(h, RACINES_TRAVAIL)
  const dR = racines(h, RACINES_DIVERTISSEMENT)
  // Titre, description et nom du site comptent double ; les gros titres de la page, simple.
  const scoreT = tP.length * 2 + tS.length + tR.length * 2
  const scoreD = dP.length * 2 + dS.length + dR.length * 2 + (/video\.(movie|episode|tv_show)/.test(p.type ?? '') ? 3 : 0)
  const indices = (l: string[]) => l.slice(0, 3).map((m) => `« ${m} »`).join(', ')
  if (scoreT >= 3 && scoreT >= scoreD * 2) return { usage: 'travail', raison: `Indices de travail : ${indices([...tR, ...tP, ...tS])}` }
  if (scoreD >= 3 && scoreD >= scoreT * 2) return { usage: 'divertissement', raison: `Indices de divertissement : ${indices([...dR, ...dP, ...dS])}` }
  return { usage: 'incertain', raison: scoreT || scoreD ? 'Indices mélangés' : 'Pas assez d’indices sur la page' }
}

/** Code exécuté dans la page pour lire ce qui sert à l'analyse (navigateur intégré et navigateur supervisé). */
export const CODE_INFOS_PAGE = `(() => {
  const m = (s) => (document.querySelector(s) && document.querySelector(s).getAttribute('content')) || '';
  const titres = [...document.querySelectorAll('h1, h2, h3, nav a')].slice(0, 60).map((e) => (e.textContent || '').trim()).filter(Boolean).join(' | ').slice(0, 2000);
  return { pret: document.readyState !== 'loading', url: location.href, titre: document.title, description: m('meta[name="description"]') || m('meta[property="og:description"]'), motsCles: m('meta[name="keywords"]'), type: m('meta[property="og:type"]'), site: m('meta[property="og:site_name"]'), titres };
})()`
