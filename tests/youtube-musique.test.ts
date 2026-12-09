import { describe, it, expect } from 'vitest'
import { classerVideo } from '../src/main/logique/youtube'
import regles from '../config/youtube.json'

// La règle de l'utilisateur garde peut-être « Music » dans ses catégories de divertissement (ancienne config copiée)
const anciennes = { ...regles, categoriesDivertissement: [...regles.categoriesDivertissement, 'Music'] }
const video = (titre: string, categorie = '') => ({ url: 'https://www.youtube.com/watch?v=x', titre, description: '', categorie, chaine: '' })

describe('YouTube : la musique n’est pas de la distraction', () => {
  it('catégorie Music : écouter est permis', () => {
    expect(classerVideo(video('Bling-Bang-Bang-Born', 'Music'), anciennes)).toBe('musique')
    expect(classerVideo(video('Creepy Nuts - Bling-Bang-Bang-Born (Official Video)', 'Music'), anciennes)).toBe('musique')
  })
  it('playlist ou mix, même sans catégorie', () => {
    expect(classerVideo(video('the choice is yours. (a playlist to lock in)', 'People & Blogs'), anciennes)).toBe('musique')
    expect(classerVideo(video('lofi hip hop radio - beats to relax/study to'), anciennes)).toBe('musique')
  })
  it('le divertissement reste du divertissement', () => {
    expect(classerVideo(video('Reacting to my playlist (funny)', 'Entertainment'), anciennes)).toBe('divertissement')
    expect(classerVideo(video('Minecraft gameplay music', 'Gaming'), anciennes)).toBe('divertissement')
    expect(classerVideo(video('Blender tutorial for beginners', 'Education'), anciennes)).toBe('tuto')
  })
})
