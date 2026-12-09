import { describe, it, expect } from 'vitest'
import { estAutorise, domaineCorrespond, versUrl, normaliserDomaine } from '../src/main/logique/domaines'
import { estCibleNavigateur, estExeNavigateur, nomNavigateur, estProfilWorkOS, adresseDeBarre } from '../src/main/logique/navigateurs'
import { classerVideo, dureePenalite, estUrlVideo, estYoutube } from '../src/main/logique/youtube'
import { scoreFocus, couleurScore, niveauDepuisXp, calculerSerie, jourPrecedent, formatDuree } from '../src/main/logique/score'
import { correspondJoker, nomCorrespond, exeCorrespond, developperVariables, lireBibliothequesSteam, versionUnreal, initiales } from '../src/main/logique/correspondance'
import regles from '../config/youtube.json'
import catalogue from '../config/catalogue.json'
import installation from '../config/installation.json'
import type { LogicielCatalogue } from '../src/shared/types'

const L = (id: string) => (catalogue.logiciels as LogicielCatalogue[]).find((l) => l.id === id)!

describe('menu Démarrer : navigateurs', () => {
  it('reconnaît Chrome, Edge, Firefox, Opera et les applis web', () => {
    expect(estCibleNavigateur(String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`)).toBe(true)
    expect(estCibleNavigateur(String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`)).toBe(true)
    expect(estCibleNavigateur('C:/Program Files/Mozilla Firefox/firefox.exe')).toBe(true)
    expect(estCibleNavigateur(String.raw`C:\Users\a\AppData\Local\Programs\Opera GX\launcher.exe`)).toBe(true)
    expect(estCibleNavigateur(String.raw`C:\Program Files\Google\Chrome\Application\chrome_proxy.exe`)).toBe(true)
  })
  it('laisse passer les autres logiciels', () => {
    expect(estCibleNavigateur(String.raw`C:\Program Files\Blender Foundation\Blender 4.2\blender.exe`)).toBe(false)
    expect(estCibleNavigateur(String.raw`C:\Program Files\Epic Games\Launcher\launcher.exe`)).toBe(false)
    expect(estCibleNavigateur(String.raw`C:\Tools\notchrome.exe`)).toBe(false)
    expect(estCibleNavigateur('')).toBe(false)
  })
  it('reconnaît tous les navigateurs au premier plan', () => {
    for (const exe of ['chrome.exe', 'msedge.exe', 'brave.exe', 'firefox.exe', 'opera.exe', 'vivaldi.exe', 'Arc.exe', 'waterfox.exe', 'librewolf.exe', 'zen.exe', 'iexplore.exe', 'whale.exe'])
      expect(estExeNavigateur(exe), exe).toBe(true)
    expect(nomNavigateur('FIREFOX.EXE')).toBe('Firefox')
    expect(nomNavigateur('browser.exe', String.raw`C:\Users\a\AppData\Local\Yandex\YandexBrowser\Application\browser.exe`)).toBe('Yandex')
    expect(estExeNavigateur('browser.exe', String.raw`C:\Jeux\MonJeu\browser.exe`)).toBe(false)
    expect(estExeNavigateur('WorkOS.exe')).toBe(false)
    expect(estExeNavigateur('msedgewebview2.exe')).toBe(false)
    expect(estExeNavigateur('Code.exe')).toBe(false)
    expect(estExeNavigateur(undefined)).toBe(false)
  })
  it('reconnaît le navigateur supervisé à son profil « WorkOS »', () => {
    const dossier = String.raw`C:\Users\Natha\AppData\Roaming\WorkOS\navigateur-externe`
    expect(estProfilWorkOS(String.raw`"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9333 --user-data-dir=C:\Users\Natha\AppData\Roaming\WorkOS\navigateur-externe\chrome --no-first-run`, dossier)).toBe(true)
    expect(estProfilWorkOS(String.raw`"C:\Program Files\Google\Chrome\Application\chrome.exe"`, dossier)).toBe(false)
    expect(estProfilWorkOS(String.raw`"C:\Program Files\Google\Chrome\Application\chrome.exe" --single-argument https://youtube.com`, dossier)).toBe(false)
    expect(estProfilWorkOS(String.raw`chrome.exe --user-data-dir=C:\Users\Natha\AppData\Roaming\WorkOS\navigateur-externe-copie\chrome`, dossier)).toBe(false)
  })
  it('lit l’adresse à rouvrir dans la barre', () => {
    expect(adresseDeBarre('youtube.com/watch?v=abc')).toBe('https://youtube.com/watch?v=abc')
    expect(adresseDeBarre('https://fab.com/listings')).toBe('https://fab.com/listings')
    expect(adresseDeBarre('localhost:5173/app')).toBe('http://localhost:5173/app')
    expect(adresseDeBarre('chrome://newtab/')).toBe(null)
    expect(adresseDeBarre('about:blank')).toBe(null)
    expect(adresseDeBarre('chats drôles')).toBe(null)
    expect(adresseDeBarre('')).toBe(null)
    expect(adresseDeBarre(null)).toBe(null)
    expect(adresseDeBarre({ erreur: 'x' })).toBe(null)
  })
})

