import { describe, it, expect } from 'vitest'
import { estAutorise, domaineCorrespond, versUrl, normaliserDomaine } from '../src/main/logique/domaines'
import { classerVideo, dureePenalite, estUrlVideo, estYoutube } from '../src/main/logique/youtube'
import { scoreFocus, couleurScore, niveauDepuisXp, calculerSerie, jourPrecedent, formatDuree } from '../src/main/logique/score'
import { correspondJoker, nomCorrespond, exeCorrespond, developperVariables, lireBibliothequesSteam, versionUnreal, initiales } from '../src/main/logique/correspondance'
import regles from '../config/youtube.json'
import catalogue from '../config/catalogue.json'
import installation from '../config/installation.json'
import type { LogicielCatalogue } from '../src/shared/types'

const L = (id: string) => (catalogue.logiciels as LogicielCatalogue[]).find((l) => l.id === id)!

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
  it('catalogue : 10 logiciels max par catégorie, ids uniques', () => {
    const ids = new Set<string>()
    for (const l of catalogue.logiciels) {
      expect(ids.has(l.id)).toBe(false)
      ids.add(l.id)
    }
    for (const c of catalogue.categories) {
      const n = catalogue.logiciels.filter((l) => l.categories.includes(c.id)).length
      expect(n).toBeGreaterThan(0)
      expect(n).toBeLessThanOrEqual(10)
    }
  })
})
