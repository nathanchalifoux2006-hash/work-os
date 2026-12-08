// Banques de ressources gratuites (sons, musiques, images, textures, modèles 3D) : autorisées dans le navigateur
// de WorkOS et affichées dans Tutos. Ce que tu télécharges arrive dans l'étagère (bas à droite), prêt à glisser
// dans ton logiciel ou à ranger dans ton projet. Vérifie toujours la licence de chaque fichier sur le site.

export interface Ressource {
  id: string
  nom: string
  url: string
  description: string
  type: 'son' | 'image' | '3d'
}

export const RESSOURCES: Ressource[] = [
  { id: 'freesound', nom: 'Freesound', url: 'https://freesound.org', description: 'Bruitages et ambiances (Creative Commons)', type: 'son' },
  { id: 'pixabay-sons', nom: 'Pixabay Sons', url: 'https://pixabay.com/sound-effects/', description: 'Effets sonores et musiques libres', type: 'son' },
  { id: 'mixkit', nom: 'Mixkit', url: 'https://mixkit.co/free-sound-effects/', description: 'Effets sonores et musiques gratuits', type: 'son' },
  { id: 'zapsplat', nom: 'ZapSplat', url: 'https://www.zapsplat.com', description: 'Grande banque de bruitages', type: 'son' },
  { id: 'bbc-sons', nom: 'BBC Sound Effects', url: 'https://sound-effects.bbcrewind.co.uk', description: 'Archives sonores de la BBC (usage personnel / éducatif)', type: 'son' },
  { id: 'uppbeat', nom: 'Uppbeat', url: 'https://uppbeat.io', description: 'Musiques pour vidéos', type: 'son' },
  { id: 'polyhaven', nom: 'Poly Haven', url: 'https://polyhaven.com', description: 'HDRI, textures et modèles 3D (CC0)', type: '3d' },
  { id: 'ambientcg', nom: 'ambientCG', url: 'https://ambientcg.com', description: 'Matériaux PBR (CC0)', type: '3d' },
  { id: 'unsplash', nom: 'Unsplash', url: 'https://unsplash.com', description: 'Photos libres de droits', type: 'image' },
  { id: 'pexels', nom: 'Pexels', url: 'https://www.pexels.com', description: 'Photos et vidéos libres', type: 'image' }
]

/** Domaines à autoriser (le site + ses serveurs de fichiers). */
export const DOMAINES_RESSOURCES = [
  'freesound.org',
  'pixabay.com',
  'cdn.pixabay.com',
  'mixkit.co',
  'assets.mixkit.co',
  'zapsplat.com',
  'bbcrewind.co.uk',
  'uppbeat.io',
  'polyhaven.com',
  'polyhaven.org',
  'ambientcg.com',
  'unsplash.com',
  'pexels.com'
]