describe('domaines autorisés', () => {
  const liste = ['epicgames.com', 'docs.blender.org', 'pinterest.com']
  it('autorise un sous-domaine', () => {
    expect(estAutorise('https://dev.epicgames.com/documentation', liste)).toBe(true)
    expect(estAutorise('https://www.pinterest.com/pin/1', liste)).toBe(true)
  })
  it('refuse un domaine qui ressemble', () => {
    expect(estAutorise('https://epicgames.com.evil.net', liste)).toBe(false)
    expect(estAutorise('https://notepicgames.com', liste)).toBe(false)
    expect(estAutorise('https://blender.org', liste)).toBe(false)
  })
  it('normalise', () => {
    expect(normaliserDomaine('https://www.Fab.com/listings?x=1')).toBe('fab.com')
    expect(domaineCorrespond('www.fab.com', 'fab.com')).toBe(true)
  })
  it('transforme la saisie en adresse', () => {
    expect(versUrl('fab.com')).toBe('https://fab.com')
    expect(versUrl('https://a.b/c')).toBe('https://a.b/c')
    expect(versUrl('niagara tuto')).toContain('youtube.com/results')
  })
})

describe('YouTube tutos seulement', () => {
  const v = (titre: string, categorie: string, description = '') => ({ url: '', titre, categorie, description, chaine: '' })
  it('catégorie éducation = tuto', () => {
    expect(classerVideo(v('Comprendre les shaders', 'Education'), regles)).toBe('tuto')
  })
  it('jeux vidéo sans mot-clé = divertissement', () => {
    expect(classerVideo(v('MEILLEURS MOMENTS FORTNITE', 'Gaming'), regles)).toBe('divertissement')
  })
  it('jeux vidéo avec mot-clé fort = tuto', () => {
    expect(classerVideo(v('UEFN Verse tutorial for beginners', 'Gaming'), regles)).toBe('tuto')
    expect(classerVideo(v('Blender : modéliser une épée', 'Entertainment'), regles)).toBe('tuto')
  })
  it('doute = incertain (avertir sans punir)', () => {
    expect(classerVideo(v('Unreal funny fails compilation', 'Gaming'), regles)).toBe('incertain')
  })
  it('pénalité : 30 puis 60 min', () => {
    expect(dureePenalite(0, 30, 60)).toBe(30 * 60_000)
    expect(dureePenalite(1, 30, 60)).toBe(60 * 60_000)
  })
  it('reconnaît les URLs', () => {
    expect(estUrlVideo('https://www.youtube.com/watch?v=abc')).toBe(true)
    expect(estUrlVideo('https://www.youtube.com/results?search_query=x')).toBe(false)
    expect(estYoutube('https://music.youtube.com/')).toBe(false)
    expect(estYoutube('https://m.youtube.com/')).toBe(true)
  })
})

