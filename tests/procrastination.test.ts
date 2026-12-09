import { describe, it, expect } from 'vitest'
import { estProcrastination, raisonProcrastination } from '../src/main/logique/procrastination'

describe('applis pour procrastiner', () => {
  it('reconnaît les jeux, le streaming et les réseaux sociaux', () => {
    expect(raisonProcrastination({ nom: 'Steam' })).toBeTruthy()
    expect(raisonProcrastination({ exe: 'RobloxPlayerBeta.exe' })).toBeTruthy()
    expect(raisonProcrastination({ exe: 'LeagueClientUx.exe' })).toBeTruthy()
    expect(raisonProcrastination({ nom: 'Netflix' })).toBeTruthy()
    expect(raisonProcrastination({ nom: 'TikTok' })).toBeTruthy()
    expect(raisonProcrastination({ exe: 'game.exe', chemin: 'D:/SteamLibrary/steamapps/common/Hollow Knight/game.exe' })).toBe('jeu')
    expect(raisonProcrastination({ exe: 'FactoryGame.exe', chemin: String.raw`C:\Program Files\Epic Games\Satisfactory\FactoryGame.exe` })).toBe('jeu (Epic)')
  })
  it('laisse les outils de création et la messagerie', () => {
    for (const a of [
      { nom: 'Adobe Photoshop 2025' },
      { nom: 'Unreal Editor', chemin: String.raw`C:\Program Files\Epic Games\UE_5.4\Engine\Binaries\Win64\UnrealEditor.exe` },
      { nom: 'Epic Games Launcher' },
      { nom: 'Blender' },
      { nom: 'Discord' },
      { nom: 'Spotify' },
      { nom: 'Pinterest' },
      { nom: 'Visual Studio Code' },
      { exe: 'chrome.exe' },
      { nom: 'Halo Effect Generator', exe: 'halofx.exe' }
    ])
      expect(raisonProcrastination(a), JSON.stringify(a)).toBe(a.nom === 'Halo Effect Generator' ? 'jeu' : null)
  })
  it('ton choix gagne', () => {
    expect(estProcrastination({ nom: 'Steam', exe: 'steam.exe' }, { 'steam.exe': false })).toBe(null)
    expect(estProcrastination({ nom: 'Mon appli', exe: 'appli.exe' }, { 'appli.exe': true })).toBeTruthy()
  })
})