describe('score, niveaux, séries', () => {
  const r = { bonusParPomodoro: 2, bonusMax: 10 }
  it('score focus', () => {
    expect(scoreFocus(0, 0, 0, r)).toBe(0)
    expect(scoreFocus(3000, 6000, 0, r)).toBe(50)
    expect(scoreFocus(3000, 6000, 3, r)).toBe(56)
    expect(scoreFocus(6000, 6000, 10, r)).toBe(100)
  })
  it('couleurs', () => {
    expect(couleurScore(80)).toBe('vert')
    expect(couleurScore(50)).toBe('jaune')
    expect(couleurScore(10)).toBe('rouge')
  })
  it('niveaux', () => {
    expect(niveauDepuisXp(0).niveau).toBe(1)
    expect(niveauDepuisXp(0).titre).toBe('Apprenti')
    expect(niveauDepuisXp(300).niveau).toBe(2)
    expect(niveauDepuisXp(299).niveau).toBe(1)
    const n = niveauDepuisXp(5000)
    expect(n.xpSuivant).toBeGreaterThan(5000)
    expect(n.xpNiveau).toBeLessThanOrEqual(5000)
  })
  it('série et record', () => {
    expect(jourPrecedent('2026-03-01')).toBe('2026-02-28')
    const jours = { '2026-12-01': 4000, '2026-12-02': 4000, '2026-12-03': 100, '2026-12-04': 3600, '2026-12-05': 3700, '2026-12-06': 3900 }
    expect(calculerSerie(jours, '2026-12-07', 3600)).toEqual({ serie: 3, record: 3 })
    expect(calculerSerie({ ...jours, '2026-12-07': 5000 }, '2026-12-07', 3600)).toEqual({ serie: 4, record: 4 })
    expect(calculerSerie({}, '2026-12-07', 3600)).toEqual({ serie: 0, record: 0 })
  })
  it('format', () => {
    expect(formatDuree(3 * 3600 + 14 * 60)).toBe('3 h 14')
    expect(formatDuree(600)).toBe('10 min')
  })
})

describe('détection des logiciels', () => {
  it('jokers', () => {
    expect(correspondJoker('gimp-2.10.exe', 'gimp-*.exe')).toBe(true)
    expect(correspondJoker('Godot_v4.3-stable_win64.exe', 'Godot*.exe')).toBe(true)
    expect(correspondJoker('blender.exe', 'Blender.exe')).toBe(true)
  })
  it('noms du registre', () => {
    expect(nomCorrespond('Blender', L('blender'))).toBe(true)
    expect(nomCorrespond('Adobe Lightroom Classic', L('lightroom'))).toBe(false)
    expect(nomCorrespond('Adobe Lightroom Classic', L('lightroomclassic'))).toBe(true)
    expect(nomCorrespond('Microsoft Visual Studio Code (User)', L('vscode'))).toBe(true)
    expect(nomCorrespond('Visual Studio Build Tools 2022', L('visualstudio'))).toBe(false)
    expect(nomCorrespond('Visual Studio Community 2022', L('visualstudio'))).toBe(true)
    expect(nomCorrespond('Microsoft Word', L('word'))).toBe(true)
    expect(nomCorrespond('WordPad', L('word'))).toBe(false)
    expect(nomCorrespond('Google Drive', L('rive'))).toBe(false)
  })
  it('exécutables', () => {
    expect(exeCorrespond('C:\\Program Files\\Blender Foundation\\Blender 4.2\\blender.exe', L('blender'))).toBe(true)
    expect(exeCorrespond('C:\\x\\notepad.exe', L('blender'))).toBe(false)
  })
  it('variables', () => {
    expect(developperVariables('%ProgramFiles%\\X', { PROGRAMFILES: 'C:\\Program Files' })).toBe('C:\\Program Files\\X')
  })
  it('Steam et Unreal', () => {
    const vdf = '"libraryfolders"\n{\n "0"\n {\n  "path"  "C:\\\\Program Files (x86)\\\\Steam"\n }\n "1" { "path" "D:\\\\SteamLibrary" }\n}'
    expect(lireBibliothequesSteam(vdf)).toEqual(['C:\\Program Files (x86)\\Steam', 'D:\\SteamLibrary'])
    expect(versionUnreal('UE_5.4', '')).toBe('5.4')
    expect(versionUnreal('Fortnite', 'C:\\Epic\\UE_5.3')).toBe('5.3')
  })
  it('initiales', () => {
    expect(initiales('DaVinci Resolve')).toBe('DR')
    expect(initiales('Blender')).toBe('Bl')
    expect(initiales('UEFN')).toBe('UEFN')
  })
  it('chaque logiciel du catalogue a une façon officielle de s’installer', () => {
    const inst = installation.logiciels as Record<string, { winget?: string; page?: string }>
    for (const l of catalogue.logiciels as LogicielCatalogue[]) {
      if (l.web || l.webEcole) continue // outils web : toujours disponibles dans le navigateur
      const i = inst[l.id]
      expect(i, l.id).toBeTruthy()
      expect(i.winget || i.page, l.id).toBeTruthy()
      if (i.page) expect(i.page.startsWith('https://'), l.id).toBe(true)
    }
  })
  it('catalogue : 10 logiciels max par catégorie (et 8 IA max), ids uniques', () => {
    const ids = new Set<string>()
    for (const l of catalogue.logiciels) {
      expect(ids.has(l.id)).toBe(false)
      ids.add(l.id)
    }
    for (const c of catalogue.categories) {
      // les IA ont leur propre rangée « Avec l'IA » dans la catégorie : elles ne comptent pas dans les 10
      const n = catalogue.logiciels.filter((l: any) => l.categories.includes(c.id) && !l.ia).length
      const ia = catalogue.logiciels.filter((l: any) => l.categories.includes(c.id) && l.ia).length
      expect(n).toBeGreaterThan(0)
      expect(n).toBeLessThanOrEqual(10)
      expect(ia).toBeLessThanOrEqual(8)
    }
  })
})

import { classerDomaine, classerPage } from '../src/main/logique/sites'
import { lireVideoHtml } from '../src/main/logique/youtube'

describe('analyse des sites : travail ou divertissement', () => {
  it('reconnaît les banques d’images et la documentation', () => {
    expect(classerDomaine('https://www.shutterstock.com/search/forest')?.usage).toBe('travail')
    expect(classerDomaine('https://unsplash.com/photos/abc')?.raison).toMatch(/Banque d’images/)
    expect(classerDomaine('https://github.com/user/repo')?.usage).toBe('travail')
  })
  it('reconnaît le streaming, les jeux et les réseaux sociaux', () => {
    expect(classerDomaine('https://www.netflix.com/browse')?.usage).toBe('divertissement')
    expect(classerDomaine('https://poki.com/fr/g/subway-surfers')?.usage).toBe('divertissement')
    expect(classerDomaine('https://www.tiktok.com/@x')?.usage).toBe('divertissement')
  })
  it('un chemin précis l’emporte : boutique Epic = jeu, documentation Epic = travail', () => {
    expect(classerDomaine('https://store.epicgames.com/fr/')?.usage).toBe(undefined)
    expect(classerDomaine('https://epicgames.com/store/fr/p/fortnite')?.usage).toBe('divertissement')
    expect(classerDomaine('https://dev.epicgames.com/documentation')?.usage).toBe('travail')
  })
  it('ne confond pas un domaine qui ressemble', () => {
    expect(classerDomaine('https://netflix.com.arnaque.net')).toBe(null)
    expect(classerDomaine('https://notgithub.com')).toBe(null)
  })
  it('lit une banque d’images inconnue comme du travail', () => {
    const v = classerPage({ url: 'https://www.photos-libres.example/', titre: 'Free stock photos - royalty free images', description: 'Download free stock photos and vectors, royalty-free for commercial use.' })
    expect(v.usage).toBe('travail')
  })
  it('lit un site de jeux ou d’anime inconnu comme du divertissement', () => {
    expect(classerPage({ url: 'https://freegames-online.example/', titre: 'Play free online games', description: 'Play now! Hundreds of free games, io games and multiplayer game fun.' }).usage).toBe('divertissement')
    expect(classerPage({ url: 'https://voir-anime.example/', titre: 'Regarder anime VOSTFR en streaming gratuit', description: 'Tous les épisodes de vos animes et mangas' }).usage).toBe('divertissement')
  })
  it('lit un tuto ou une documentation inconnue comme du travail', () => {
    expect(classerPage({ url: 'https://blog.example/', titre: 'Blender tutorial: PBR texture workflow', description: 'Learn how to make PBR materials in Blender, step by step.' }).usage).toBe('travail')
  })
  it('reste incertain quand la page ne dit rien', () => {
    expect(classerPage({ url: 'https://quelquechose.example/', titre: 'Accueil', description: '' }).usage).toBe('incertain')
  })
  it('les racines du nom de domaine : mot entier pour les courtes', () => {
    expect(classerPage({ url: 'https://alphabet.example/', titre: 'Accueil' }).usage).toBe('incertain')
  })
})

describe('vidéo YouTube lue dans le HTML (navigateur supervisé)', () => {
  it('lit titre, catégorie, chaîne et description', () => {
    const html = '<meta name="title" content="x">..."title":{"simpleText":"Blender Tutorial \u0026 Tips"}..."shortDescription":"Apprends \\"vite\\"\\nligne 2"..."category":"Education"..."ownerChannelName":"Blender Guru"'
    const v = lireVideoHtml(html, 'https://www.youtube.com/watch?v=abc')
    expect(v.titre).toBe('Blender Tutorial & Tips')
    expect(v.description).toBe('Apprends "vite"\nligne 2')
    expect(v.categorie).toBe('Education')
    expect(v.chaine).toBe('Blender Guru')
    expect(classerVideo(v, regles as any)).toBe('tuto')
  })
  it('une vidéo de divertissement reste du divertissement', () => {
    const html = '"title":{"simpleText":"Funny prank compilation"}"category":"Entertainment"'
    expect(classerVideo(lireVideoHtml(html, 'u'), regles as any)).toBe('divertissement')
  })
})

import { projectionVie, anneesRestantes, estDistraction } from '../src/main/logique/ecran'

describe('temps d’écran sur une vie', () => {
  it('2 h par jour pendant 60 ans = 5 années entières, 7,5 années éveillées', () => {
    const p = projectionVie(2 * 3600, 60)
    expect(p.anneesPleines).toBeCloseTo(5, 5)
    expect(p.anneesEveillees).toBeCloseTo(7.5, 5)
  })
  it('années restantes selon l’âge', () => {
    expect(anneesRestantes(20)).toBe(60)
    expect(anneesRestantes(undefined)).toBe(60)
    expect(anneesRestantes(30)).toBe(50)
  })
  it('distraction : divertissement et applis de loisir, jamais la création', () => {
    const loisir = new Set(['discord.exe', 'steam.exe'])
    expect(estDistraction({ cle: 'site:netflix.com', categorie: 'divertissement', creation: 0 }, loisir)).toBe(true)
    expect(estDistraction({ cle: 'exe:Discord.exe', categorie: 'autre', creation: 0 }, loisir)).toBe(true)
    expect(estDistraction({ cle: 'blender', categorie: '3d', creation: 1 }, loisir)).toBe(false)
    expect(estDistraction({ cle: 'exe:explorer.exe', categorie: 'autre', creation: 0 }, loisir)).toBe(false)
  })
})

import { idShort } from '../src/main/logique/youtube'

describe('Shorts YouTube', () => {
  it('reconnaît un Short (il sera vérifié comme une vidéo normale)', () => {
    expect(idShort('https://www.youtube.com/shorts/abc_D-12')).toBe('abc_D-12')
    expect(idShort('https://m.youtube.com/shorts/xyz')).toBe('xyz')
    expect(idShort('https://www.youtube.com/watch?v=abc')).toBe(null)
    expect(idShort('https://music.youtube.com/shorts/abc')).toBe(null)
    expect(idShort('https://notyoutube.com/shorts/abc')).toBe(null)
  })
})

import { temperatureDepuisIntensite, couleurTemperature } from '../src/main/logique/nuit'

describe('mode nuit (température de couleur)', () => {
  it('6500 K = couleurs normales', () => {
    const [r, g, b] = couleurTemperature(6500)
    expect(r).toBeCloseTo(1, 2)
    expect(g).toBeCloseTo(1, 2)
    expect(b).toBeCloseTo(1, 2)
  })
  it('plus chaud = moins de bleu, rouge gardé', () => {
    const [r, g, b] = couleurTemperature(temperatureDepuisIntensite(1))
    expect(r).toBe(1)
    expect(b).toBeLessThan(g)
    expect(b).toBeLessThan(0.7)
  })
  it('intensité → kelvins', () => {
    expect(temperatureDepuisIntensite(0)).toBe(6500)
    expect(temperatureDepuisIntensite(1)).toBe(3400)
  })
})

import { niveauVinyle } from '../src/shared/vinyle'

describe('vinyle du widget Musique', () => {
  it('commence noir, finit en feu', () => {
    expect(niveauVinyle(0).actuel.nom).toBe('Vinyle noir')
    expect(niveauVinyle(2 * 3600).actuel.niveau).toBe(1)
    expect(niveauVinyle(29.9 * 3600).actuel.niveau).toBe(2)
    expect(niveauVinyle(150 * 3600).actuel.nom).toBe('Vinyle en feu')
    expect(niveauVinyle(999 * 3600).suivant).toBe(null)
  })
  it('progression vers le niveau suivant', () => {
    expect(niveauVinyle(6 * 3600).progression).toBeCloseTo(0.5, 5)
  })
})
